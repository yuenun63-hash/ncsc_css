import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { LiveStageCard } from './components/LiveStageCard';
import { LoginModal } from './components/LoginModal';
import { ScheduleEditorModal } from './components/ScheduleEditorModal';
import { TimelineSidebar } from './components/TimelineSidebar';
import { TopBar } from './components/TopBar';
import {
  createDefaultCampData,
  DEFAULT_CAMP_ID,
  DEFAULT_LOCAL_PIN,
  findSessionIndexForNow,
  getSessionDurationSeconds,
  sanitizeCampData,
  timeToSeconds,
} from './data/defaultCamp';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutFirebase,
} from './firebase';
import {
  BLUEPRINT_LIMITS,
  CampLiveState,
  CampScheduleData,
  ConsoleAccessMode,
  ToastNotice,
} from './types/camp';
import { playChime, sendSessionNotification } from './utils/audio';

const LOCAL_STORAGE_KEY = 'camp_schedule_v2_data';
const LOCAL_PIN_KEY = 'camp_schedule_v2_pin';
const ADMIN_EMAIL = 'yuenun63@gmail.com';

function getInitialCampId(): string {
  if (typeof window === 'undefined') return DEFAULT_CAMP_ID;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('camp')?.trim() || '';
  return BLUEPRINT_LIMITS.CAMP_ID_REGEX.test(raw) ? raw : DEFAULT_CAMP_ID;
}

function loadLocalCampData(): CampScheduleData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return sanitizeCampData(JSON.parse(raw) as CampScheduleData);
    }
  } catch {
    // Ignore invalid localStorage payload
  }
  return createDefaultCampData();
}

function loadLocalPin(): string {
  try {
    return localStorage.getItem(LOCAL_PIN_KEY) || DEFAULT_LOCAL_PIN;
  } catch {
    return DEFAULT_LOCAL_PIN;
  }
}

