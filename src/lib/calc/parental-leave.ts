import {
  BASE_MAX_MONTHS,
  EXTENDED_MAX_MONTHS,
  EXTENSION_MIN_EACH_MONTHS,
  GENERAL_TIERS,
  PARENTAL_LEAVE_FLOOR,
  PARENTS_66_CAPS,
  PARENTS_66_MAX_MONTHS,
  PRORATE_DAYS_PER_MONTH,
  SINGLE_PARENT_FIRST3,
  type MonthlyBenefitRule,
  type ParentalLeaveMode,
} from "@/data/rates/parental-leave";
import { floor1 } from "@/lib/format";

export interface ParentalLeaveInput {
  /** 급여 유형: 일반 / 6+6 부모육아휴직 / 한부모 특례 */
  mode: ParentalLeaveMode;
  /** 본인 월 통상임금 (세전, 원) */
  monthlyOrdinary: number;
  /** 본인 육아휴직 개월 수 (1~18) */
  months: number;
  /** 1개월 미만 추가 잔여일수 (0~29, 선택. 30일 기준 일할 계산) */
  extraDays?: number;
  /** 배우자 육아휴직 개월 수 (6+6 모드에서 공통 기간 산정용, 1~18) */
  spouseMonths?: number;
  /** 배우자 월 통상임금 (6+6 모드에서 배우자·부부 합산 계산용, 선택) */
  spouseMonthlyOrdinary?: number;
}

export type BenefitCapState = "normal" | "upper" | "lower";

export interface MonthlyScheduleItem {
  /** 회차 (1개월차, 2개월차...) */
  month: number;
  /** 적용 구간 이름 */
  ruleLabel: string;
  /** 적용 지급률 (1.0 또는 0.8) */
  rate: number;
  /** 적용 월 상한액 (원) */
  cap: number;
  /** 적용 월 하한액 (원) */
  floor: number;
  /** 상·하한 적용 전 월 기준액 (원) */
  rawMonthly: number;
  /** 1개월 기준 산정액 (원) */
  fullMonthAmount: number;
  /** 실제 지급 예정액 (잔여일수 일할 반영, 원) */
  amount: number;
  /** 상·하한 적용 여부 */
  capState: BenefitCapState;
  /** 누적 수령액 (원) */
  cumulative: number;
  /** 1개월 미만 일할 구간 여부 */
  isPartial: boolean;
  /** 일할 구간인 경우 적용 일수 */
  partialDays: number;
}

export interface PersonLeaveResult {
  monthlyOrdinary: number;
  months: number;
  extraDays: number;
  /** 총 휴직 개월 환산 (months + extraDays / 30) */
  totalEquivalentMonths: number;
  /** 6+6 특례가 실제로 적용된 개월 수 (일반·한부모는 0) */
  appliedParents66Months: number;
  /** 총 예상 수령액 (비과세, 원) */
  totalBenefit: number;
  /** 월평균 예상 수령액 (원) */
  averageMonthly: number;
  /** 1개월차 예상 수령액 (원) */
  firstMonthAmount: number;
  /** 일반 육아휴직 기준으로 계산했을 때의 총 수령액 (비교용, 원) */
  generalBaselineTotal: number;
  /** 일반 육아휴직 대비 추가 수령액 (원) */
  extraOverGeneral: number;
  /** 월별 상세 지급 내역 */
  schedule: MonthlyScheduleItem[];
}

export interface ParentalLeaveResult extends PersonLeaveResult {
  mode: ParentalLeaveMode;
  /** 1년 6개월(18개월) 연장 가능 여부 안내용 */
  canExtendTo18: boolean;
  /** 6+6 모드에서 배우자 통상임금 입력 시 배우자 계산 결과 */
  spouse: PersonLeaveResult | null;
  /** 부부 합산 총 수령액 (배우자 미입력 시 본인 총액과 동일) */
  coupleTotalBenefit: number;
  /** 부부 합산 일반 육아휴직 대비 추가 수령액 */
  coupleExtraOverGeneral: number;
}

