import { MONTHLY_HOURS_40 } from "@/data/rates/minimum-wage";
import {
  BENEFIT_DAYS_TABLE,
  BENEFIT_RATE,
  FIRST_CERT_DAYS,
  LOWER_MIN_WAGE_RATE,
  MAX_LOWER_DAILY_HOURS,
  STANDARD_CERT_CYCLE_DAYS,
  UNEMPLOYMENT_RULES,
  type AgeGroup,
  type TenureBand,
  type UnemploymentYear,
} from "@/data/rates/unemployment";
import { floor1 } from "@/lib/format";

export interface UnemploymentInput {
  /** 이직 연도 기준 (2026 또는 2027) */
  year: UnemploymentYear;
  /** 이직일 현재 만 나이·장애인 구분 */
  ageGroup: AgeGroup;
  /** 고용보험 피보험기간(가입기간) 구간 */
  tenure: TenureBand;
  /** 퇴직 전 3개월 월평균 급여 (세전, 원) */
  monthlyWage: number;
  /** 퇴직 전 3개월 총 일수 (기본 90일, 통상 89~92일) */
  periodDays?: number;
  /** 퇴직 전 1년간 정기상여금 총액 (원, 3/12 반영) */
  annualBonus?: number;
  /** 퇴직 전 1년간 지급받은 연차수당 총액 (원, 3/12 반영) */
  annualLeavePay?: number;
  /** 월 통상임금 (원, 선택. 0보다 크면 1일 평균임금과 비교해 큰 값 적용) */
  monthlyOrdinary?: number;
  /** 1일 소정근로시간 (기본 8시간, 1~8시간 비례 적용) */
  dailyHours?: number;
}

export type BenefitCapStatus = "normal" | "upper" | "lower" | "lower_override_upper";

export interface PaymentRound {
  round: number;
  days: number;
  amount: number;
  cumulativeDays: number;
  cumulativeAmount: number;
}

export interface UnemploymentResult {
  year: UnemploymentYear;
  minWage: number;
  /** 하한액 산정에 실제 반영된 1일 소정근로시간 (최대 8시간) */
  appliedDailyHours: number;
  /** 퇴직 전 3개월 반영 임금 총액 (상여·연차수당 3/12 포함) */
  wages3mIncluded: number;
  /** 퇴직 전 3개월 산정 일수 */
  periodDays: number;
  /** 1일 평균임금 (원 미만 버림) */
  averageDailyWage: number;
  /** 1일 통상임금 (월 통상임금 입력 시 산출, 미입력 시 0) */
  ordinaryDailyWage: number;
  /** 통상임금이 평균임금보다 높아 통상임금을 기초일액으로 적용했는지 여부 */
  usedOrdinary: boolean;
  /** 상·하한 적용 전 급여기초임금일액 */
  baseDailyWage: number;
  /** 상·하한 적용 전 1일 구직급여 (기초일액 × 60%) */
  rawDailyBenefit: number;
  /** 1일 구직급여 상한액 (고용보험법 시행령 제68조) */
  upperDaily: number;
  /** 1일 구직급여 하한액 (최저임금 × 80% × 1일 소정근로시간) */
  lowerDaily: number;
  /** 최종 적용 1일 구직급여액 */
  dailyBenefit: number;
  /** 상한·하한 적용 상태 */
  capStatus: BenefitCapStatus;
  /** 소정급여일수 (120~270일) */
  benefitDays: number;
  /** 총 예상 수령액 (비과세, dailyBenefit × benefitDays) */
  totalBenefit: number;
  /** 1차 실업인정 예상 지급액 (8일분) */
  firstPayment: number;
  /** 2차 이후 28일(4주) 단위 예상 지급액 */
  cycle28Payment: number;
  /** 30일 기준 월 환산액 */
  monthly30: number;
  /** 회차별 예상 지급 일정 (1차 8일분, 이후 28일 단위, 마지막 회차 잔여일수) */
  schedule: PaymentRound[];
  /** 2027년 상한액 시행령 개정 공포 대기 여부 */
  upperPendingRevision: boolean;
}

/** 고용보험법 별표 1 소정급여일수 조회 */
export function benefitDaysFor(ageGroup: AgeGroup, tenure: TenureBand): number {
  return BENEFIT_DAYS_TABLE[ageGroup][tenure];
}

/** 주 5일 근로 기준 1일 소정근로시간에 대응하는 월 소정근로시간 */
function monthlyHoursForDaily(dailyHours: number): number {
  if (dailyHours <= 0) return 0;
  if (dailyHours === 8) return MONTHLY_HOURS_40;
  const weekly = dailyHours * 5;
  const holiday = weekly >= 15 ? (Math.min(weekly, 40) / 40) * 8 : 0;
  return ((weekly + holiday) * 365) / 7 / 12;
}

