import { INCOME_TAX_AT_10M, INCOME_TAX_TABLE } from "@/data/rates/income-tax-table";
import { EMPLOYMENT, HEALTH, PENSION, periodAt } from "@/data/rates/social-insurance";
import { floor10 } from "@/lib/format";

/* ───────── 근로소득 간이세액표 ───────── */

const CHILD_DEDUCTION_1 = 20_830;
const CHILD_DEDUCTION_2 = 45_830;
const CHILD_DEDUCTION_EXTRA = 33_330;

/** 표에서 가족 수(1~11+)에 맞는 세액 꺼내기 (11명 초과는 별표2 비고 4) */
function pickFamily(values: readonly number[], family: number): number {
  const f = Math.max(1, Math.floor(family));
  if (f <= 11) return values[f - 1];
  const v10 = values[9];
  const v11 = values[10];
  return Math.max(0, v11 - (v10 - v11) * (f - 11));
}

/** 월급여 10,000천원 초과 구간 (별표2 하단 계산식) */
function over10M(monthly: number, base: number): number {
  const m = monthly;
  if (m <= 14_000_000) return base + (m - 10_000_000) * 0.98 * 0.35 + 25_000;
  if (m <= 28_000_000) return base + 1_397_000 + (m - 14_000_000) * 0.98 * 0.38;
  if (m <= 30_000_000) return base + 6_610_600 + (m - 28_000_000) * 0.98 * 0.4;
  if (m <= 45_000_000) return base + 7_394_600 + (m - 30_000_000) * 0.4;
  if (m <= 87_000_000) return base + 13_394_600 + (m - 45_000_000) * 0.42;
  return base + 31_034_600 + (m - 87_000_000) * 0.45;
}

/** 8세 이상 20세 이하 자녀 공제액 (별표2 비고 3) */
export function childDeduction(children: number): number {
  const n = Math.max(0, Math.floor(children));
  if (n === 0) return 0;
  if (n === 1) return CHILD_DEDUCTION_1;
  return CHILD_DEDUCTION_2 + (n - 2) * CHILD_DEDUCTION_EXTRA;
}

/**
 * 간이세액표에 따른 월 소득세 (지방소득세 제외)
 * @param monthlyTaxable 비과세를 뺀 월급여 (원)
 * @param family 공제대상가족 수 (본인 포함)
 * @param children 그중 8세 이상 20세 이하 자녀 수
 * @param ratio 원천징수 비율 선택 (0.8 / 1 / 1.2)
 */
export function incomeTaxByTable(monthlyTaxable: number, family: number, children = 0, ratio = 1): number {
  const m = Math.floor(monthlyTaxable);
  let tax: number;
  if (m < INCOME_TAX_TABLE[0][0] * 1000) tax = 0;
  else if (m < 10_000_000) {
    const row = INCOME_TAX_TABLE.find((r) => m >= r[0] * 1000 && m < r[1] * 1000);
    tax = row ? pickFamily(row.slice(2), family) : 0;
  } else {
    const base = pickFamily(INCOME_TAX_AT_10M, family);
    tax = m === 10_000_000 ? base : floor10(over10M(m, base));
  }
  tax = Math.max(0, tax - childDeduction(children));
  return floor10(tax * ratio);
}

/* ───────── 근로자 4대보험 ───────── */

export interface EmployeeInsurance {
  pension: number;
  health: number;
  ltc: number;
  employment: number;
  total: number;
  /** 적용한 국민연금 기준소득월액 */
  pensionBase: number;
  rates: { pension: number; health: number; ltcOfHealth: number; employment: number };
}

/** 근로자 부담 4대보험 (월). base = 비과세를 뺀 월 보수 */
export function employeeInsurance(base: number, date: string): EmployeeInsurance {
  const p = periodAt(PENSION, date);
  const h = periodAt(HEALTH, date);
  const e = periodAt(EMPLOYMENT, date);
  const b = Math.max(0, Math.floor(base));

  // 국민연금: 기준소득월액은 천원 미만 버리고 상·하한 적용
  const pensionBase = b === 0 ? 0 : Math.min(p.baseMax, Math.max(p.baseMin, Math.floor(b / 1000) * 1000));
  const pension = floor10(pensionBase * (p.rate / 2));

  // 건강보험: 본인부담 상·하한
  let health = b === 0 ? 0 : floor10(b * (h.rate / 2));
  if (b > 0) health = Math.min(h.employeeMax, Math.max(h.totalMin / 2, health));

  // 장기요양 = 건강보험료 × (장기요양률 ÷ 건강보험률)
  const ltcOfHealth = h.ltcRate / h.rate;
  const ltc = floor10(health * ltcOfHealth);

  const employment = floor10(b * e.unemploymentEach);
  return {
    pension,
    health,
    ltc,
    employment,
    total: pension + health + ltc + employment,
    pensionBase,
    rates: { pension: p.rate / 2, health: h.rate / 2, ltcOfHealth, employment: e.unemploymentEach },
  };
}

/* ───────── 월급 실수령액 ───────── */

export interface SalaryInput {
  /** 세전 월급 (비과세 포함) */
  monthlyGross: number;
  /** 월 비과세액 (식대 등) */
  nonTaxable: number;
  family: number;
  children: number;
  /** 간이세액 비율 0.8 / 1 / 1.2 */
  ratio?: number;
  /** 적용 기준일 YYYY-MM-DD (요율 선택) */
  date: string;
}

export interface SalaryResult extends EmployeeInsurance {
  monthlyGross: number;
  taxable: number;
  incomeTax: number;
  localTax: number;
  deductions: number;
  net: number;
}

export function calcSalary(i: SalaryInput): SalaryResult {
  const gross = Math.max(0, Math.floor(i.monthlyGross));
  const nonTaxable = Math.min(gross, Math.max(0, Math.floor(i.nonTaxable)));
  const taxable = gross - nonTaxable;
  const ins = employeeInsurance(taxable, i.date);
  const incomeTax = incomeTaxByTable(taxable, i.family, i.children, i.ratio ?? 1);
  const localTax = floor10(incomeTax * 0.1);
  const deductions = ins.total + incomeTax + localTax;
  return { ...ins, monthlyGross: gross, taxable, incomeTax, localTax, deductions, net: gross - deductions };
}

/** 연봉 → 월급 (퇴직금 포함 연봉이면 13으로 나눔) */
export function annualToMonthly(annual: number, severanceIncluded = false): number {
  return Math.floor(Math.max(0, annual) / (severanceIncluded ? 13 : 12));
}
