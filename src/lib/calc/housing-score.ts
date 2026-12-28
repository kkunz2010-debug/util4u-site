import {
  ACCOUNT_PERIOD_BANDS,
  HOMELESS_PERIOD_BANDS,
  HOUSING_SCORE_MAX,
  MINOR_ACCOUNT_RULE,
  SPOUSE_ACCOUNT_BANDS,
  type SpouseAccountBand,
} from "@/data/rates/housing-score";
import { addMonths, dayNumber, daysInMonth, type YMD } from "@/lib/date";

/** 두 날짜 사이 만 개월 수 (end < start이면 음수 반환) */
export function diffFullMonths(start: YMD, end: YMD): number {
  if (dayNumber(end) < dayNumber(start)) return -1;
  let months = (end.y - start.y) * 12 + (end.m - start.m);
  const endMonthLastDay = daysInMonth(end.y, end.m);
  const adjustedStartDay = Math.min(start.d, endMonthLastDay);
  if (end.d < adjustedStartDay) {
    months -= 1;
  }
  return Math.max(0, months);
}

/** 만 N년 뒤 날짜 (2월 29일 생일 등 말일 보정) */
export function addYears(date: YMD, years: number): YMD {
  const y = date.y + years;
  return { y, m: date.m, d: Math.min(date.d, daysInMonth(y, date.m)) };
}

function minDate(a: YMD, b: YMD): YMD {
  return dayNumber(a) <= dayNumber(b) ? a : b;
}

function maxDate(a: YMD, b: YMD): YMD {
  return dayNumber(a) >= dayNumber(b) ? a : b;
}

/** 개월 수를 "X년 Y개월" 형태로 표기 */
export function formatYearsMonths(months: number): string {
  const safe = Math.max(0, Math.floor(months));
  const y = Math.floor(safe / 12);
  const m = safe % 12;
  if (y === 0) return `${m}개월`;
  if (m === 0) return `${y}년`;
  return `${y}년 ${m}개월`;
}

/** 무주택기간 만 개월 수 → 점수 (null 또는 음수면 0점) */
export function homelessScoreByMonths(months: number | null): {
  points: number;
  bandId: number;
  label: string;
  monthsToNext: number | null;
} {
  if (months === null || months < 0) {
    return {
      points: 0,
      bandId: 0,
      label: HOMELESS_PERIOD_BANDS[0].label,
      monthsToNext: null,
    };
  }
  const years = Math.floor(months / 12);
  const cappedYears = Math.min(15, years);
  const bandId = cappedYears + 1;
  const band = HOMELESS_PERIOD_BANDS[bandId];
  const monthsToNext = cappedYears >= 15 ? null : (cappedYears + 1) * 12 - months;
  return {
    points: band.points,
    bandId,
    label: band.label,
    monthsToNext,
  };
}

/** 부양가족 수 (본인 제외) → 점수 (0명 5점 ~ 6명 이상 35점) */
export function dependentsScore(count: number): {
  points: number;
  counted: number;
} {
  const safe = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  const counted = Math.min(6, safe);
  return {
    points: 5 + counted * 5,
    counted,
  };
}

/** 본인 청약통장 인정 만 개월 수 → 점수 (null 또는 음수면 0점) */
export function accountScoreByMonths(months: number | null): {
  points: number;
  bandId: number;
  label: string;
  monthsToNext: number | null;
} {
  if (months === null || months < 0) {
    return {
      points: 0,
      bandId: 0,
      label: ACCOUNT_PERIOD_BANDS[0].label,
      monthsToNext: null,
    };
  }
  if (months < 6) {
    return {
      points: 1,
      bandId: 1,
      label: ACCOUNT_PERIOD_BANDS[1].label,
      monthsToNext: 6 - months,
    };
  }
  if (months < 12) {
    return {
      points: 2,
      bandId: 2,
      label: ACCOUNT_PERIOD_BANDS[2].label,
      monthsToNext: 12 - months,
    };
  }
  const years = Math.floor(months / 12);
  const cappedYears = Math.min(15, years);
  const bandId = cappedYears + 2;
  const band = ACCOUNT_PERIOD_BANDS[bandId];
  const monthsToNext = cappedYears >= 15 ? null : (cappedYears + 1) * 12 - months;
  return {
    points: band.points,
    bandId,
    label: band.label,
    monthsToNext,
  };
}