export default function App() {
  const [campId, setCampId] = useState<string>(getInitialCampId);
  const [campData, setCampData] = useState<CampScheduleData>(loadLocalCampData);
  const [localPinCode, setLocalPinCode] = useState<string>(loadLocalPin);

  const [liveState, setLiveState] = useState<CampLiveState>(() => {
    const data = loadLocalCampData();
    const initialSessions = data.days[0]?.sessions || [];
    const idx = findSessionIndexForNow(initialSessions);
    const dur = getSessionDurationSeconds(initialSessions[idx]);
    return {
      currentDayIndex: 0,
      currentSessionIndex: idx,
      isRealTimeSync: true,
      isPaused: false,
      pausedRemainingSec: dur,
      timerAnchorAtMs: Date.now(),
    };
  });

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudExists, setCloudExists] = useState(false);
  const [cloudOwnerId, setCloudOwnerId] = useState<string | null>(null);
  const [isCloudSynced, setIsCloudSynced] = useState(false);

  const [localPinUnlocked, setLocalPinUnlocked] = useState(false);
  const [lockedToViewer, setLockedToViewer] = useState(false);

  const [isProjection, setIsProjection] = useState(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [isNotifyEnabled, setIsNotifyEnabled] = useState(false);

  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const [liveClock, setLiveClock] = useState(() => new Date().toTimeString().split(' ')[0]);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  const lastChimedSecondRef = useRef<number>(-1);
  const lastNotifiedSessionRef = useRef<string>('');

  const addToast = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setLockedToViewer(false);
      }
    });
    return unsubscribe;
  }, []);

  // Firestore real-time schedule listener
  useEffect(() => {
    if (!authReady) return;
    const campPath = `camps/${campId}`;
    const campRef = doc(db, 'camps', campId);

    const unsubscribe = onSnapshot(
      campRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const sanitized = sanitizeCampData({
            campTitle: String(data.campTitle || ''),
            campDate: String(data.campDate || ''),
            days: Array.isArray(data.days) ? data.days : [],
            teamGroups: Array.isArray(data.teamGroups) ? data.teamGroups : [],
          });
          setCampData(sanitized);
          setCloudExists(true);
          setCloudOwnerId(typeof data.ownerId === 'string' ? data.ownerId : null);
          setIsCloudSynced(true);
          setLiveState({
            currentDayIndex: Math.min(
              Math.max(0, Number(data.currentDayIndex) || 0),
              Math.max(0, sanitized.days.length - 1)
            ),
            currentSessionIndex: Math.max(0, Number(data.currentSessionIndex) || 0),
            isRealTimeSync: Boolean(data.isRealTimeSync ?? true),
            isPaused: Boolean(data.isPaused ?? false),
            pausedRemainingSec: Math.max(0, Number(data.pausedRemainingSec) || 0),
            timerAnchorAtMs: Number(data.timerAnchorAtMs) || Date.now(),
          });
        } else {
          setCloudExists(false);
          setCloudOwnerId(null);
          setIsCloudSynced(false);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, campPath);
      }
    );

    return unsubscribe;
  }, [authReady, campId]);

  const canEditCloudCamp = useMemo(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return false;
    if (firebaseUser.email === ADMIN_EMAIL) return true;
    if (!cloudExists) return true;
    return cloudOwnerId === firebaseUser.uid;
  }, [firebaseUser, cloudExists, cloudOwnerId]);

  const accessMode: ConsoleAccessMode = useMemo(() => {
    if (lockedToViewer) return 'viewer';
    if (canEditCloudCamp) return 'cloud-admin';
    if (localPinUnlocked) return 'local-pin';
    return 'viewer';
  }, [lockedToViewer, canEditCloudCamp, localPinUnlocked]);

  const isEditor = accessMode !== 'viewer';

  const currentDay = campData.days[liveState.currentDayIndex] || campData.days[0];
  const currentSessions = currentDay?.sessions || [];
  const safeSessionIndex = Math.min(
    Math.max(0, liveState.currentSessionIndex),
    Math.max(0, currentSessions.length - 1)
  );
  const currentSession = currentSessions[safeSessionIndex];
  const nextSession = currentSessions[safeSessionIndex + 1];

  // Helper to persist live control state (either Firestore + local, or local only)
  const commitLiveState = useCallback(
    async (next: CampLiveState) => {
      setLiveState(next);
      if (canEditCloudCamp && firebaseUser) {
        const campPath = `camps/${campId}`;
        const campRef = doc(db, 'camps', campId);
        try {
          if (!cloudExists) {
            const cleanData = sanitizeCampData(campData);
            await setDoc(campRef, {
              ...cleanData,
              ...next,
              ownerId: firebaseUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(campRef, {
              currentDayIndex: next.currentDayIndex,
              currentSessionIndex: next.currentSessionIndex,
              isRealTimeSync: next.isRealTimeSync,
              isPaused: next.isPaused,
              pausedRemainingSec: next.pausedRemainingSec,
              timerAnchorAtMs: next.timerAnchorAtMs,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(
            error,
            cloudExists ? OperationType.UPDATE : OperationType.CREATE,
            campPath
          );
        }
      }
    },
    [canEditCloudCamp, firebaseUser, campId, cloudExists, campData]
  );

  // Save full schedule data
  const handleSaveSchedule = useCallback(
    async (rawData: CampScheduleData, newPin: string) => {
      const sanitized = sanitizeCampData(rawData);
      setCampData(sanitized);
      setLocalPinCode(newPin);
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sanitized));
        localStorage.setItem(LOCAL_PIN_KEY, newPin);
      } catch {
        // Ignore storage quota issues
      }

      const nextDayIndex = Math.min(
        liveState.currentDayIndex,
        Math.max(0, sanitized.days.length - 1)
      );
      const nextSessions = sanitized.days[nextDayIndex]?.sessions || [];
      const nextSessionIndex = Math.min(
        liveState.currentSessionIndex,
        Math.max(0, nextSessions.length - 1)
      );

      setLiveState((prev) => ({
        ...prev,
        currentDayIndex: nextDayIndex,
        currentSessionIndex: nextSessionIndex,
      }));

      if (canEditCloudCamp && firebaseUser) {
        const campPath = `camps/${campId}`;
        const campRef = doc(db, 'camps', campId);
        try {
          if (!cloudExists) {
            const dur = getSessionDurationSeconds(nextSessions[nextSessionIndex]);
            await setDoc(campRef, {
              ...sanitized,
              currentDayIndex: nextDayIndex,
              currentSessionIndex: nextSessionIndex,
              isRealTimeSync: liveState.isRealTimeSync,
              isPaused: liveState.isPaused,
              pausedRemainingSec: dur,
              timerAnchorAtMs: Date.now(),
              ownerId: firebaseUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(campRef, {
              campTitle: sanitized.campTitle,
              campDate: sanitized.campDate,
              days: sanitized.days,
              teamGroups: sanitized.teamGroups,
              currentDayIndex: nextDayIndex,
              currentSessionIndex: nextSessionIndex,
              updatedAt: serverTimestamp(),
            });
          }
          addToast('時刻表已儲存並同步至雲端', 'success');
        } catch (error) {
          handleFirestoreError(
            error,
            cloudExists ? OperationType.UPDATE : OperationType.CREATE,
            campPath
          );
        }
      } else {
        addToast('時刻表已儲存於本機', 'success');
      }
    },
    [
      liveState.currentDayIndex,
      liveState.currentSessionIndex,
      liveState.isRealTimeSync,
      liveState.isPaused,
      canEditCloudCamp,
      firebaseUser,
      campId,
      cloudExists,
      addToast,
    ]
  );

  // 1-second timer tick for live clock, auto-sync, countdown, chimes & notifications
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setLiveClock(now.toTimeString().split(' ')[0]);

      const day = campData.days[liveState.currentDayIndex] || campData.days[0];
      const sessions = day?.sessions || [];
      if (!sessions.length) {
        setRemainingSeconds(0);
        return;
      }

      let activeIdx = Math.min(
        Math.max(0, liveState.currentSessionIndex),
        sessions.length - 1
      );

      if (liveState.isRealTimeSync) {
        activeIdx = findSessionIndexForNow(sessions, now);
        if (activeIdx !== liveState.currentSessionIndex) {
          setLiveState((prev) =>
            prev.currentSessionIndex === activeIdx
              ? prev
              : { ...prev, currentSessionIndex: activeIdx }
          );
        }
      }

      const activeSession = sessions[activeIdx];
      let remain = 0;

      if (liveState.isRealTimeSync) {
        const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
        const startSec = timeToSeconds(activeSession.start);
        const endSec = timeToSeconds(activeSession.end);
        if (nowSec < startSec) {
          remain = endSec - startSec;
        } else {
          remain = Math.max(0, endSec - nowSec);
        }
      } else if (liveState.isPaused) {
        remain = Math.max(0, liveState.pausedRemainingSec);
      } else {
        const elapsed = Math.floor((Date.now() - liveState.timerAnchorAtMs) / 1000);
        remain = Math.max(0, liveState.pausedRemainingSec - Math.max(0, elapsed));
      }

      setRemainingSeconds(remain);

      // Final 10-second chime cues
      if (
        isSoundEnabled &&
        !liveState.isPaused &&
        (remain === 10 || remain === 5 || remain === 3 || remain === 2 || remain === 1) &&
        lastChimedSecondRef.current !== remain
      ) {
        lastChimedSecondRef.current = remain;
        playChime(remain === 1 ? 1040 : 880, 0.15);
      }

      // Session change notification
      const sessionKey = `${liveState.currentDayIndex}-${activeIdx}-${activeSession.title}`;
      if (lastNotifiedSessionRef.current && lastNotifiedSessionRef.current !== sessionKey) {
        if (isSoundEnabled) playChime(660, 0.25);
        if (isNotifyEnabled) {
          sendSessionNotification(
            `流程切換：${activeSession.title}`,
            `${activeSession.start} - ${activeSession.end} · ${activeSession.location}`
          );
        }
      }
      lastNotifiedSessionRef.current = sessionKey;
    };

    tick();
    const timerId = window.setInterval(tick, 1000);
    return () => window.clearInterval(timerId);
  }, [campData, liveState, isSoundEnabled, isNotifyEnabled]);

  // Projection fullscreen & keyboard shortcuts
  const toggleProjection = useCallback(() => {
    setIsProjection((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'f' || e.key === 'F') {
        toggleProjection();
      } else if (e.key === 'Escape' && isProjection) {
        toggleProjection();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isProjection, toggleProjection]);

  // Handlers
  const handleSelectDay = (dayIndex: number) => {
    const sessions = campData.days[dayIndex]?.sessions || [];
    const nextIdx = liveState.isRealTimeSync ? findSessionIndexForNow(sessions) : 0;
    const dur = getSessionDurationSeconds(sessions[nextIdx]);
    const next: CampLiveState = {
      ...liveState,
      currentDayIndex: dayIndex,
      currentSessionIndex: nextIdx,
      isPaused: false,
      pausedRemainingSec: dur,
      timerAnchorAtMs: Date.now(),
    };
    if (isEditor) {
      void commitLiveState(next);
    } else {
      setLiveState(next);
    }
  };

  const handleSelectSession = (sessionIndex: number) => {
    const dur = getSessionDurationSeconds(currentSessions[sessionIndex]);
    const next: CampLiveState = {
      ...liveState,
      currentSessionIndex: sessionIndex,
      isRealTimeSync: false,
      isPaused: false,
      pausedRemainingSec: dur,
      timerAnchorAtMs: Date.now(),
    };
    if (isEditor) {
      void commitLiveState(next);
    } else {
      setLiveState(next);
    }
  };

  const handleToggleRealTimeSync = (enabled: boolean) => {
    const nextIdx = enabled ? findSessionIndexForNow(currentSessions) : safeSessionIndex;
    const dur = getSessionDurationSeconds(currentSessions[nextIdx]);
    void commitLiveState({
      ...liveState,
      currentSessionIndex: nextIdx,
      isRealTimeSync: enabled,
      isPaused: false,
      pausedRemainingSec: dur,
      timerAnchorAtMs: Date.now(),
    });
  };

  const handleResetTimer = () => {
    const dur = getSessionDurationSeconds(currentSession);
    void commitLiveState({
      ...liveState,
      isRealTimeSync: false,
      isPaused: false,
      pausedRemainingSec: dur,
      timerAnchorAtMs: Date.now(),
    });
    addToast('已重設本段倒數計時', 'info');
  };

  const handleTogglePause = () => {
    if (liveState.isPaused) {
      void commitLiveState({
        ...liveState,
        isRealTimeSync: false,
        isPaused: false,
        pausedRemainingSec: remainingSeconds,
        timerAnchorAtMs: Date.now(),
      });
    } else {
      void commitLiveState({
        ...liveState,
        isRealTimeSync: false,
        isPaused: true,
        pausedRemainingSec: remainingSeconds,
        timerAnchorAtMs: Date.now(),
      });
    }
  };

  const handlePrevSession = () => {
    if (safeSessionIndex <= 0) return;
    handleSelectSession(safeSessionIndex - 1);
  };

  const handleNextSession = () => {
    if (safeSessionIndex >= currentSessions.length - 1) return;
    handleSelectSession(safeSessionIndex + 1);
  };

  const handleCopyViewerLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('camp', campId);
    try {
      await navigator.clipboard.writeText(url.toString());
      addToast('已複製學員觀看連結至剪貼簿', 'success');
    } catch {
      addToast('無法存取剪貼簿，請手動複製網址列', 'warning');
    }
  };

  const handleToggleNotify = async () => {
    if (!('Notification' in window)) {
      addToast('此瀏覽器不支援系統通知功能', 'warning');
      return;
    }
    if (Notification.permission !== 'granted') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setIsNotifyEnabled(true);
        sendSessionNotification('通知已啟用', '營會流程切換時將會提醒您！');
        addToast('已開啟瀏覽器活動通知', 'success');
      } else {
        addToast('未取得瀏覽器通知權限', 'warning');
      }
    } else {
      setIsNotifyEnabled((prev) => {
        const next = !prev;
        addToast(next ? '已開啟活動通知' : '已關閉活動通知', 'info');
        return next;
      });
    }
  };

  const handleSwitchCampId = (newId: string) => {
    setCampId(newId);
    const url = new URL(window.location.href);
    url.searchParams.set('camp', newId);
    window.history.replaceState({}, '', url.toString());
    addToast(`已切換至營會頻道：${newId}`, 'info');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 flex flex-col gap-6 flex-1">
        <TopBar
          campTitle={campData.campTitle}
          campDate={campData.campDate}
          liveClock={liveClock}
          isCloudSynced={isCloudSynced}
          accessMode={accessMode}
          isProjection={isProjection}
          isSoundEnabled={isSoundEnabled}
          isNotifyEnabled={isNotifyEnabled}
          onToggleNotify={() => void handleToggleNotify()}
          onToggleSound={() => {
            setIsSoundEnabled((prev) => {
              const next = !prev;
              if (next) playChime(520, 0.15);
              return next;
            });
          }}
          onToggleProjection={toggleProjection}
          onOpenLogin={() => setIsLoginOpen(true)}
          onCopyViewerLink={() => void handleCopyViewerLink()}
          onQuickAddSession={() => setIsEditorOpen(true)}
          onOpenEditor={() => setIsEditorOpen(true)}
          onLockToViewer={() => {
            setLockedToViewer(true);
            setLocalPinUnlocked(false);
            addToast('已切換回純觀看模式', 'info');
          }}
        />

        {/* Day Selector & Console Timing Toolbar */}
        {!isProjection && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {campData.days.map((day, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectDay(idx)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition whitespace-nowrap shrink-0 ${
                    idx === liveState.currentDayIndex
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900/75 border border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {day.name}
                </button>
              ))}
            </div>

            {isEditor && (
              <div className="flex items-center gap-2 flex-wrap">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/75 border border-slate-800 cursor-pointer select-none text-xs sm:text-sm text-slate-200 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={liveState.isRealTimeSync}
                    onChange={(e) => handleToggleRealTimeSync(e.target.checked)}
                    className="accent-amber-500 w-4 h-4 rounded cursor-pointer"
                  />
                  <span>依現在時間自動對時</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    handleToggleRealTimeSync(true);
                    addToast('已同步現在時間', 'success');
                  }}
                  className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-xs sm:text-sm text-emerald-300 font-medium flex items-center gap-1.5 transition whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>同步現在時間</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetTimer}
                  className="px-3 py-2 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-slate-800 text-xs sm:text-sm text-slate-200 flex items-center gap-1.5 transition whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>重設本段計時</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Main 12-Column Stage & Timeline Grid */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <LiveStageCard
            session={currentSession}
            nextSession={nextSession}
            sessionIndex={safeSessionIndex}
            totalSessions={currentSessions.length}
            remainingSeconds={remainingSeconds}
            isPaused={liveState.isPaused}
            isRealTimeSync={liveState.isRealTimeSync}
            isEditor={isEditor}
            isProjection={isProjection}
            onTogglePause={handleTogglePause}
            onPrevSession={handlePrevSession}
            onNextSession={handleNextSession}
          />

          {!isProjection && (
            <TimelineSidebar
              day={currentDay}
              activeSessionIndex={safeSessionIndex}
              teamGroups={campData.teamGroups}
              isEditor={isEditor}
              onSelectSession={handleSelectSession}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <LoginModal
        isOpen={isLoginOpen}
        localPinCode={localPinCode}
        firebaseUser={firebaseUser}
        canEditCloudCamp={canEditCloudCamp}
        campId={campId}
        onClose={() => setIsLoginOpen(false)}
        onUnlockLocalPin={() => {
          setLocalPinUnlocked(true);
          setLockedToViewer(false);
          addToast('已透過 PIN 碼解鎖本機控台', 'success');
        }}
        onGoogleLogin={async () => {
          const user = await signInWithGoogle();
          setLockedToViewer(false);
          addToast(`歡迎回來，${user.displayName || user.email}`, 'success');
        }}
        onGoogleLogout={async () => {
          await signOutFirebase();
          addToast('已登出 Google 帳號', 'info');
        }}
        onSwitchCampId={handleSwitchCampId}
      />

      <ScheduleEditorModal
        isOpen={isEditorOpen}
        initialData={campData}
        initialPinCode={localPinCode}
        initialDayIndex={liveState.currentDayIndex}
        isCloudSignedIn={canEditCloudCamp}
        onClose={() => setIsEditorOpen(false)}
        onSave={handleSaveSchedule}
      />

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-medium shadow-lg backdrop-blur-md ${
                toast.tone === 'success'
                  ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
                  : toast.tone === 'warning'
                    ? 'bg-amber-950/90 border-amber-500/40 text-amber-200'
                    : 'bg-slate-900/95 border-slate-700 text-slate-100'
              }`}
            >
              {toast.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
