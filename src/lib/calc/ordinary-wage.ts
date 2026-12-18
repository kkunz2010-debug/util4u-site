import { MONTHLY_HOURS_40, minimumWageFor } from "@/data/rates/minimum-wage";
import { floor1 } from "@/lib/format";

export type OrdinaryWageMode = "monthly" | "hourly";
export type WorkplaceSize = "5plus" | "under5";

export interface OrdinaryWageInput {
  mode: OrdinaryWageMode;
  /** 월 기본급 (원). mode === "monthly" 일 때 사용 */
  baseMonthly: number;
  /** 매월 정기·일률 고정수당 합계 (직책·직무수당, 고정 식대 등, 원). mode === "monthly" 일 때 사용 */
  fixedAllowance?: number;
  /** 연간 정기상여금 합계 (원, 선택). 12로 나누어 월 통상임금에 합산 */
  annualRegularBonus?: number;
  /** 시간급 통상임금 (원). mode === "hourly" 일 때 사용 */
  hourlyOrdinary?: number;
  /** 월 소정근로시간 (주 40시간 기준 209시간) */
  monthlyHours?: number;
  /** 1일 소정근로시간 (보통 8시간) */
  dailyHours?: number;
  /** 사업장 규모 (5인 이상은 가산수당 적용, 5인 미만은 근로기준법 제11조에 따라 제56조 가산 제외) */
  workplaceSize?: WorkplaceSize;
  /** 연장근로 시간 (1일 8시간·1주 40시간 초과) */
  overtimeHours?: number;
  /** 야간근로 시간 (22:00~06:00, 가산분 +0.5배 별도 산정. 연장·휴일과 겹치면 함께 입력) */
  nightHours?: number;
  /** 휴일근로 시간 (1일 8시간 이내분) */
  holidayWithin8Hours?: number;
  /** 휴일 연장근로 시간 (1일 8시간 초과분) */
  holidayOver8Hours?: number;
  /** 최저임금 비교 연도 (기본 2026) */
  year?: number;
}

export interface OrdinaryWageResult {
  /** 연간 정기상여금 월 환산액 (원 미만 버림) */
  monthlyBonus: number;
  /** 월 환산 통상임금 총액 (기본급 + 고정수당 + 정기상여금 월 환산액) */
  effectiveMonthly: number;
  /** 시간급 통상임금 (원 미만 버림) */
  hourlyWage: number;
  /** 1일 통상임금 (원 미만 버림) */
  dailyWage: number;
  /** 적용 배율 */
  rates: {
    overtime: number;
    nightAdd: number;
    holidayWithin8: number;
    holidayOver8: number;
  };
  /** 유형별 1시간 단가 (원 미만 버림) */
  unitRates: {
    overtime: number;
    nightAdd: number;
    overtimeNight: number;
    holidayWithin8: number;
    holidayOver8: number;
    holidayOver8Night: number;
  };
  /** 연장근로수당 */
  overtimePay: number;
  /** 야간근로 가산수당 (+0.5배분) */
  nightPay: number;
  /** 휴일근로수당 (8시간 이내) */
  holidayWithin8Pay: number;
  /** 휴일 연장근로수당 (8시간 초과) */
  holidayOver8Pay: number;
  /** 세전 추가수당 합계 */
  totalExtraPay: number;
  /** 비교 기준 최저임금 시급 */
  minWage: number;
  /** 산출 통상시급이 최저임금 미만인지 여부 */
  isBelowMinWage: boolean;
}

