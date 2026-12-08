import {
  ArrowRight,
  ChevronLeft,
  FastForward,
  MapPin,
  Pause,
  Play,
  UserCheck,
} from 'lucide-react';
import { formatCountdown, getSessionDurationSeconds } from '../data/defaultCamp';
import { CampSession } from '../types/camp';

interface LiveStageCardProps {
  session: CampSession | undefined;
  nextSession: CampSession | undefined;
  sessionIndex: number;
  totalSessions: number;
  remainingSeconds: number;
  isPaused: boolean;
  isRealTimeSync: boolean;
  isEditor: boolean;
  isProjection: boolean;
  onTogglePause: () => void;
  onPrevSession: () => void;
  onNextSession: () => void;
}

export function LiveStageCard({
  session,
  nextSession,
  sessionIndex,
  totalSessions,
  remainingSeconds,
  isPaused,
  isRealTimeSync,
  isEditor,
  isProjection,
  onTogglePause,
  onPrevSession,
  onNextSession,
}: LiveStageCardProps) {
  const totalSec = getSessionDurationSeconds(session);
  const durationMinutes = Math.round(totalSec / 60);
  const clampedRemain = Math.max(0, Math.min(totalSec, remainingSeconds));
  const elapsedSec = Math.max(0, totalSec - clampedRemain);
  const progressPct = totalSec > 0 ? Math.min(100, Math.max(0, Math.round((elapsedSec / totalSec) * 100))) : 100;
  const isNearEnd = clampedRemain > 0 && clampedRemain <= 60;

  return (
    <section className={`${isProjection ? 'lg:col-span-12' : 'lg:col-span-7'} flex flex-col gap-5`}>
      <div className="bg-slate-900/75 backdrop-blur-md border border-slate-800 rounded-3xl p-6 sm:p-9 relative overflow-hidden">
        <div className="relative z-10 flex flex-col gap-6">
          {/* Unboxed typographic status header */}
          <div className="flex items-center justify-between gap-3 flex-wrap text-xs sm:text-sm text-slate-400">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-bold text-amber-400 tracking-wide">
                {isPaused ? '計時已暫停' : '目前進行中'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-200 font-medium">{session?.category || '營會'}</span>
              <span aria-hidden="true">·</span>
              <span>{isRealTimeSync ? '自動對時中' : '手動控台計時'}</span>
            </div>
            <span className="font-mono-tabular text-slate-400">
              流程 {totalSessions > 0 ? sessionIndex + 1 : 0} / {totalSessions}
            </span>
          </div>

          {session ? (
            <div key={`${sessionIndex}-${session.title}`} className="animate-session-enter space-y-4">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="font-mono-tabular text-xl sm:text-2xl lg:text-3xl font-bold text-amber-400">
                  {session.start} - {session.end}
                </span>
                <span className="text-sm sm:text-base text-slate-400 font-mono-tabular">
                  ({durationMinutes} 分鐘)
                </span>
              </div>

              <h2
                className={`${
                  isProjection
                    ? 'text-4xl sm:text-6xl lg:text-7xl'
                    : 'text-3xl sm:text-4xl lg:text-5xl'
                } font-extrabold tracking-tight text-white leading-tight text-balance`}
              >
                {session.title}
              </h2>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-3xl">
                {session.note || '請依照輔導同工引導參與本階段活動。'}
              </p>

              {/* Inline metadata instead of nested cards */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm sm:text-base text-slate-200">
                <div className="inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{session.location || '營地主會場'}</span>
                </div>
                <div className="inline-flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>{session.lead || '輔導同工'}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-6 space-y-2">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white">本日尚無流程</h2>
              <p className="text-slate-400">請切換其他天數，或進入編輯時刻表新增流程節點。</p>
            </div>
          )}

          {/* Countdown & Progress */}
          <div className="pt-5 border-t border-slate-800 space-y-3.5">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div>
                <span className="text-xs sm:text-sm font-medium text-slate-400 block mb-1">
                  本階段剩餘時間
                </span>
                <div className="flex items-center gap-3.5">
                  <span
                    className={`font-mono-tabular ${
                      isProjection
                        ? 'text-6xl sm:text-7xl lg:text-8xl'
                        : 'text-5xl sm:text-6xl'
                    } font-extrabold tracking-tight ${
                      isNearEnd ? 'text-rose-400' : 'text-white'
                    }`}
                  >
                    {session ? formatCountdown(clampedRemain) : '00:00'}
                  </span>

                  {isEditor && session && (
                    <button
                      type="button"
                      onClick={onTogglePause}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm font-medium text-slate-100 flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      {isPaused ? (
                        <>
                          <Play className="w-4 h-4 text-emerald-400" />
                          <span>繼續</span>
                        </>
                      ) : (
                        <>
                          <Pause className="w-4 h-4 text-amber-400" />
                          <span>暫停</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-400 block mb-1">流程進度</span>
                <span className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-amber-400">
                  {session ? `${progressPct}%` : '0%'}
                </span>
              </div>
            </div>

            <div className="w-full h-4 rounded-full bg-slate-950 border border-slate-800 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full progress-shimmer transition-all duration-500 ease-out"
                style={{ width: `${session ? progressPct : 0}%` }}
              />
            </div>
          </div>

          {/* Editor Stage Step Controls */}
          {isEditor && session && (
            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={onPrevSession}
                disabled={sessionIndex <= 0}
                className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap"
              >
                <ChevronLeft className="w-5 h-5" />
                <span>上一個流程</span>
              </button>

              <button
                type="button"
                onClick={onNextSession}
                disabled={sessionIndex >= totalSessions - 1}
                className="flex-1 px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap"
              >
                <span>
                  {sessionIndex >= totalSessions - 1 ? '已為本日最後一個流程' : '切換到下一個流程'}
                </span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Up Next Preview */}
      {nextSession && (
        <div className="bg-slate-900/65 border border-slate-800 rounded-2xl px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center text-sky-400 shrink-0">
              <FastForward className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs sm:text-sm">
                <span className="font-bold text-sky-400">即將開始</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono-tabular font-semibold text-slate-300">
                  {nextSession.start} - {nextSession.end}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-white truncate mt-0.5">
                {nextSession.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 truncate">
                {nextSession.location} · {nextSession.lead}
              </p>
            </div>
          </div>

          {isEditor && (
            <button
              type="button"
              onClick={onNextSession}
              className="shrink-0 px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/30 text-xs sm:text-sm font-semibold transition whitespace-nowrap"
            >
              立即切換
            </button>
          )}
        </div>
      )}
    </section>
  );
}
