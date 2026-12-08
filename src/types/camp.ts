export interface CampSession {
  start: string;
  end: string;
  title: string;
  category: string;
  location: string;
  lead: string;
  note: string;
}

export interface CampDay {
  name: string;
  sessions: CampSession[];
}

export interface TeamGroup {
  teamName: string;
  leaders: string;
}

export interface CampScheduleData {
  campTitle: string;
  campDate: string;
  days: CampDay[];
  teamGroups: TeamGroup[];
}

export interface CampLiveState {
  currentDayIndex: number;
  currentSessionIndex: number;
  isRealTimeSync: boolean;
  isPaused: boolean;
  pausedRemainingSec: number;
  timerAnchorAtMs: number;
}

export interface CampCloudDoc extends CampScheduleData, CampLiveState {
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ConsoleAccessMode = 'viewer' | 'local-pin' | 'cloud-admin';

export interface ToastNotice {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

export const BLUEPRINT_LIMITS = {
  CAMP_ID_REGEX: /^[a-zA-Z0-9_-]{1,128}$/,
  DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  MAX_TITLE: 120,
  MAX_DAYS: 14,
  MAX_DAY_NAME: 60,
  MAX_SESSIONS_PER_DAY: 40,
  MAX_TIME_STR: 10,
  MAX_CATEGORY: 40,
  MAX_LOCATION: 80,
  MAX_LEAD: 80,
  MAX_NOTE: 500,
  MAX_TEAM_GROUPS: 20,
  MAX_TEAM_NAME: 40,
  MAX_TEAM_LEADERS: 120,
} as const;
