/**
 * 날짜는 모두 "YYYY-MM-DD" 문자열(현지 날짜)로 다룬다.
 * 내부 계산은 UTC 자정 기준 일수로 바꿔 시간대·서머타임 영향을 없앤다.
 */

const DAY = 86_400_000;

export interface YMD {
  y: number;
  m: number; // 1-12
  d: number;
}

export function parseYMD(s: string): YMD | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
  return { y, m: mo, d };
}

export function toYMDString({ y, m, d }: YMD): string {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 1970-01-01부터의 일수 */
export function dayNumber({ y, m, d }: YMD): number {
  return Math.floor(Date.UTC(y, m - 1, d) / DAY);
}

export function fromDayNumber(n: number): YMD {
  const dt = new Date(n * DAY);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

/** b - a (일) */
export function diffDays(a: YMD, b: YMD): number {
  return dayNumber(b) - dayNumber(a);
}

export function addDays(a: YMD, n: number): YMD {
  return fromDayNumber(dayNumber(a) + n);
}

/** 월 더하기. 말일 보정: 1/31 + 1개월 → 2/28(29) */
export function addMonths(a: YMD, n: number): YMD {
  const total = a.y * 12 + (a.m - 1) + n;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return { y, m, d: Math.min(a.d, daysInMonth(y, m)) };
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function weekday(a: YMD): string {
  return WEEKDAYS[new Date(Date.UTC(a.y, a.m - 1, a.d)).getUTCDay()];
}

export function formatKoreanDate(a: YMD): string {
  return `${a.y}년 ${a.m}월 ${a.d}일 (${weekday(a)})`;
}

/** 브라우저 현지 기준 오늘 (클라이언트에서만 호출) */
export function todayLocal(): YMD {
  const now = new Date();
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}
