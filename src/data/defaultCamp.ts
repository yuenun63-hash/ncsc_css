import { BLUEPRINT_LIMITS, CampScheduleData, CampSession } from '../types/camp';

export const DEFAULT_LOCAL_PIN = '1234';
export const DEFAULT_CAMP_ID = 'main';

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultCampData(): CampScheduleData {
  return {
    campTitle: '節制 週末營流程',
    campDate: getTodayIsoDate(),
    days: [
      {
        name: 'Day 1 (週六)',
        sessions: [
          {
            start: '09:00',
            end: '09:45',
            title: '營會報到與相見歡',
            category: '報到',
            location: '一樓大廳',
            lead: '行政組 / 小隊輔',
            note: '領取營會手冊與名牌，小隊輔引導破冰認識彼此。',
          },
          {
            start: '09:45',
            end: '10:30',
            title: '開幕敬拜與異象分享',
            category: '敬拜',
            location: '主堂',
            lead: '敬拜團 / 營長',
            note: '詩歌讚美，由營長分享本屆營會主題「節制」的屬靈意義。',
          },
          {
            start: '10:30',
            end: '12:00',
            title: '主題信息（一）：心靈的剎車系統',
            category: '信息',
            location: '主堂',
            lead: '主任牧師',
            note: '學習在面對情緒與誘惑時，如何靠著真理設立健康界線。',
          },
          {
            start: '12:00',
            end: '13:30',
            title: '午餐與午休交誼',
            category: '用餐',
            location: '副堂 / 餐廳',
            lead: '生活組',
            note: '享用美味午餐，小組彼此分享生活與上午心得。',
          },
          {
            start: '13:30',
            end: '15:30',
            title: '大地闖關遊戲：突破重圍',
            category: '活動',
            location: '戶外廣場',
            lead: '活動組',
            note: '透過戶外團隊闖關體驗，實踐溝通、合作與自我控制。',
          },
          {
            start: '15:30',
            end: '16:00',
            title: '下午茶點心與小歇',
            category: '休息',
            location: '交誼廳',
            lead: '總務組',
            note: '補充能量，提供水果與特製點心。',
          },
          {
            start: '16:00',
            end: '17:30',
            title: '分組工作坊：生活節制大作戰',
            category: '工作坊',
            location: '各分組教室',
            lead: '各組輔導',
            note: '探討手機使用、金錢管理、時間規劃等切身主題。',
          },
          {
            start: '17:30',
            end: '19:00',
            title: '晚餐時光',
            category: '用餐',
            location: '餐廳',
            lead: '生活組',
            note: '各小隊聚餐、休息交誼。',
          },
        ],
      },
      {
        name: 'Day 2 (週日)',
        sessions: [
          {
            start: '08:30',
            end: '09:15',
            title: '晨光靈修與早禱',
            category: '靈修',
            location: '副堂',
            lead: '輔導組',
            note: '以安靜默想開始新的一天，領受當天神的話語。',
          },
          {
            start: '09:15',
            end: '10:30',
            title: '主題信息（二）：自由的真諦',
            category: '信息',
            location: '主堂',
            lead: '特邀講員',
            note: '真節制帶來真自由，立志在生活中過得勝生活。',
          },
          {
            start: '10:30',
            end: '12:00',
            title: '主日聯合崇拜與差遣祝福',
            category: '敬拜',
            location: '主堂',
            lead: '教牧團隊',
            note: '獻詩、感恩見證與差遣禮。',
          },
          {
            start: '12:00',
            end: '13:30',
            title: '愛宴聚餐與大合照',
            category: '用餐',
            location: '大廳',
            lead: '全體工作人員',
            note: '營會圓滿結營，合照留念。',
          },
        ],
      },
    ],
    teamGroups: [
      { teamName: '第一隊', leaders: '曉菁老師、哲于' },
      { teamName: '第二隊', leaders: '宇涵老師、弘昌' },
      { teamName: '第三隊', leaders: '主恩、錫安、宇樂' },
    ],
  };
}

export function timeToSeconds(timeStr: string): number {
  if (!timeStr || !timeStr.includes(':')) return 0;
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(24 * 3600, h * 3600 + m * 60));
}

export function getSessionDurationSeconds(session: CampSession | undefined): number {
  if (!session) return 0;
  const diff = timeToSeconds(session.end) - timeToSeconds(session.start);
  return Math.max(60, diff);
}

export function findSessionIndexForNow(sessions: CampSession[], now: Date = new Date()): number {
  if (!sessions.length) return 0;
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  for (let i = 0; i < sessions.length; i++) {
    const startSec = timeToSeconds(sessions[i].start);
    const endSec = timeToSeconds(sessions[i].end);
    if (nowSec >= startSec && nowSec < endSec) {
      return i;
    }
  }

  if (nowSec < timeToSeconds(sessions[0].start)) {
    return 0;
  }
  return sessions.length - 1;
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function sanitizeCampData(raw: CampScheduleData): CampScheduleData {
  const campTitle = (raw.campTitle || '教會營會流程').trim().slice(0, BLUEPRINT_LIMITS.MAX_TITLE) || '教會營會流程';
  const campDate = BLUEPRINT_LIMITS.DATE_REGEX.test(raw.campDate || '')
    ? raw.campDate
    : getTodayIsoDate();

  const days = (raw.days?.length ? raw.days : createDefaultCampData().days)
    .slice(0, BLUEPRINT_LIMITS.MAX_DAYS)
    .map((day, idx) => ({
      name: (day.name || `Day ${idx + 1}`).trim().slice(0, BLUEPRINT_LIMITS.MAX_DAY_NAME) || `Day ${idx + 1}`,
      sessions: (day.sessions || [])
        .slice(0, BLUEPRINT_LIMITS.MAX_SESSIONS_PER_DAY)
        .map((s) => ({
          start: (s.start || '09:00').slice(0, BLUEPRINT_LIMITS.MAX_TIME_STR),
          end: (s.end || '10:00').slice(0, BLUEPRINT_LIMITS.MAX_TIME_STR),
          title: (s.title || '未命名流程').trim().slice(0, BLUEPRINT_LIMITS.MAX_TITLE) || '未命名流程',
          category: (s.category || '活動').trim().slice(0, BLUEPRINT_LIMITS.MAX_CATEGORY) || '活動',
          location: (s.location || '主會場').trim().slice(0, BLUEPRINT_LIMITS.MAX_LOCATION) || '主會場',
          lead: (s.lead || '同工').trim().slice(0, BLUEPRINT_LIMITS.MAX_LEAD) || '同工',
          note: (s.note || '').trim().slice(0, BLUEPRINT_LIMITS.MAX_NOTE),
        })),
    }));

  const teamGroups = (raw.teamGroups || [])
    .slice(0, BLUEPRINT_LIMITS.MAX_TEAM_GROUPS)
    .filter((g) => g.teamName.trim() || g.leaders.trim())
    .map((g) => ({
      teamName: (g.teamName || '小隊').trim().slice(0, BLUEPRINT_LIMITS.MAX_TEAM_NAME) || '小隊',
      leaders: (g.leaders || '').trim().slice(0, BLUEPRINT_LIMITS.MAX_TEAM_LEADERS),
    }));

  return {
    campTitle,
    campDate,
    days,
    teamGroups,
  };
}
