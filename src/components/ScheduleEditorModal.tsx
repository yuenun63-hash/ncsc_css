import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarCog,
  Plus,
  PlusCircle,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { createDefaultCampData, getTodayIsoDate } from '../data/defaultCamp';
import { BLUEPRINT_LIMITS, CampScheduleData, CampSession } from '../types/camp';

interface ScheduleEditorModalProps {
  isOpen: boolean;
  initialData: CampScheduleData;
  initialPinCode: string;
  initialDayIndex: number;
  isCloudSignedIn: boolean;
  onClose: () => void;
  onSave: (data: CampScheduleData, newPinCode: string) => Promise<void> | void;
}

export function ScheduleEditorModal({
  isOpen,
  initialData,
  initialPinCode,
  initialDayIndex,
  isCloudSignedIn,
  onClose,
  onSave,
}: ScheduleEditorModalProps) {
  const [draft, setDraft] = useState<CampScheduleData>(initialData);
  const [pinCode, setPinCode] = useState(initialPinCode);
  const [activeDay, setActiveDay] = useState(initialDayIndex);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(JSON.parse(JSON.stringify(initialData)) as CampScheduleData);
      setPinCode(initialPinCode);
      setActiveDay(Math.min(initialDayIndex, Math.max(0, initialData.days.length - 1)));
      setConfirmReset(false);
    }
  }, [isOpen, initialData, initialPinCode, initialDayIndex]);

  if (!isOpen) return null;

  const currentDay = draft.days[activeDay] || draft.days[0];

  const updateSession = (idx: number, patch: Partial<CampSession>) => {
    setDraft((prev) => {
      const days = [...prev.days];
      const day = { ...days[activeDay] };
      const sessions = [...day.sessions];
      sessions[idx] = { ...sessions[idx], ...patch };
      day.sessions = sessions;
      days[activeDay] = day;
      return { ...prev, days };
    });
  };

  const moveSession = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= currentDay.sessions.length) return;
    setDraft((prev) => {
      const days = [...prev.days];
      const day = { ...days[activeDay] };
      const sessions = [...day.sessions];
      const [moved] = sessions.splice(idx, 1);
      sessions.splice(target, 0, moved);
      day.sessions = sessions;
      days[activeDay] = day;
      return { ...prev, days };
    });
  };

  const deleteSession = (idx: number) => {
    setDraft((prev) => {
      const days = [...prev.days];
      const day = { ...days[activeDay] };
      day.sessions = day.sessions.filter((_, i) => i !== idx);
      days[activeDay] = day;
      return { ...prev, days };
    });
  };

  const addSession = () => {
    if (currentDay.sessions.length >= BLUEPRINT_LIMITS.MAX_SESSIONS_PER_DAY) return;
    const last = currentDay.sessions[currentDay.sessions.length - 1];
    const nextStart = last?.end || '12:00';
    setDraft((prev) => {
      const days = [...prev.days];
      const day = { ...days[activeDay] };
      day.sessions = [
        ...day.sessions,
        {
          start: nextStart,
          end: nextStart,
          title: '新增流程項目',
          category: '活動',
          location: '主會場',
          lead: '同工',
          note: '',
        },
      ];
      days[activeDay] = day;
      return { ...prev, days };
    });
  };

  const addDay = () => {
    if (draft.days.length >= BLUEPRINT_LIMITS.MAX_DAYS) return;
    const nextNum = draft.days.length + 1;
    setDraft((prev) => ({
      ...prev,
      days: [
        ...prev.days,
        {
          name: `Day ${nextNum}`,
          sessions: [
            {
              start: '09:00',
              end: '10:00',
              title: '新流程',
              category: '通用',
              location: '主堂',
              lead: '負責人',
              note: '',
            },
          ],
        },
      ],
    }));
    setActiveDay(draft.days.length);
  };

  const deleteCurrentDay = () => {
    if (draft.days.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      days: prev.days.filter((_, idx) => idx !== activeDay),
    }));
    setActiveDay((prev) => Math.max(0, prev - 1));
  };

  const handleSaveClick = async () => {
    setSaving(true);
    try {
      await onSave(draft, pinCode.trim() || initialPinCode);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-modal-title"
    >
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 id="editor-modal-title" className="text-lg font-bold text-white flex items-center gap-2">
              <CalendarCog className="w-5 h-5 text-amber-400" />
              <span>編輯營會時刻表</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isCloudSignedIn
                ? '儲存後將自動同步至雲端與所有觀看中的學員裝置'
                : '儲存後將保留於本機瀏覽器（若需跨裝置同步請以 Google 帳號登入）'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉編輯器"
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Basic Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="editCampTitle" className="text-xs font-semibold text-slate-300 block">
                營會名稱
              </label>
              <input
                id="editCampTitle"
                type="text"
                maxLength={BLUEPRINT_LIMITS.MAX_TITLE}
                value={draft.campTitle}
                onChange={(e) => setDraft((prev) => ({ ...prev, campTitle: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="editCampDate" className="text-xs font-semibold text-slate-300">
                  營會預訂日期
                </label>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, campDate: getTodayIsoDate() }))}
                  className="text-[11px] text-amber-400 hover:text-amber-300 underline"
                >
                  設為今天
                </button>
              </div>
              <input
                id="editCampDate"
                type="date"
                value={draft.campDate}
                onChange={(e) => setDraft((prev) => ({ ...prev, campDate: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-mono-tabular focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="editPinCode" className="text-xs font-semibold text-slate-300 block">
                本機管理 PIN 碼
              </label>
              <input
                id="editPinCode"
                type="text"
                maxLength={12}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-mono-tabular focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Day Switcher */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">天數時程表管理</span>
              <button
                type="button"
                onClick={addDay}
                disabled={draft.days.length >= BLUEPRINT_LIMITS.MAX_DAYS}
                className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 disabled:opacity-40"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>新增天數</span>
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {draft.days.map((day, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveDay(idx)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    idx === activeDay
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {day.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.MAX_DAY_NAME}
                value={currentDay?.name || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => {
                    const days = [...prev.days];
                    days[activeDay] = { ...days[activeDay], name: val };
                    return { ...prev, days };
                  });
                }}
                placeholder="天數名稱（例如：Day 1 (週六)）"
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-400"
              />
              {draft.days.length > 1 && (
                <button
                  type="button"
                  onClick={deleteCurrentDay}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-medium whitespace-nowrap transition"
                >
                  刪除此天
                </button>
              )}
            </div>
          </div>

          {/* Sessions Editor */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                當天行程節點（{currentDay?.sessions.length || 0}）
              </span>
              <button
                type="button"
                onClick={addSession}
                disabled={(currentDay?.sessions.length || 0) >= BLUEPRINT_LIMITS.MAX_SESSIONS_PER_DAY}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1 hover:bg-emerald-500/25 transition disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>加入新環節</span>
              </button>
            </div>

            <div className="space-y-3">
              {currentDay?.sessions.map((s, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <input
                      type="time"
                      value={s.start}
                      onChange={(e) => updateSession(idx, { start: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                    />
                    <input
                      type="time"
                      value={s.end}
                      onChange={(e) => updateSession(idx, { end: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                    />
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.MAX_TITLE}
                      value={s.title}
                      placeholder="流程標題"
                      onChange={(e) => updateSession(idx, { title: e.target.value })}
                      className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-semibold focus:outline-none focus:border-amber-400"
                    />
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.MAX_CATEGORY}
                      value={s.category}
                      placeholder="分類（敬拜/活動）"
                      onChange={(e) => updateSession(idx, { category: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => moveSession(idx, -1)}
                        disabled={idx === 0}
                        title="上移"
                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSession(idx, 1)}
                        disabled={idx === currentDay.sessions.length - 1}
                        title="下移"
                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSession(idx)}
                        title="刪除"
                        className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.MAX_LOCATION}
                      value={s.location}
                      placeholder="場地地點"
                      onChange={(e) => updateSession(idx, { location: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                    />
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.MAX_LEAD}
                      value={s.lead}
                      placeholder="負責人 / 團隊"
                      onChange={(e) => updateSession(idx, { lead: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                    />
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.MAX_NOTE}
                      value={s.note}
                      placeholder="備註說明"
                      onChange={(e) => updateSession(idx, { note: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Team Groups Editor */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span>闖關帶隊老師分組</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    teamGroups:
                      prev.teamGroups.length >= BLUEPRINT_LIMITS.MAX_TEAM_GROUPS
                        ? prev.teamGroups
                        : [
                            ...prev.teamGroups,
                            { teamName: `第${prev.teamGroups.length + 1}隊`, leaders: '' },
                          ],
                  }))
                }
                className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>新增隊伍</span>
              </button>
            </div>

            <div className="space-y-2">
              {draft.teamGroups.map((group, gIdx) => (
                <div key={gIdx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.MAX_TEAM_NAME}
                    value={group.teamName}
                    placeholder="隊名"
                    onChange={(e) =>
                      setDraft((prev) => {
                        const teamGroups = [...prev.teamGroups];
                        teamGroups[gIdx] = { ...teamGroups[gIdx], teamName: e.target.value };
                        return { ...prev, teamGroups };
                      })
                    }
                    className="col-span-4 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.MAX_TEAM_LEADERS}
                    value={group.leaders}
                    placeholder="帶隊老師 / 輔導名單"
                    onChange={(e) =>
                      setDraft((prev) => {
                        const teamGroups = [...prev.teamGroups];
                        teamGroups[gIdx] = { ...teamGroups[gIdx], leaders: e.target.value };
                        return { ...prev, teamGroups };
                      })
                    }
                    className="col-span-7 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        teamGroups: prev.teamGroups.filter((_, i) => i !== gIdx),
                      }))
                    }
                    className="col-span-1 p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400 flex justify-center"
                    title="移除隊伍"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/75 flex items-center justify-between gap-3 flex-wrap">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs text-rose-400 hover:text-rose-300 underline"
            >
              還原預設資料
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-300">確定還原預設營會範例？</span>
              <button
                type="button"
                onClick={() => {
                  setDraft(createDefaultCampData());
                  setActiveDay(0);
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-semibold"
              >
                確認還原
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs"
              >
                取消
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium transition"
            >
              取消
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveClick()}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs sm:text-sm font-bold transition"
            >
              {saving ? '儲存中...' : '儲存時刻表'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
