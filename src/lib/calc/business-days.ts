/**
 * 영업일(평일) · 민법 기한 계산 로직
 *
 * - 주말(일요일 + 선택적 토요일)과 대한민국 법정공휴일·대체공휴일(2025~2028년)을 제외한다.
 * - 사용자 지정 휴무일(회사 창립기념일·임시휴무 등)도 함께 제외할 수 있다.
 * - 민법 제157조(초일 불산입)와 제161조(말일이 토요일·공휴일이면 익일 만료)에 따른 법정 기한도 함께 계산한다.
 */
import {
  getHoliday,
  isSupportedHolidayYear,
  type HolidayEntry,
} from "@/data/rates/holidays";
import {
  addDays,
  dayNumber,
  diffDays,
  fromDayNumber,
  parseYMD,
  toYMDString,
  type YMD,
} from "@/lib/date";

export interface BusinessDayOptions {
  /** 법정 공휴일·대체공휴일 제외 (기본 true) */
  excludeHolidays?: boolean;
  /** 토요일 제외 (기본 true, 주 5일제 기준) */
  excludeSaturday?: boolean;
  /** 추가 사용자 휴무일 목록 ("YYYY-MM-DD" 배열) */
  customHolidays?: string[];
}

export interface HolidayHit {
  date: YMD;
  ymd: string;
  name: string;
  isWeekend: boolean;
  isCustom: boolean;
  kind?: HolidayEntry["kind"];
}

export interface DayClassification {
  isBusinessDay: boolean;
  isSaturday: boolean;
  isSunday: boolean;
  isWeekend: boolean;
  holiday?: HolidayEntry;
  isCustomHoliday: boolean;
  reason?: string;
}

const DEFAULT_OPTS = {
  excludeHolidays: true,
  excludeSaturday: true,
};

function dayOfWeek(d: YMD): number {
  return new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay(); // 0=일 .. 6=토
}

function normalizeCustomSet(customHolidays?: string[]): Set<string> {
  const set = new Set<string>();
  if (!customHolidays) return set;
  for (const raw of customHolidays) {
    const parsed = parseYMD(raw.trim());
    if (parsed) set.add(toYMDString(parsed));
  }
  return set;
}

/** 특정 날짜가 영업일인지 판정한다 */
export function classifyDay(
  d: YMD,
  options: BusinessDayOptions = {},
  customSet?: Set<string>,
): DayClassification {
  const excludeHolidays = options.excludeHolidays ?? DEFAULT_OPTS.excludeHolidays;
  const excludeSaturday = options.excludeSaturday ?? DEFAULT_OPTS.excludeSaturday;
  const custom = customSet ?? normalizeCustomSet(options.customHolidays);

  const dow = dayOfWeek(d);
  const isSunday = dow === 0;
  const isSaturday = dow === 6;
  const isWeekend = isSunday || (excludeSaturday && isSaturday);
  const ymd = toYMDString(d);
  const holiday = excludeHolidays ? getHoliday(ymd) : undefined;
  const isCustomHoliday = custom.has(ymd);

  const isBusinessDay = !isWeekend && !holiday && !isCustomHoliday;

  let reason: string | undefined;
  if (!isBusinessDay) {
    if (holiday) reason = holiday.name;
    else if (isCustomHoliday) reason = "추가 휴무일";
    else if (isSunday) reason = "일요일";
    else if (isSaturday) reason = "토요일";
  }

  return {
    isBusinessDay,
    isSaturday,
    isSunday,
    isWeekend,
    holiday,
    isCustomHoliday,
    reason,
  };
}

export interface CountBusinessDaysResult {
  /** 정렬된 시작·종료일 */
  start: YMD;
  end: YMD;
  /** 시작일이 종료일보다 뒤여서 자동 교환되었는지 */
  swapped: boolean;
  /** 계산 대상 총 달력 일수 */
  totalDays: number;
  /** 영업일 수 */
  businessDays: number;
  /** 총 휴일 수 (주말 + 평일 공휴일 + 평일 추가 휴무) */
  nonBusinessDays: number;
  /** 토·일요일 수 (토요일 제외 해제 시 일요일만) */
  weekendDays: number;
  /** 주말과 겹치지 않은 평일 공휴일 수 */
  weekdayHolidayDays: number;
  /** 주말·법정공휴일과 겹치지 않은 사용자 지정 휴무일 수 */
  customHolidayDays: number;
  /** 기간 안에 걸린 법정 공휴일 및 추가 휴무일 목록 */
  holidays: HolidayHit[];
  /** 공휴일 데이터 미지원 연도 (2025~2028 외) */
  unsupportedYears: number[];
}

const MAX_SPAN_DAYS = 366 * 20; // 최대 20년

