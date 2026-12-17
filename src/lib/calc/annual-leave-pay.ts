import { MONTHLY_HOURS_40, minimumWageFor } from "@/data/rates/minimum-wage";
import type { YMD } from "@/lib/date";
import { floor1 } from "@/lib/format";
import { annualLeave, type LeaveResult } from "./work";

export type WageInputMode = "monthly" | "hourly";

export interface AnnualLeavePayInput {
  mode: WageInputMode;
  /** 월 통상임금 (기본급 + 정기·일률 고정수당, 원). mode === "monthly" 일 때 사용 */
  monthlyOrdinary: number;
  /** 연간 정기상여금 합계 (원, 선택). 12로 나누어 월 통상임금에 합산 */
  annualRegularBonus?: number;
  /** 시간급 통상임금 (원). mode === "hourly" 일 때 사용 */
  hourlyOrdinary?: number;
  /** 월 소정근로시간 (주 40시간 기준 209시간) */
  monthlyHours?: number;
  /** 1일 소정근로시간 (일반적으로 8시간) */
  dailyHours: number;
  /** 미사용 연차 일수 (반차 0.5일 등 소수 허용) */
  unusedDays: number;
  /** 최저임금 비교 기준 연도 (기본 2026) */
  year?: number;
}

export interface AnnualLeavePayResult {
  /** 연간 정기상여금 월 환산액 (원 미만 버림) */
  monthlyBonus: number;
  /** 월 통상임금 총액 (기본 월 통상임금 + 상여금 월 환산액) */
  effectiveMonthly: number;
  /** 시간급 통상임금 (원 미만 버림) */
  hourlyWage: number;
  /** 1일 통상임금 (원 미만 버림) */
  dailyWage: number;
  /** 미사용 연차 일수 */
  unusedDays: number;
  /** 세전 예상 연차수당 (원 미만 버림) */
  totalPay: number;
  /** 비교 기준 최저임금 시급 */
  minWage: number;
  /** 산출 통상시급이 최저임금 미만인지 여부 */
  isBelowMinWage: boolean;
  /** 최저시급 기준 1일 통상임금 */
  minDailyWage: number;
  /** 최저시급 기준 세전 연차수당 */
  minTotalPay: number;
}

/**
 * 미사용 연차유급휴가 수당 계산 (근로기준법 제60조, 시행령 제6조)
 * - 1일 통상임금 = 시간급 통상임금 × 1일 소정근로시간
 * - 월급제 시간급 통상임금 = (월 통상임금 + 연간 정기상여금 ÷ 12) ÷ 월 소정근로시간(주 40시간 기준 209시간)
 * - 연차수당 = 1일 통상임금 × 미사용 연차 일수
 */
export function annualLeavePay(i: AnnualLeavePayInput): AnnualLeavePayResult {
  const monthlyHours = Math.max(0, i.monthlyHours ?? MONTHLY_HOURS_40);
  const dailyHours = Math.max(0, i.dailyHours);
  const unusedDays = Math.max(0, i.unusedDays);

  const monthlyBonusExact = i.mode === "monthly" ? Math.max(0, i.annualRegularBonus ?? 0) / 12 : 0;
  const effectiveMonthlyExact = i.mode === "monthly" ? Math.max(0, i.monthlyOrdinary) + monthlyBonusExact : 0;
  const hourlyExact =
    i.mode === "hourly"
      ? Math.max(0, i.hourlyOrdinary ?? 0)
      : monthlyHours > 0
        ? effectiveMonthlyExact / monthlyHours
        : 0;
  const dailyExact = hourlyExact * dailyHours;
  const totalPay = floor1(dailyExact * unusedDays);

  const minWage = minimumWageFor(i.year ?? 2026);
  const isBelowMinWage = hourlyExact > 0 && hourlyExact < minWage;
  const minDailyExact = minWage * dailyHours;
  const minTotalPay = floor1(minDailyExact * unusedDays);

  return {
    monthlyBonus: floor1(monthlyBonusExact),
    effectiveMonthly: floor1(effectiveMonthlyExact),
    hourlyWage: floor1(hourlyExact),
    dailyWage: floor1(dailyExact),
    unusedDays,
    totalPay,
    minWage,
    isBelowMinWage,
    minDailyWage: floor1(minDailyExact),
    minTotalPay,
  };
}

export interface LeaveUnusedResult {
  leave: LeaveResult;
  accruedDays: number;
  usedDays: number;
  unusedDays: number;
}

/** 입사일과 기준일로 발생 연차를 산출한 뒤 사용 일수를 빼 미사용 연차 일수를 구한다 */
export function annualLeaveUnusedByDate(start: YMD, base: YMD, usedDays: number): LeaveUnusedResult {
  const leave = annualLeave(start, base);
  const used = Math.max(0, usedDays);
  const unusedDays = Math.max(0, Math.round((leave.days - used) * 100) / 100);
  return { leave, accruedDays: leave.days, usedDays: used, unusedDays };
}
