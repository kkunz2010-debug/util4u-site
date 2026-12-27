import {
  MEDIAN_INCOME_TABLE,
  WORKPLACE_NHIS_EMPLOYEE_RATE,
  welfareProgramsFor,
  type MedianIncomeYear,
  type WelfareProgramSpec,
} from "@/data/rates/median-income";

export type IncomeInputMode = "monthly" | "annual" | "nhis";

export interface MedianIncomeInput {
  /** 기준 연도 (2026 | 2027) */
  year: MedianIncomeYear;
  /** 가구원 수 (1명 이상 정수) */
  householdSize: number;
  /** 입력 금액 (월 소득, 연 소득, 또는 직장 건강보험료 본인부담금, 원) */
  amount: number;
  /** 입력 방식 (기본 monthly) */
  inputMode?: IncomeInputMode;
}

export interface ProgramEligibility {
  spec: WelfareProgramSpec;
  /** 해당 비율 기준 금액 (월, 원) */
  threshold: number;
  /** 기준 이하 충족 여부 */
  eligible: boolean;
  /** 기준 금액 - 월 소득 (양수: 여유, 음수: 초과) */
  margin: number;
  /** 생계급여 충족 시 최대 예상 현금 지급액 (기준 - 소득인정액), 그 외 null */
  estimatedBenefit: number | null;
}

export interface MedianIncomeResult {
  year: MedianIncomeYear;
  householdSize: number;
  inputMode: IncomeInputMode;
  rawInput: number;
  /** 환산된 월 소득 (또는 소득인정액, 원) */
  monthlyIncome: number;
  /** 해당 가구 기준 중위소득 100% (월, 원) */
  base100: number;
  /** 기준 중위소득 100% 연 환산 (원) */
  annualBase100: number;
  /** 기준 중위소득 대비 비율 (%, 소수 둘째 자리 반올림) */
  ratioPct: number;
  /** 가구원 1인당 월 기준 중위소득 100% (원) */
  perPersonBase100: number;
  /** 주요 복지사업별 기준 금액 및 충족 여부 */
  programs: ProgramEligibility[];
  /** 충족한 가장 낮은(엄격한) 기준 사업 (없으면 null) */
  strictestEligible: ProgramEligibility | null;
}

/**
 * 연도·가구원 수별 기준 중위소득 100% (월, 원)
 * - 1~7인: 보건복지부 고시 확정 금액
 * - 8인 이상: 7인 가구 기준 + (7인 - 6인) × (가구원 수 - 7)
 */
export function medianBase100(year: MedianIncomeYear, householdSize: number): number {
  const size = Math.max(1, Math.floor(householdSize));
  const table = MEDIAN_INCOME_TABLE[year];
  if (size <= 7) {
    return table.baseBySize[size - 1];
  }
  return table.baseBySize[6] + table.extraPerPerson * (size - 7);
}

/**
 * 특정 비율(%)에 해당하는 기준 중위소득 금액 (월, 원 단위 반올림)
 * 보건복지부 고시의 급여별 선정기준(32%·40%·48%·50%) 반올림 기준과 동일하다.
 */
export function medianThreshold(year: MedianIncomeYear, householdSize: number, ratioPct: number): number {
  const safeRatio = Math.max(0, ratioPct);
  return Math.round((medianBase100(year, householdSize) * safeRatio) / 100);
}

/**
 * 직장가입자 건강보험료 본인부담금(장기요양 제외)으로 월 보수월액 추정 (참고용)
 */
export function estimateMonthlyFromNhis(nhisEmployeePremium: number): number {
  const safe = Math.max(0, Math.floor(nhisEmployeePremium));
  if (safe === 0) return 0;
  return Math.round(safe / WORKPLACE_NHIS_EMPLOYEE_RATE);
}

/**
 * 기준 중위소득 대비 비율(%) 및 주요 복지사업 자격 판정 계산
 */
export function calcMedianIncome(input: MedianIncomeInput): MedianIncomeResult {
  const householdSize = Math.max(1, Math.floor(input.householdSize));
  const inputMode: IncomeInputMode = input.inputMode ?? "monthly";
  const rawInput = Math.max(0, Math.floor(input.amount));

  let monthlyIncome: number;
  if (inputMode === "annual") {
    monthlyIncome = Math.round(rawInput / 12);
  } else if (inputMode === "nhis") {
    monthlyIncome = estimateMonthlyFromNhis(rawInput);
  } else {
    monthlyIncome = rawInput;
  }

  const base100 = medianBase100(input.year, householdSize);
  const annualBase100 = base100 * 12;
  const ratioPct = base100 > 0 ? Math.round((monthlyIncome / base100) * 10_000) / 100 : 0;
  const perPersonBase100 = Math.round(base100 / householdSize);

  const programs: ProgramEligibility[] = welfareProgramsFor(input.year).map((spec) => {
    const threshold = medianThreshold(input.year, householdSize, spec.ratioPct);
    const eligible = monthlyIncome <= threshold;
    const margin = threshold - monthlyIncome;
    const estimatedBenefit = spec.id === "livelihood" && eligible ? Math.max(0, threshold - monthlyIncome) : null;
    return {
      spec,
      threshold,
      eligible,
      margin,
      estimatedBenefit,
    };
  });

  const strictestEligible = programs.find((p) => p.eligible) ?? null;

  return {
    year: input.year,
    householdSize,
    inputMode,
    rawInput,
    monthlyIncome,
    base100,
    annualBase100,
    ratioPct,
    perPersonBase100,
    programs,
    strictestEligible,
  };
}