/** 두 날짜 사이의 영업일 수와 공휴일 내역을 계산한다 */
export function countBusinessDays(
  a: YMD,
  b: YMD,
  options: BusinessDayOptions & { includeStart?: boolean } = {},
): CountBusinessDaysResult {
  const includeStart = options.includeStart ?? true;
  const excludeHolidays = options.excludeHolidays ?? DEFAULT_OPTS.excludeHolidays;
  const customSet = normalizeCustomSet(options.customHolidays);

  const numA = dayNumber(a);
  const numB = dayNumber(b);
  const swapped = numA > numB;
  const startNum = swapped ? numB : numA;
  const endNum = swapped ? numA : numB;
  const start = swapped ? b : a;
  const end = swapped ? a : b;

  const iterStart = includeStart ? startNum : startNum + 1;
  const clampedEnd = Math.min(endNum, iterStart + MAX_SPAN_DAYS);

  let totalDays = 0;
  let businessDays = 0;
  let weekendDays = 0;
  let weekdayHolidayDays = 0;
  let customHolidayDays = 0;
  const holidays: HolidayHit[] = [];
  const unsupportedSet = new Set<number>();

  for (let n = iterStart; n <= clampedEnd; n++) {
    const d = fromDayNumber(n);
    totalDays += 1;

    if (excludeHolidays && !isSupportedHolidayYear(d.y)) {
      unsupportedSet.add(d.y);
    }

    const c = classifyDay(d, options, customSet);
    if (c.isBusinessDay) {
      businessDays += 1;
    } else {
      if (c.isWeekend) weekendDays += 1;
      else if (c.holiday) weekdayHolidayDays += 1;
      else if (c.isCustomHoliday) customHolidayDays += 1;
    }

    if (c.holiday) {
      holidays.push({
        date: d,
        ymd: toYMDString(d),
        name: c.holiday.name,
        isWeekend: c.isWeekend,
        isCustom: false,
        kind: c.holiday.kind,
      });
    } else if (c.isCustomHoliday) {
      holidays.push({
        date: d,
        ymd: toYMDString(d),
        name: "추가 휴무일",
        isWeekend: c.isWeekend,
        isCustom: true,
      });
    }
  }

  return {
    start,
    end,
    swapped,
    totalDays,
    businessDays,
    nonBusinessDays: totalDays - businessDays,
    weekendDays,
    weekdayHolidayDays,
    customHolidayDays,
    holidays,
    unsupportedYears: [...unsupportedSet].sort((x, y) => x - y),
  };
}

export interface AddBusinessDaysResult {
  base: YMD;
  /** 입력한 영업일 수 (양수: 후, 음수: 전, 0: 기준일) */
  delta: number;
  target: YMD;
  /** 달력 기준 차이 일수 (target - base) */
  calendarDays: number;
  /** 이동 구간에서 건너뛴 주말 수 */
  skippedWeekends: number;
  /** 이동 구간에서 건너뛴 평일 공휴일·추가 휴무일 수 */
  skippedWeekdayHolidays: number;
  /** 이동 구간에 포함된 공휴일·추가 휴무일 목록 */
  holidays: HolidayHit[];
  /** 기준일 자체가 영업일이었는지 */
  baseIsBusinessDay: boolean;
  /** 공휴일 데이터 미지원 연도 */
  unsupportedYears: number[];
}

const MAX_BUSINESS_STEPS = 2000;

/**
 * 기준일로부터 N영업일 후(양수) 또는 전(음수) 날짜를 구한다.
 * - 기본(includeStart=false): 초일 불산입 — 기준일 다음 날(또는 전날)부터 1영업일씩 센다.
 * - includeStart=true: 기준일이 영업일이면 당일을 1영업일째로 포함한다(N=1이면 당일).
 */