/** 배우자 청약통장 가입기간(만 개월 수) → 합산 가점 (0~3점) */
export function spouseAccountBonusByMonths(months: number | null): {
  points: number;
  band: SpouseAccountBand;
  label: string;
  monthsToNext: number | null;
} {
  if (months === null || months < 0) {
    return { points: 0, band: "none", label: "미가입 · 미혼", monthsToNext: null };
  }
  if (months < 12) {
    return { points: 1, band: "under1y", label: "1년 미만 (+1점)", monthsToNext: 12 - months };
  }
  if (months < 24) {
    return { points: 2, band: "1to2y", label: "1년 이상 ~ 2년 미만 (+2점)", monthsToNext: 24 - months };
  }
  return { points: 3, band: "2yPlus", label: "2년 이상 (+3점)", monthsToNext: null };
}

export interface HomelessDateInput {
  noticeDate: YMD;
  birthDate: YMD;
  married: boolean;
  marriageDate?: YMD | null;
  currentlyOwns: boolean;
  hadHousingBefore: boolean;
  disposalDate?: YMD | null;
}

export interface HomelessDateResult {
  points: number;
  bandId: number;
  label: string;
  months: number | null;
  startDate: YMD | null;
  basisReason: string;
  monthsToNext: number | null;
}

/**
 * 날짜 기준 무주택기간 산정 (주택공급에 관한 규칙 별표 1)
 * - 기본 기산일: 만 30세가 되는 날 (단, 만 30세 전 혼인 시 혼인신고일)
 * - 과거 주택 소유 이력 시: 기본 기산일과 최근 주택 처분일 중 늦은 날
 * - 만 30세 미만 미혼 또는 현재 유주택자: 0점
 */
export function calcHomelessFromDates(input: HomelessDateInput): HomelessDateResult {
  if (input.currentlyOwns) {
    return {
      points: 0,
      bandId: 0,
      label: HOMELESS_PERIOD_BANDS[0].label,
      months: null,
      startDate: null,
      basisReason: "현재 주택을 소유하고 있어 무주택기간 점수는 0점입니다.",
      monthsToNext: null,
    };
  }

  const age30Date = addYears(input.birthDate, 30);

  if (!input.married && dayNumber(input.noticeDate) < dayNumber(age30Date)) {
    return {
      points: 0,
      bandId: 0,
      label: HOMELESS_PERIOD_BANDS[0].label,
      months: null,
      startDate: null,
      basisReason: `미혼이며 공고일 기준 만 30세(${age30Date.y}년 ${age30Date.m}월 ${age30Date.d}일) 미만이라 0점입니다.`,
      monthsToNext: null,
    };
  }

  let baseStart = age30Date;
  let basisReason = "만 30세가 되는 날부터 기산";

  if (input.married && input.marriageDate && dayNumber(input.marriageDate) < dayNumber(age30Date)) {
    baseStart = input.marriageDate;
    basisReason = "만 30세 이전 혼인신고일부터 기산";
  }

  let startDate = baseStart;
  if (input.hadHousingBefore && input.disposalDate) {
    if (dayNumber(input.disposalDate) > dayNumber(baseStart)) {
      startDate = input.disposalDate;
      basisReason = "주택 처분일(무주택 전환일)이 더 늦어 처분일부터 기산";
    } else {
      basisReason = `${basisReason} (주택 처분일이 기산일 이전)`;
    }
  }

  const months = diffFullMonths(startDate, input.noticeDate);
  if (months < 0) {
    return {
      points: 0,
      bandId: 0,
      label: HOMELESS_PERIOD_BANDS[0].label,
      months: null,
      startDate,
      basisReason: "기산일이 입주자모집공고일 이후라 무주택기간이 인정되지 않습니다.",
      monthsToNext: null,
    };
  }

  const scored = homelessScoreByMonths(months);
  return {
    ...scored,
    months,
    startDate,
    basisReason,
  };
}