/**
 * 통상임금 및 연장·야간·휴일근로수당 계산 (근로기준법 제56조·제11조, 시행령 제6조)
 * - 월급제 시간급 통상임금 = (월 기본급 + 고정수당 + 연간 정기상여금 ÷ 12) ÷ 월 소정근로시간(주 40시간 기준 209시간)
 * - 1일 통상임금 = 시간급 통상임금 × 1일 소정근로시간
 * - 상시 5인 이상 사업장 가산율:
 *   · 연장근로: 통상시급 × 1.5배 (기본 1.0 + 가산 0.5)
 *   · 야간근로(22:00~06:00): 통상시급 × 0.5배 가산 (연장·휴일과 중복 시 각각 합산되어 2.0배·2.5배 반영)
 *   · 휴일근로(8시간 이내): 통상시급 × 1.5배
 *   · 휴일근로(8시간 초과): 통상시급 × 2.0배 (기본 1.0 + 휴일 0.5 + 연장 0.5)
 * - 상시 5인 미만 사업장: 제56조 가산수당 미적용 (연장·휴일 실제 근로 1.0배, 야간 가산 0배)
 */
export function ordinaryWage(i: OrdinaryWageInput): OrdinaryWageResult {
  const monthlyHours = Math.max(0, i.monthlyHours ?? MONTHLY_HOURS_40);
  const dailyHours = Math.max(0, i.dailyHours ?? 8);
  const size: WorkplaceSize = i.workplaceSize ?? "5plus";

  const baseMonthly = Math.max(0, i.baseMonthly);
  const fixedAllowance = Math.max(0, i.fixedAllowance ?? 0);
  const annualBonus = Math.max(0, i.annualRegularBonus ?? 0);

  const monthlyBonusExact = i.mode === "monthly" ? annualBonus / 12 : 0;
  const effectiveMonthlyExact = i.mode === "monthly" ? baseMonthly + fixedAllowance + monthlyBonusExact : 0;
  const hourlyExact =
    i.mode === "hourly"
      ? Math.max(0, i.hourlyOrdinary ?? 0)
      : monthlyHours > 0
        ? effectiveMonthlyExact / monthlyHours
        : 0;
  const dailyExact = hourlyExact * dailyHours;

  const rates =
    size === "5plus"
      ? { overtime: 1.5, nightAdd: 0.5, holidayWithin8: 1.5, holidayOver8: 2.0 }
      : { overtime: 1.0, nightAdd: 0, holidayWithin8: 1.0, holidayOver8: 1.0 };

  const overtimeHours = Math.max(0, i.overtimeHours ?? 0);
  const nightHours = Math.max(0, i.nightHours ?? 0);
  const holidayWithin8Hours = Math.max(0, i.holidayWithin8Hours ?? 0);
  const holidayOver8Hours = Math.max(0, i.holidayOver8Hours ?? 0);

  const overtimePay = floor1(hourlyExact * rates.overtime * overtimeHours);
  const nightPay = floor1(hourlyExact * rates.nightAdd * nightHours);
  const holidayWithin8Pay = floor1(hourlyExact * rates.holidayWithin8 * holidayWithin8Hours);
  const holidayOver8Pay = floor1(hourlyExact * rates.holidayOver8 * holidayOver8Hours);
  const totalExtraPay = overtimePay + nightPay + holidayWithin8Pay + holidayOver8Pay;

  const minWage = minimumWageFor(i.year ?? 2026);
  const isBelowMinWage = hourlyExact > 0 && hourlyExact < minWage;

  return {
    monthlyBonus: floor1(monthlyBonusExact),
    effectiveMonthly: floor1(effectiveMonthlyExact),
    hourlyWage: floor1(hourlyExact),
    dailyWage: floor1(dailyExact),
    rates,
    unitRates: {
      overtime: floor1(hourlyExact * rates.overtime),
      nightAdd: floor1(hourlyExact * rates.nightAdd),
      overtimeNight: floor1(hourlyExact * (rates.overtime + rates.nightAdd)),
      holidayWithin8: floor1(hourlyExact * rates.holidayWithin8),
      holidayOver8: floor1(hourlyExact * rates.holidayOver8),
      holidayOver8Night: floor1(hourlyExact * (rates.holidayOver8 + rates.nightAdd)),
    },
    overtimePay,
    nightPay,
    holidayWithin8Pay,
    holidayOver8Pay,
    totalExtraPay,
    minWage,
    isBelowMinWage,
  };
}