export function addBusinessDays(
  base: YMD,
  delta: number,
  options: BusinessDayOptions & { includeStart?: boolean } = {},
): AddBusinessDaysResult {
  const excludeHolidays = options.excludeHolidays ?? DEFAULT_OPTS.excludeHolidays;
  const includeStart = options.includeStart ?? false;
  const customSet = normalizeCustomSet(options.customHolidays);

  const clampedDelta = Math.trunc(Math.max(-MAX_BUSINESS_STEPS, Math.min(MAX_BUSINESS_STEPS, delta)));
  const baseCheck = classifyDay(base, options, customSet);
  const unsupportedSet = new Set<number>();
  if (excludeHolidays && !isSupportedHolidayYear(base.y)) {
    unsupportedSet.add(base.y);
  }

  if (clampedDelta === 0) {
    return {
      base,
      delta: 0,
      target: base,
      calendarDays: 0,
      skippedWeekends: 0,
      skippedWeekdayHolidays: 0,
      holidays: [],
      baseIsBusinessDay: baseCheck.isBusinessDay,
      unsupportedYears: [...unsupportedSet],
    };
  }

  const step = clampedDelta > 0 ? 1 : -1;
  let remaining = Math.abs(clampedDelta);
  let curNum = dayNumber(base);
  let skippedWeekends = 0;
  let skippedWeekdayHolidays = 0;
  const holidays: HolidayHit[] = [];

  if (includeStart && baseCheck.isBusinessDay) {
    remaining -= 1;
    if (remaining === 0) {
      return {
        base,
        delta: clampedDelta,
        target: base,
        calendarDays: 0,
        skippedWeekends: 0,
        skippedWeekdayHolidays: 0,
        holidays: [],
        baseIsBusinessDay: true,
        unsupportedYears: [...unsupportedSet],
      };
    }
  }

  while (remaining > 0) {
    curNum += step;
    const d = fromDayNumber(curNum);
    if (excludeHolidays && !isSupportedHolidayYear(d.y)) {
      unsupportedSet.add(d.y);
    }
    const c = classifyDay(d, options, customSet);
    if (c.isBusinessDay) {
      remaining -= 1;
    } else {
      if (c.isWeekend) skippedWeekends += 1;
      else skippedWeekdayHolidays += 1;

      if (c.holiday) {
        holidays.push({
          date: d,
          ymd: toYMDString(d),
          name: c.holiday.name,
          isWeekend: c.isWeekend,
          isCustom: false,
          kind: c.holiday.kind,
        });
      } else if (c.isCustomHoliday) {
        holidays.push({
          date: d,
          ymd: toYMDString(d),
          name: "추가 휴무일",
          isWeekend: c.isWeekend,
          isCustom: true,
        });
      }
    }
  }

  const target = fromDayNumber(curNum);
  holidays.sort((x, y) => dayNumber(x.date) - dayNumber(y.date));

  return {
    base,
    delta: clampedDelta,
    target,
    calendarDays: diffDays(base, target),
    skippedWeekends,
    skippedWeekdayHolidays,
    holidays,
    baseIsBusinessDay: baseCheck.isBusinessDay,
    unsupportedYears: [...unsupportedSet].sort((x, y) => x - y),
  };
}

export interface CivilDeadlineResult {
  base: YMD;
  days: number;
  /** 민법 제157조(초일 불산입) 기준 단순 달력 만료일 */
  rawEnd: YMD;
  /** 민법 제161조 적용 최종 만료일 (말일이 토·일·공휴일이면 익일 연장) */
  finalEnd: YMD;
  /** 말일 연장으로 늘어난 일수 */
  extendedDays: number;
  /** 연장 사유 (주말·공휴일 목록) */
  extendedReasons: { date: YMD; reason: string }[];
  /** 공휴일 데이터 미지원 연도 */
  unsupportedYears: number[];
}

/**
 * 민법 제157조(초일 불산입) 및 제161조(말일이 토요일·공휴일이면 익일 만료) 기준 기한을 계산한다.
 */
export function civilDeadline(
  base: YMD,
  days: number,
  options: { includeStart?: boolean; customHolidays?: string[] } = {},
): CivilDeadlineResult {
  const safeDays = Math.max(1, Math.min(3650, Math.trunc(days)));
  const offset = options.includeStart ? safeDays - 1 : safeDays;
  const rawEnd = addDays(base, offset);

  const customSet = normalizeCustomSet(options.customHolidays);
  const checkOpts: BusinessDayOptions = {
    excludeHolidays: true,
    excludeSaturday: true,
    customHolidays: options.customHolidays,
  };

  let curNum = dayNumber(rawEnd);
  const extendedReasons: { date: YMD; reason: string }[] = [];
  const unsupportedSet = new Set<number>();

  while (true) {
    const d = fromDayNumber(curNum);
    if (!isSupportedHolidayYear(d.y)) unsupportedSet.add(d.y);
    const c = classifyDay(d, checkOpts, customSet);
    if (c.isBusinessDay) break;
    extendedReasons.push({ date: d, reason: c.reason ?? "휴일" });
    curNum += 1;
  }

  const finalEnd = fromDayNumber(curNum);

  return {
    base,
    days: safeDays,
    rawEnd,
    finalEnd,
    extendedDays: diffDays(rawEnd, finalEnd),
    extendedReasons,
    unsupportedYears: [...unsupportedSet].sort((x, y) => x - y),
  };
}

/** 특정 연·월(1~12)의 영업일 요약을 계산한다 */
export function monthBusinessSummary(year: number, month: number, options: BusinessDayOptions = {}) {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return countBusinessDays({ y: year, m: month, d: 1 }, { y: year, m: month, d: lastDay }, {
    ...options,
    includeStart: true,
  });
}
