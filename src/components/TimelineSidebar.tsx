import { useMemo, useState } from 'react';
import { Search, Users, X } from 'lucide-react';
import { CampDay, TeamGroup } from '../types/camp';

interface TimelineSidebarProps {
  day: CampDay | undefined;
  activeSessionIndex: number;
  teamGroups: TeamGroup[];
  isEditor: boolean;
  onSelectSession: (index: number) => void;
}

export function TimelineSidebar({
  day,
  activeSessionIndex,
  teamGroups,
  isEditor,
  onSelectSession,
}: TimelineSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const sessions = day?.sessions || [];
  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions
      .map((session, index) => ({ session, index }))
      .filter(({ session }) => {
        if (!q) return true;
        return (
          session.title.toLowerCase().includes(q) ||
          session.location.toLowerCase().includes(q) ||
          session.lead.toLowerCase().includes(q) ||
          session.category.toLowerCase().includes(q)
        );
      });
  }, [sessions, searchQuery]);

  return (
    <aside className="lg:col-span-5 bg-slate-900/75 backdrop-blur-md border border-slate-800 rounded-3xl p-5 sm:p-6 flex flex-col gap-4 max-h-[820px]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-white">
            {day?.name || '當日'} 完整流程
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {isEditor
              ? '點擊任一時段即可切換為主舞台流程'
              : '當日完整營會時程一覽'}
          </p>
        </div>
        <span className="text-xs font-mono-tabular text-slate-400 shrink-0 pt-1">
          共 {sessions.length} 個時段
        </span>
      </div>

      {/* Live filter input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="搜尋流程、場地或負責人..."
          className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-xs sm:text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="清除搜尋"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Timeline list */}
      <div className="overflow-y-auto pr-1 space-y-2 flex-1">
        {filteredSessions.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            {sessions.length === 0 ? '尚無行程安排' : '沒有符合搜尋條件的時段'}
          </div>
        ) : (
          filteredSessions.map(({ session, index }) => {
            const isActive = index === activeSessionIndex;
            const isPast = index < activeSessionIndex;

            return (
              <button
                key={`${index}-${session.start}-${session.title}`}
                type="button"
                onClick={() => onSelectSession(index)}
                className={`w-full text-left p-3.5 rounded-2xl border transition flex items-start justify-between gap-3 ${
                  isActive
                    ? 'bg-amber-500/12 border-amber-400/50 text-white'
                    : isPast
                      ? 'bg-slate-950/40 border-slate-800/70 text-slate-400 hover:bg-slate-800/40'
                      : 'bg-slate-950/75 border-slate-800 text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`font-mono-tabular font-bold ${
                        isActive ? 'text-amber-400' : 'text-slate-400'
                      }`}
                    >
                      {session.start} - {session.end}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-slate-400">{session.category || '活動'}</span>
                  </div>
                  <div
                    className={`font-semibold text-sm sm:text-base truncate ${
                      isActive ? 'text-white' : isPast ? 'text-slate-300' : 'text-slate-100'
                    }`}
                  >
                    {session.title}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {session.location} · {session.lead}
                  </div>
                </div>

                <span
                  className={`text-[11px] font-medium shrink-0 pt-0.5 whitespace-nowrap ${
                    isActive
                      ? 'text-amber-400'
                      : isPast
                        ? 'text-slate-500'
                        : 'text-slate-400'
                  }`}
                >
                  {isActive ? '進行中' : isPast ? '已結束' : '未開始'}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Team Leader Groupings */}
      {teamGroups.length > 0 && (
        <div className="pt-3.5 border-t border-slate-800 text-xs text-slate-300 space-y-2">
          <div className="font-semibold text-amber-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>闖關帶隊老師分組</span>
          </div>
          <div className="space-y-1">
            {teamGroups.map((group, idx) => (
              <div key={`${idx}-${group.teamName}`} className="flex items-baseline gap-1.5">
                <span className="text-slate-400 shrink-0">{group.teamName}：</span>
                <span className="text-slate-200">{group.leaders}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