/** 회차별 실업급여 지급 일정 생성 (1차 8일분, 2차 이후 28일 단위, 마지막 회차 잔여일수) */
export function buildPaymentSchedule(dailyBenefit: number, benefitDays: number): PaymentRound[] {
  if (dailyBenefit <= 0 || benefitDays <= 0) return [];
  const rounds: PaymentRound[] = [];
  let remaining = benefitDays;
  let round = 1;
  let cumulativeDays = 0;
  let cumulativeAmount = 0;

  while (remaining > 0) {
    const unit = round === 1 ? FIRST_CERT_DAYS : STANDARD_CERT_CYCLE_DAYS;
    const days = Math.min(remaining, unit);
    const amount = dailyBenefit * days;
    cumulativeDays += days;
    cumulativeAmount += amount;
    rounds.push({ round, days, amount, cumulativeDays, cumulativeAmount });
    remaining -= days;
    round += 1;
  }

  return rounds;
}

/**
 * 구직급여(실업급여) 계산 (고용보험법 제45조·제46조·제50조, 시행령 제68조)
 * 1) 1일 평균임금 = (3개월 급여 + 연간 상여금×3/12 + 연간 연차수당×3/12) ÷ 3개월 일수
 * 2) 월 통상임금이 입력된 경우 1일 통상임금과 비교해 큰 값을 기초일액으로 적용 (법 제45조 제2항)
 * 3) 상한액 적용: 기초일액 상한 113,500원 → 1일 구직급여 상한 68,100원 (시행령 제68조 제1항)
 * 4) 하한액 적용: 최저임금 × 80% × min(1일 소정근로시간, 8시간) (법 제46조 제2항)
 *    - 상한 적용 후 금액이 하한액보다 낮으면 하한액이 우선 적용됨 (2027년 8시간 근로자 역전 구간 포함)
 * 5) 총 예상 수령액 = 최종 1일 구직급여 × 소정급여일수 (비과세)
 */
export function unemploymentBenefit(i: UnemploymentInput): UnemploymentResult {
  const rule = UNEMPLOYMENT_RULES[i.year];
  const periodDays = Math.max(1, Math.round(i.periodDays ?? 90));
  const dailyHours = Math.max(0, i.dailyHours ?? 8);
  const appliedDailyHours = Math.min(MAX_LOWER_DAILY_HOURS, dailyHours);

  const monthlyWage = Math.max(0, i.monthlyWage);
  const annualBonus = Math.max(0, i.annualBonus ?? 0);
  const annualLeavePay = Math.max(0, i.annualLeavePay ?? 0);
  const monthlyOrdinary = Math.max(0, i.monthlyOrdinary ?? 0);

  const wages3mIncluded = monthlyWage * 3 + (annualBonus * 3) / 12 + (annualLeavePay * 3) / 12;
  const averageDailyExact = wages3mIncluded / periodDays;

  const monthlyHours = monthlyHoursForDaily(dailyHours);
  const ordinaryDailyExact = monthlyOrdinary > 0 && monthlyHours > 0 ? (monthlyOrdinary / monthlyHours) * dailyHours : 0;

  const usedOrdinary = ordinaryDailyExact > averageDailyExact;
  const baseDailyExact = Math.max(averageDailyExact, ordinaryDailyExact);
  const rawDailyBenefit = floor1(baseDailyExact * BENEFIT_RATE);

  const upperDaily = rule.upperDaily;
  const lowerDaily = floor1(rule.minWage * LOWER_MIN_WAGE_RATE * appliedDailyHours);

  const hasWage = baseDailyExact > 0 && appliedDailyHours > 0;
  let dailyBenefit = 0;
  let capStatus: BenefitCapStatus = "normal";

  if (hasWage) {
    if (lowerDaily > upperDaily && rawDailyBenefit >= upperDaily) {
      // 2027년 8시간 근로자 등: 하한액이 현행 시행령 상한액보다 높아 법 제46조 제2항에 따라 하한액 우선 적용
      dailyBenefit = lowerDaily;
      capStatus = "lower_override_upper";
    } else if (rawDailyBenefit > upperDaily) {
      dailyBenefit = upperDaily;
      capStatus = "upper";
    } else if (rawDailyBenefit < lowerDaily) {
      dailyBenefit = lowerDaily;
      capStatus = "lower";
    } else {
      dailyBenefit = rawDailyBenefit;
      capStatus = "normal";
    }
  }

  const benefitDays = benefitDaysFor(i.ageGroup, i.tenure);
  const totalBenefit = dailyBenefit * benefitDays;
  const firstPayment = dailyBenefit * FIRST_CERT_DAYS;
  const cycle28Payment = dailyBenefit * STANDARD_CERT_CYCLE_DAYS;
  const monthly30 = dailyBenefit * 30;
  const schedule = buildPaymentSchedule(dailyBenefit, benefitDays);

  return {
    year: i.year,
    minWage: rule.minWage,
    appliedDailyHours,
    wages3mIncluded: floor1(wages3mIncluded),
    periodDays,
    averageDailyWage: floor1(averageDailyExact),
    ordinaryDailyWage: floor1(ordinaryDailyExact),
    usedOrdinary,
    baseDailyWage: floor1(baseDailyExact),
    rawDailyBenefit,
    upperDaily,
    lowerDaily,
    dailyBenefit,
    capStatus,
    benefitDays,
    totalBenefit,
    firstPayment,
    cycle28Payment,
    monthly30,
    schedule,
    upperPendingRevision: rule.upperPendingRevision,
  };
}