export interface AccountDateResult {
  points: number;
  bandId: number;
  label: string;
  actualMonths: number;
  recognizedMonths: number;
  minorCapped: boolean;
  minorNote: string | null;
  monthsToNext: number | null;
}

/**
 * 날짜 기준 청약통장 인정 가입기간 산정 (미성년자 최대 5년 · 2023.12.31 이전 최대 2년 부칙 반영)
 */
export function calcAccountFromDates(
  joinDate: YMD | null,
  noticeDate: YMD,
  birthDate?: YMD | null,
): AccountDateResult {
  if (!joinDate || dayNumber(joinDate) > dayNumber(noticeDate)) {
    return {
      points: 0,
      bandId: 0,
      label: ACCOUNT_PERIOD_BANDS[0].label,
      actualMonths: 0,
      recognizedMonths: 0,
      minorCapped: false,
      minorNote: null,
      monthsToNext: null,
    };
  }

  const actualMonths = diffFullMonths(joinDate, noticeDate);
  if (!birthDate) {
    const scored = accountScoreByMonths(actualMonths);
    return {
      ...scored,
      actualMonths,
      recognizedMonths: actualMonths,
      minorCapped: false,
      minorNote: null,
    };
  }

  const adultDate = addYears(birthDate, MINOR_ACCOUNT_RULE.adultAge);
  // 성년 이후 가입한 경우 전액 인정
  if (dayNumber(joinDate) >= dayNumber(adultDate)) {
    const scored = accountScoreByMonths(actualMonths);
    return {
      ...scored,
      actualMonths,
      recognizedMonths: actualMonths,
      minorCapped: false,
      minorNote: null,
    };
  }

  // 미성년자 시절 가입: 2023-12-31 이전 최대 2년 + 2024-01-01 이후 합산 최대 5년
  const cutoff = MINOR_ACCOUNT_RULE.cutoffDate;
  const minorEnd = minDate(adultDate, noticeDate);

  const preCutoffMonths =
    dayNumber(joinDate) < dayNumber(cutoff)
      ? diffFullMonths(joinDate, minDate(minorEnd, cutoff))
      : 0;
  const postCutoffMonths =
    dayNumber(minorEnd) > dayNumber(cutoff)
      ? diffFullMonths(maxDate(joinDate, cutoff), minorEnd)
      : 0;

  const rawMinorMonths = diffFullMonths(joinDate, minorEnd);
  const cappedPre = Math.min(MINOR_ACCOUNT_RULE.pre2024MaxMonths, preCutoffMonths);
  const recognizedMinorMonths = Math.min(
    MINOR_ACCOUNT_RULE.totalMaxMonths,
    cappedPre + postCutoffMonths,
  );

  const minorCapped = recognizedMinorMonths < rawMinorMonths;

  let recognizedMonths: number;
  if (!minorCapped) {
    recognizedMonths = actualMonths;
  } else if (dayNumber(noticeDate) <= dayNumber(adultDate)) {
    recognizedMonths = recognizedMinorMonths;
  } else {
    // 성년일로부터 recognizedMinorMonths 이전 시점을 실효 가입일로 환산해 성년 기간 일수 손실 방지
    const effectiveJoin = addMonths(adultDate, -recognizedMinorMonths);
    recognizedMonths = diffFullMonths(effectiveJoin, noticeDate);
  }

  const scored = accountScoreByMonths(recognizedMonths);
  const minorNote = minorCapped
    ? `미성년자 시절 가입분(${formatYearsMonths(rawMinorMonths)}) 중 법정 한도인 ${formatYearsMonths(recognizedMinorMonths)}만 인정되었습니다 (2023.12.31 이전 최대 2년 · 2024.01.01 이후 합산 최대 5년).`
    : null;

  return {
    ...scored,
    actualMonths,
    recognizedMonths,
    minorCapped,
    minorNote,
  };
}

