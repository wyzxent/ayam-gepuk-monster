/**
 * Open/closed status (SPEC §6.9): computed in Asia/Kuala_Lumpur time via
 * Intl.DateTimeFormat, never the visitor's clock zone.
 */
import type { WeeklyHours } from '../data/business';

export interface LocalTime {
  /** 0 = Ahad … 6 = Sabtu */
  day: number;
  /** Minutes after midnight. */
  minutes: number;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function localTime(now: Date, timeZone: string): LocalTime {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return { day: WEEKDAYS.indexOf(get('weekday')), minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

export type Status = { open: true } | { open: false; nextDay: number; nextMinutes: number } | { open: false; nextDay: null };

/** Is the stall open at `t`? Shifts with close < open run past midnight into the next day. */
export function statusAt(t: LocalTime, hours: WeeklyHours): Status {
  const yesterday = (t.day + 6) % 7;
  for (const s of hours[yesterday] ?? []) {
    if (s.close < s.open && t.minutes < s.close) return { open: true };
  }
  for (const s of hours[t.day] ?? []) {
    const overnight = s.close < s.open;
    if (t.minutes >= s.open && (overnight || t.minutes < s.close)) return { open: true };
  }
  // Next opening: later today, then the following 7 days.
  for (let d = 0; d <= 7; d++) {
    const day = (t.day + d) % 7;
    const opens = (hours[day] ?? []).map((s) => s.open).filter((o) => d > 0 || o > t.minutes);
    if (opens.length) return { open: false, nextDay: day, nextMinutes: Math.min(...opens) };
  }
  return { open: false, nextDay: null };
}

export const formatTime = (minutes: number): string => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
