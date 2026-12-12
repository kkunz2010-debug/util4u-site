import { ACCIDENT_AVERAGE_RATE, EMPLOYMENT, EMPLOYMENT_STABILITY, periodAt } from "@/data/rates/social-insurance";
import { MONTHLY_HOURS_40 } from "@/data/rates/minimum-wage";
import { addMonths, diffDays, type YMD } from "@/lib/date";
import { floor1, floor10 } from "@/lib/format";
import { employeeInsurance } from "./salary";

/* ───────── 4대보험 (근로자 + 사업주) ───────── */

export type CompanySize = (typeof EMPLOYMENT_STABILITY)[number]["key"];

export interface InsuranceBreakdown {
  employee: { pension: number; health: number; ltc: number; employment: number; total: number };
  employer: { pension: number; health: number; ltc: number; employment: number; stability: number; accident: number; total: number };
  total: number;
}

export function insuranceBoth(base: number, date: string, size: CompanySize = "under150", accidentRate = ACCIDENT_AVERAGE_RATE): InsuranceBreakdown {
  const emp = employeeInsurance(base, date);
  const b = Math.max(0, Math.floor(base));
  const e = periodAt(EMPLOYMENT, date);
  const stabilityRate = EMPLOYMENT_STABILITY.find((s) => s.key === size)?.rate ?? 0.0025;
  const employer = {
    pension: emp.pension,
    health: emp.health,
    ltc: emp.ltc,
    employment: floor10(b * e.unemploymentEach),
    stability: floor10(b * stabilityRate),
    accident: floor10(b * accidentRate),
    total: 0,
  };
  employer.total = employer.pension + employer.health + employer.ltc + employer.employment + employer.stability + employer.accident;
  const employee = { pension: emp.pension, health: emp.health, ltc: emp.ltc, employment: emp.employment, total: emp.total };
  return { employee, employer, total: employee.total + employer.total };
}

/* ───────── 시급·주휴수당 ───────── */

/** 한 달 평균 주 수 (365 ÷ 7 ÷ 12) */
export const WEEKS_PER_MONTH = 365 / 7 / 12;

export interface HourlyResult {
  weeklyHours: number;
  /** 주휴시간 (주 15시간 이상일 때만) */
  holidayHours: number;
  weeklyPay: number;
  holidayPay: number;
  weeklyTotal: number;
  /** 월 환산 (주휴 포함) */
  monthly: number;
  /** 월 환산 기준 시간 */
  monthlyHours: number;
}

/**
 * 주휴수당: 1주 소정근로시간 15시간 이상이면 (주 소정근로시간 ÷ 40) × 8시간분 (최대 8시간)
 */
export function hourlyPay(wage: number, weeklyHours: number): HourlyResult {
  const h = Math.max(0, weeklyHours);
  const holidayHours = h >= 15 ? Math.min(h, 40) / 40 * 8 : 0;
  const weeklyPay = floor1(wage * h);
  const holidayPay = floor1(wage * holidayHours);
  const monthlyHours = (h + holidayHours) * WEEKS_PER_MONTH;
  return {
    weeklyHours: h,
    holidayHours,
    weeklyPay,
    holidayPay,
    weeklyTotal: weeklyPay + holidayPay,
    monthly: floor1(wage * Math.round(monthlyHours)),
    monthlyHours: Math.round(monthlyHours),
  };
}

/* ───────── 퇴직금 ───────── */

export interface SeveranceInput {
  start: YMD;
  /** 퇴직일 = 마지막 근무일의 다음 날 */
  end: YMD;
  /** 퇴직 전 3개월 임금 총액 (세전) */
  wages3m: number;
  /** 최근 1년 상여금 총액 */
  annualBonus: number;
  /** 최근 1년 연차수당 총액 */
  annualLeavePay: number;
  /** 월 통상임금 (주 40시간, 월 209시간 기준). 0이면 비교하지 않음 */
  monthlyOrdinary?: number;
}

export interface SeveranceResult {
  eligible: boolean;
  serviceDays: number;
  periodDays: number;
  averageDailyWage: number;
  /** 1일 통상임금 = 월 통상임금 ÷ 209 × 8 */
  ordinaryDailyWage: number;
  /** 실제 적용한 1일 임금 (평균임금과 통상임금 중 큰 값, 근로기준법 제2조 제2항) */
  appliedDailyWage: number;
  severance: number;
}

export function severancePay(i: SeveranceInput): SeveranceResult {
  const serviceDays = diffDays(i.start, i.end);
  const periodDays = diffDays(addMonths(i.end, -3), i.end);
  const included = i.wages3m + (i.annualBonus * 3) / 12 + (i.annualLeavePay * 3) / 12;
  const averageDailyWage = periodDays > 0 ? included / periodDays : 0;
  const ordinaryDailyWage = ((i.monthlyOrdinary ?? 0) / MONTHLY_HOURS_40) * 8;
  const appliedDailyWage = Math.max(averageDailyWage, ordinaryDailyWage);
  const eligible = serviceDays >= 365;
  const severance = eligible ? floor1((appliedDailyWage * 30 * serviceDays) / 365) : 0;
  return { eligible, serviceDays, periodDays, averageDailyWage, ordinaryDailyWage, appliedDailyWage, severance };
}

/* ───────── 연차 ───────── */

export interface LeaveResult {
  /** 근속 만 년수 */
  years: number;
  /** 기준일 현재 이번 연차 연도에 생긴 연차 */
  days: number;
  /** 입사 1년 미만 기간에 생긴 월차 (최대 11일) */
  firstYearMonthly: number;
  explain: string;
}

/**
 * 입사일 기준 연차 (근로기준법 제60조)
 * - 1년 미만: 1개월 개근마다 1일 (최대 11일)
 * - 1년 이상(80% 출근): 15일, 3년 이상부터 2년마다 1일 가산, 최대 25일
 */
export function annualLeave(start: YMD, base: YMD): LeaveResult {
  let years = base.y - start.y;
  const anniv = addMonths(start, years * 12);
  if (diffDays(anniv, base) < 0) years -= 1;
  if (years < 1) {
    let months = 0;
    while (months < 11 && diffDays(addMonths(start, months + 1), base) >= 0) months++;
    return { years: 0, days: months, firstYearMonthly: months, explain: `입사 1년 미만: 1개월 개근마다 1일씩, 지금까지 ${months}일` };
  }
  const days = Math.min(25, 15 + Math.floor((years - 1) / 2));
  return { years, days, firstYearMonthly: 11, explain: `근속 ${years}년차: 기본 15일${days > 15 ? ` + 가산 ${days - 15}일` : ""}` };
}
