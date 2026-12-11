import { floor1, floor10 } from "@/lib/format";

/* ───────── 부가세 ───────── */

export interface VatResult {
  supply: number;
  vat: number;
  total: number;
}

/** 공급가액 → 부가세·합계 (부가세 원 미만 절사) */
export function vatFromSupply(supply: number): VatResult {
  const s = Math.max(0, Math.floor(supply));
  const vat = floor1(s * 0.1);
  return { supply: s, vat, total: s + vat };
}

/** 합계(부가세 포함) → 공급가액·부가세. 부가세 = 합계 ÷ 11 (원 미만 절사) */
export function vatFromTotal(total: number): VatResult {
  const t = Math.max(0, Math.floor(total));
  const vat = floor1(t / 11);
  return { supply: t - vat, vat, total: t };
}

/* ───────── 대출 상환 ───────── */

export type RepayMethod = "equal-payment" | "equal-principal" | "bullet";

export interface LoanRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface LoanResult {
  rows: LoanRow[];
  totalInterest: number;
  totalPayment: number;
  firstPayment: number;
}

/** 월 단위 대출 상환표. 이자는 원 미만 절사 */
export function loanSchedule(principal: number, annualRate: number, months: number, method: RepayMethod): LoanResult {
  const P = Math.max(0, Math.floor(principal));
  const n = Math.max(1, Math.floor(months));
  const r = Math.max(0, annualRate) / 12;
  const rows: LoanRow[] = [];
  let balance = P;
  const fixed = method === "equal-payment" ? (r === 0 ? P / n : (P * r * (1 + r) ** n) / ((1 + r) ** n - 1)) : 0;
  for (let m = 1; m <= n; m++) {
    const interest = floor1(balance * r);
    let principalPart: number;
    if (method === "equal-payment") principalPart = m === n ? balance : Math.round(fixed) - interest;
    else if (method === "equal-principal") principalPart = m === n ? balance : Math.floor(P / n);
    else principalPart = m === n ? balance : 0;
    principalPart = Math.min(balance, Math.max(0, principalPart));
    balance -= principalPart;
    rows.push({ month: m, payment: principalPart + interest, principal: principalPart, interest, balance });
  }
  const totalInterest = rows.reduce((s, x) => s + x.interest, 0);
  return { rows, totalInterest, totalPayment: P + totalInterest, firstPayment: rows[0]?.payment ?? 0 };
}

/* ───────── 예금·적금 이자 ───────── */

export type InterestTax = "normal" | "preferential" | "free";
export const INTEREST_TAX_RATE: Record<InterestTax, number> = { normal: 0.14, preferential: 0.09, free: 0 };

export interface SavingsResult {
  principal: number;
  interest: number;
  tax: number;
  net: number;
  maturity: number;
}

/** 이자소득세: 소득세(14%·9%) + 지방소득세(소득세의 10%), 각각 10원 미만 절사 */
export function interestTax(interest: number, kind: InterestTax): number {
  const income = floor10(interest * INTEREST_TAX_RATE[kind]);
  return income + floor10(income * 0.1);
}

/** 정기예금: 단리 또는 월복리 */
export function deposit(principal: number, annualRate: number, months: number, compound: boolean, tax: InterestTax): SavingsResult {
  const P = Math.max(0, principal);
  const r = annualRate / 12;
  const interest = floor1(compound ? P * ((1 + r) ** months - 1) : P * r * months);
  const t = interestTax(interest, tax);
  return { principal: P, interest, tax: t, net: interest - t, maturity: P + interest - t };
}

/** 정기적금(매월 같은 금액): 단리 — 월납입 × 연이율/12 × n(n+1)/2 */
export function installment(monthly: number, annualRate: number, months: number, tax: InterestTax): SavingsResult {
  const M = Math.max(0, monthly);
  const n = Math.max(0, Math.floor(months));
  const interest = floor1(M * (annualRate / 12) * ((n * (n + 1)) / 2));
  const t = interestTax(interest, tax);
  const principal = M * n;
  return { principal, interest, tax: t, net: interest - t, maturity: principal + interest - t };
}
