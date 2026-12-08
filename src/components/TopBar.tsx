import {
  Bell,
  BellOff,
  Eye,
  Flame,
  Lock,
  Maximize2,
  Minimize2,
  Plus,
  Share2,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ConsoleAccessMode } from '../types/camp';

interface TopBarProps {
  campTitle: string;
  campDate: string;
  liveClock: string;
  isCloudSynced: boolean;
  accessMode: ConsoleAccessMode;
  isProjection: boolean;
  isSoundEnabled: boolean;
  isNotifyEnabled: boolean;
  onToggleNotify: () => void;
  onToggleSound: () => void;
  onToggleProjection: () => void;
  onOpenLogin: () => void;
  onCopyViewerLink: () => void;
  onQuickAddSession: () => void;
  onOpenEditor: () => void;
  onLockToViewer: () => void;
}

export function TopBar({
  campTitle,
  campDate,
  liveClock,
  isCloudSynced,
  accessMode,
  isProjection,
  isSoundEnabled,
  isNotifyEnabled,
  onToggleNotify,
  onToggleSound,
  onToggleProjection,
  onOpenLogin,
  onCopyViewerLink,
  onQuickAddSession,
  onOpenEditor,
  onLockToViewer,
}: TopBarProps) {
  const isEditor = accessMode !== 'viewer';

  return (
    <header className="bg-slate-900/75 backdrop-blur-md border border-slate-800/90 rounded-2xl px-4 sm:px-6 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-slate-950 shrink-0">
          <Flame className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl lg:text-2xl font-extrabold tracking-tight text-white truncate">
            {campTitle}
          </h1>
          <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5 flex-wrap">
            <span className="font-mono-tabular">日期 {campDate}</span>
            <span aria-hidden="true">·</span>
            {isCloudSynced ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                雲端即時同步
              </span>
            ) : (
              <span>本機即時同步</span>
            )}
            <span aria-hidden="true">·</span>
            <span>
              {accessMode === 'cloud-admin'
                ? '雲端控台模式'
                : accessMode === 'local-pin'
                  ? '本機控台模式'
                  : '觀看模式'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center flex-wrap gap-2">
        <div className="px-3.5 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-slate-100 font-mono-tabular text-sm sm:text-base font-bold whitespace-nowrap shrink-0">
          {liveClock}
        </div>

        <button
          type="button"
          onClick={onToggleNotify}
          aria-pressed={isNotifyEnabled}
          className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px] ${
            isNotifyEnabled
              ? 'bg-sky-500/15 border-sky-400/40 text-sky-300 hover:bg-sky-500/25'
              : 'bg-slate-800/80 border-slate-700/70 text-slate-300 hover:bg-slate-800'
          }`}
        >
          {isNotifyEnabled ? (
            <Bell className="w-4 h-4 text-sky-400 shrink-0" />
          ) : (
            <BellOff className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <span className="hidden sm:inline">{isNotifyEnabled ? '通知開' : '通知關'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={isSoundEnabled}
          className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px] ${
            isSoundEnabled
              ? 'bg-slate-800/90 border-slate-700 text-slate-100 hover:bg-slate-800'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
          }`}
        >
          {isSoundEnabled ? (
            <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-500 shrink-0" />
          )}
          <span className="hidden sm:inline">{isSoundEnabled ? '提示音開' : '提示音關'}</span>
        </button>

        {!isProjection ? (
          <button
            type="button"
            onClick={onToggleProjection}
            title="切換大螢幕投影模式 (快捷鍵 F)"
            className="px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-slate-200 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Maximize2 className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="hidden sm:inline">投影模式</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleProjection}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Minimize2 className="w-4 h-4 shrink-0" />
            <span>離開投影</span>
          </button>
        )}

        {!isProjection && !isEditor && (
          <>
            <button
              type="button"
              onClick={onCopyViewerLink}
              className="px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-slate-200 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Share2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">分享觀看</span>
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>控台登入</span>
            </button>
          </>
        )}

        {!isProjection && isEditor && (
          <>
            <button
              type="button"
              onClick={onCopyViewerLink}
              className="px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-slate-200 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Share2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">觀看連結</span>
            </button>

            <button
              type="button"
              onClick={onQuickAddSession}
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>新增流程</span>
            </button>

            <button
              type="button"
              onClick={onOpenEditor}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>編輯時刻表</span>
            </button>

            <button
              type="button"
              onClick={onLockToViewer}
              title="切換回純觀看模式"
              className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">鎖定觀看</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