/** 특정 개월차(1-based)에 적용되는 육아휴직 급여 규칙 반환 */
export function ruleForMonth(
  mode: ParentalLeaveMode,
  monthIndex: number,
  appliedParents66Months: number,
): MonthlyBenefitRule {
  if (mode === "parents66" && monthIndex <= appliedParents66Months && monthIndex <= PARENTS_66_MAX_MONTHS) {
    return {
      rate: 1.0,
      cap: PARENTS_66_CAPS[monthIndex - 1],
      floor: PARENTAL_LEAVE_FLOOR,
      label: `6+6 ${monthIndex}개월차`,
    };
  }

  if (mode === "singleParent" && monthIndex <= 3) {
    return SINGLE_PARENT_FIRST3;
  }

  if (monthIndex <= 3) return GENERAL_TIERS.months1to3;
  if (monthIndex <= 6) return GENERAL_TIERS.months4to6;
  return GENERAL_TIERS.months7plus;
}

/** 단일 월 급여 산정 (상한·하한 적용) */
export function calcSingleMonth(
  monthlyOrdinary: number,
  rule: MonthlyBenefitRule,
): { rawMonthly: number; fullMonthAmount: number; capState: BenefitCapState } {
  if (monthlyOrdinary <= 0) {
    return { rawMonthly: 0, fullMonthAmount: 0, capState: "normal" };
  }

  const rawMonthly = floor1(monthlyOrdinary * rule.rate);
  if (rawMonthly > rule.cap) {
    return { rawMonthly, fullMonthAmount: rule.cap, capState: "upper" };
  }
  if (rawMonthly < rule.floor) {
    return { rawMonthly, fullMonthAmount: rule.floor, capState: "lower" };
  }
  return { rawMonthly, fullMonthAmount: rawMonthly, capState: "normal" };
}

/** 1인 육아휴직 급여 스케줄 및 합계 산출 */
function calcPersonSchedule(
  mode: ParentalLeaveMode,
  monthlyOrdinary: number,
  months: number,
  extraDays: number,
  appliedParents66Months: number,
): Omit<PersonLeaveResult, "generalBaselineTotal" | "extraOverGeneral"> {
  const safeWage = Math.max(0, monthlyOrdinary);
  const safeMonths = Math.max(0, Math.min(EXTENDED_MAX_MONTHS, Math.floor(months)));
  // 총 기간이 18개월에 도달하면 잔여일수는 0으로 제한
  const safeExtraDays =
    safeMonths >= EXTENDED_MAX_MONTHS ? 0 : Math.max(0, Math.min(PRORATE_DAYS_PER_MONTH - 1, Math.floor(extraDays)));

  const schedule: MonthlyScheduleItem[] = [];
  let cumulative = 0;

  if (safeWage > 0) {
    for (let m = 1; m <= safeMonths; m += 1) {
      const rule = ruleForMonth(mode, m, appliedParents66Months);
      const { rawMonthly, fullMonthAmount, capState } = calcSingleMonth(safeWage, rule);
      cumulative += fullMonthAmount;
      schedule.push({
        month: m,
        ruleLabel: rule.label,
        rate: rule.rate,
        cap: rule.cap,
        floor: rule.floor,
        rawMonthly,
        fullMonthAmount,
        amount: fullMonthAmount,
        capState,
        cumulative,
        isPartial: false,
        partialDays: PRORATE_DAYS_PER_MONTH,
      });
    }

    if (safeExtraDays > 0) {
      const nextMonth = safeMonths + 1;
      const rule = ruleForMonth(mode, nextMonth, appliedParents66Months);
      const { rawMonthly, fullMonthAmount, capState } = calcSingleMonth(safeWage, rule);
      const prorated = floor1((fullMonthAmount * safeExtraDays) / PRORATE_DAYS_PER_MONTH);
      cumulative += prorated;
      schedule.push({
        month: nextMonth,
        ruleLabel: `${rule.label} (${safeExtraDays}일 일할)`,
        rate: rule.rate,
        cap: rule.cap,
        floor: rule.floor,
        rawMonthly,
        fullMonthAmount,
        amount: prorated,
        capState,
        cumulative,
        isPartial: true,
        partialDays: safeExtraDays,
      });
    }
  }

  const totalEquivalentMonths = safeMonths + safeExtraDays / PRORATE_DAYS_PER_MONTH;
  const averageMonthly = totalEquivalentMonths > 0 ? Math.round(cumulative / totalEquivalentMonths) : 0;
  const firstMonthAmount = schedule[0]?.fullMonthAmount ?? 0;

  return {
    monthlyOrdinary: safeWage,
    months: safeMonths,
    extraDays: safeExtraDays,
    totalEquivalentMonths,
    appliedParents66Months: mode === "parents66" ? appliedParents66Months : 0,
    totalBenefit: cumulative,
    averageMonthly,
    firstMonthAmount,
    schedule,
  };
}

