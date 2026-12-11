import { addDays, diffDays, type YMD } from "@/lib/date";

export interface DdayResult {
  /** target - base (일) */
  diff: number;
  /** "D-30", "D-Day", "D+12" */
  label: string;
}

/** 기준일(base)부터 목표일(target)까지 D-day */
export function dday(base: YMD, target: YMD): DdayResult {
  const diff = diffDays(base, target);
  const label = diff === 0 ? "D-Day" : diff > 0 ? `D-${diff}` : `D+${-diff}`;
  return { diff, label };
}

/**
 * 시작일부터 기준일까지 며칠째인지.
 * includeStart=true 이면 시작일을 1일째로 센다 (연애·기념일·아기 생후일수 방식).
 */
export function daysSince(start: YMD, base: YMD, includeStart: boolean): number {
  return diffDays(start, base) + (includeStart ? 1 : 0);
}

/**
 * 시작일로부터 N일째 되는 날.
 * includeStart=true: 시작일이 1일째 (100일 = 시작일 + 99일)
 * includeStart=false: 시작일 + N일
 */
export function nthDay(start: YMD, n: number, includeStart: boolean): YMD {
  return addDays(start, includeStart ? n - 1 : n);
}