export interface HousingScoreQuickInput {
  /** HOMELESS_PERIOD_BANDS id (0~16) */
  homelessBandId: number;
  /** 본인 제외 부양가족 수 (0~) */
  dependents: number;
  /** ACCOUNT_PERIOD_BANDS id (0~17) */
  accountBandId: number;
  /** 배우자 청약통장 가입기간 구간 */
  spouseAccountBand: SpouseAccountBand;
}

export interface HousingScoreSummary {
  homelessScore: number;
  homelessBandId: number;
  homelessLabel: string;
  dependentsCount: number;
  dependentsScore: number;
  selfAccountScore: number;
  selfAccountBandId: number;
  selfAccountLabel: string;
  rawSpouseBonus: number;
  appliedSpouseBonus: number;
  accountTotalScore: number;
  accountCappedByMax: boolean;
  totalScore: number;
  maxScore: number;
  percentOfMax: number;
}

/** 간편 선택 모드 계산 */
export function housingScoreQuick(input: HousingScoreQuickInput): HousingScoreSummary {
  const hBand =
    HOMELESS_PERIOD_BANDS[
      Math.max(0, Math.min(HOMELESS_PERIOD_BANDS.length - 1, Math.floor(input.homelessBandId)))
    ];
  const dRes = dependentsScore(input.dependents);
  const aBand =
    ACCOUNT_PERIOD_BANDS[
      Math.max(0, Math.min(ACCOUNT_PERIOD_BANDS.length - 1, Math.floor(input.accountBandId)))
    ];
  const sBand =
    SPOUSE_ACCOUNT_BANDS.find((b) => b.value === input.spouseAccountBand) ?? SPOUSE_ACCOUNT_BANDS[0];

  return combineScores({
    homelessScore: hBand.points,
    homelessBandId: hBand.id,
    homelessLabel: hBand.label,
    dependentsCount: Math.max(0, Math.floor(input.dependents)),
    dependentsScore: dRes.points,
    selfAccountScore: aBand.points,
    selfAccountBandId: aBand.id,
    selfAccountLabel: aBand.label,
    rawSpouseBonus: sBand.points,
  });
}

export interface HousingScoreDetailedInput {
  noticeDate: YMD;
  birthDate: YMD;
  married: boolean;
  marriageDate?: YMD | null;
  currentlyOwns: boolean;
  hadHousingBefore: boolean;
  disposalDate?: YMD | null;
  /** 미혼 직계비속 수 (만 30세 이상 미혼 자녀는 1년 이상 동일 세대 등재분만) */
  childrenCount: number;
  /** 3년 이상 동일 세대 등재 무주택 직계존속 수 */
  parentsCount: number;
  /** 본인 청약통장 가입일 (미가입이면 null) */
  selfJoinDate: YMD | null;
  /** 배우자 청약통장 가입일 (미혼 또는 미가입이면 null) */
  spouseJoinDate: YMD | null;
  /** 배우자 생년월일 (선택, 미성년 가입 여부 정밀 계산 시) */
  spouseBirthDate?: YMD | null;
}

export interface HousingScoreDetailedResult extends HousingScoreSummary {
  homelessDetail: HomelessDateResult;
  selfAccountDetail: AccountDateResult;
  spouseAccountMonths: number | null;
  spouseMonthsToNext: number | null;
  spouseDependentIncluded: boolean;
}