function buildPersonResult(
  mode: ParentalLeaveMode,
  monthlyOrdinary: number,
  months: number,
  extraDays: number,
  appliedParents66Months: number,
): PersonLeaveResult {
  const actual = calcPersonSchedule(mode, monthlyOrdinary, months, extraDays, appliedParents66Months);
  const baseline =
    mode === "general"
      ? actual
      : calcPersonSchedule("general", monthlyOrdinary, months, extraDays, 0);

  return {
    ...actual,
    generalBaselineTotal: baseline.totalBenefit,
    extraOverGeneral: Math.max(0, actual.totalBenefit - baseline.totalBenefit),
  };
}

/**
 * 육아휴직 급여 계산 (고용보험법 제70조, 시행령 제95조·제95조의2·제95조의3)
 * - 일반 / 6+6 부모육아휴직 / 한부모 특례 3가지 유형 지원
 * - 6+6 특례는 부모 공통 사용기간(min(본인 개월, 배우자 개월, 6))에만 단계별 상한(250~450만 원) 적용
 * - 사후지급금 폐지(2025-01-01 시행) 반영: 매월 100% 전액 지급, 전액 비과세
 */
export function parentalLeaveBenefit(i: ParentalLeaveInput): ParentalLeaveResult {
  const months = Math.max(0, Math.min(EXTENDED_MAX_MONTHS, Math.floor(i.months)));
  const extraDays = Math.max(0, Math.min(PRORATE_DAYS_PER_MONTH - 1, Math.floor(i.extraDays ?? 0)));
  const spouseMonths =
    i.mode === "parents66" ? Math.max(0, Math.min(EXTENDED_MAX_MONTHS, Math.floor(i.spouseMonths ?? 0))) : 0;

  // 6+6 부모육아휴직 공통 적용 개월 수 (부모 각각 사용한 개월 중 적은 값, 최대 6개월)
  const appliedParents66Months =
    i.mode === "parents66" ? Math.min(months, spouseMonths, PARENTS_66_MAX_MONTHS) : 0;

  const canExtendTo18 =
    i.mode === "singleParent" ||
    (i.mode === "parents66" && months >= EXTENSION_MIN_EACH_MONTHS && spouseMonths >= EXTENSION_MIN_EACH_MONTHS);

  const self = buildPersonResult(i.mode, i.monthlyOrdinary, months, extraDays, appliedParents66Months);

  const spouseWage = Math.max(0, i.spouseMonthlyOrdinary ?? 0);
  const spouse =
    i.mode === "parents66" && spouseWage > 0 && spouseMonths > 0
      ? buildPersonResult("parents66", spouseWage, spouseMonths, 0, appliedParents66Months)
      : null;

  const coupleTotalBenefit = self.totalBenefit + (spouse?.totalBenefit ?? 0);
  const coupleExtraOverGeneral = self.extraOverGeneral + (spouse?.extraOverGeneral ?? 0);

  return {
    ...self,
    mode: i.mode,
    canExtendTo18,
    spouse,
    coupleTotalBenefit,
    coupleExtraOverGeneral,
  };
}

/** 12개월 초과 선택 시 연장 요건 안내가 필요한지 확인 */
export function needsExtensionEligibility(months: number, extraDays = 0): boolean {
  return months > BASE_MAX_MONTHS || (months === BASE_MAX_MONTHS && extraDays > 0);
}