/** 날짜 정밀 계산 모드 */
export function housingScoreDetailed(input: HousingScoreDetailedInput): HousingScoreDetailedResult {
  const homelessDetail = calcHomelessFromDates({
    noticeDate: input.noticeDate,
    birthDate: input.birthDate,
    married: input.married,
    marriageDate: input.marriageDate,
    currentlyOwns: input.currentlyOwns,
    hadHousingBefore: input.hadHousingBefore,
    disposalDate: input.disposalDate,
  });

  const spouseDependent = input.married ? 1 : 0;
  const totalDependents =
    spouseDependent +
    Math.max(0, Math.floor(input.childrenCount)) +
    Math.max(0, Math.floor(input.parentsCount));
  const dRes = dependentsScore(totalDependents);

  const selfAccountDetail = calcAccountFromDates(
    input.selfJoinDate,
    input.noticeDate,
    input.birthDate,
  );

  let spouseAccountMonths: number | null = null;
  let spouseBonusRes = spouseAccountBonusByMonths(null);
  if (input.married && input.spouseJoinDate && dayNumber(input.spouseJoinDate) <= dayNumber(input.noticeDate)) {
    const spAcc = calcAccountFromDates(
      input.spouseJoinDate,
      input.noticeDate,
      input.spouseBirthDate ?? null,
    );
    spouseAccountMonths = spAcc.recognizedMonths;
    spouseBonusRes = spouseAccountBonusByMonths(spouseAccountMonths);
  }

  const combined = combineScores({
    homelessScore: homelessDetail.points,
    homelessBandId: homelessDetail.bandId,
    homelessLabel: homelessDetail.label,
    dependentsCount: totalDependents,
    dependentsScore: dRes.points,
    selfAccountScore: selfAccountDetail.points,
    selfAccountBandId: selfAccountDetail.bandId,
    selfAccountLabel: selfAccountDetail.label,
    rawSpouseBonus: spouseBonusRes.points,
  });

  return {
    ...combined,
    homelessDetail,
    selfAccountDetail,
    spouseAccountMonths,
    spouseMonthsToNext: spouseBonusRes.monthsToNext,
    spouseDependentIncluded: input.married,
  };
}

function combineScores(p: {
  homelessScore: number;
  homelessBandId: number;
  homelessLabel: string;
  dependentsCount: number;
  dependentsScore: number;
  selfAccountScore: number;
  selfAccountBandId: number;
  selfAccountLabel: string;
  rawSpouseBonus: number;
}): HousingScoreSummary {
  const accountTotalScore = Math.min(
    HOUSING_SCORE_MAX.account,
    p.selfAccountScore + p.rawSpouseBonus,
  );
  const appliedSpouseBonus = accountTotalScore - p.selfAccountScore;
  const accountCappedByMax = p.selfAccountScore + p.rawSpouseBonus > HOUSING_SCORE_MAX.account;
  const totalScore = p.homelessScore + p.dependentsScore + accountTotalScore;
  const percentOfMax = (totalScore / HOUSING_SCORE_MAX.total) * 100;

  return {
    homelessScore: p.homelessScore,
    homelessBandId: p.homelessBandId,
    homelessLabel: p.homelessLabel,
    dependentsCount: p.dependentsCount,
    dependentsScore: p.dependentsScore,
    selfAccountScore: p.selfAccountScore,
    selfAccountBandId: p.selfAccountBandId,
    selfAccountLabel: p.selfAccountLabel,
    rawSpouseBonus: p.rawSpouseBonus,
    appliedSpouseBonus,
    accountTotalScore,
    accountCappedByMax,
    totalScore,
    maxScore: HOUSING_SCORE_MAX.total,
    percentOfMax,
  };
}

export const DEFAULT_QUICK_INPUT: HousingScoreQuickInput = {
  homelessBandId: 8, // 7년 이상 ~ 8년 미만 (16점)
  dependents: 2, // 2명 (배우자+자녀 1명 = 15점)
  accountBandId: 10, // 8년 이상 ~ 9년 미만 (10점)
  spouseAccountBand: "2yPlus", // 2년 이상 (+3점)
};
