import { DSR_LIMIT, LTV, PRICE_CAPS, STRESS_RATE_PCT, type LoanRegion } from "@/data/rates/loan-limit";

export interface LoanLimitInput {
  price: number;
  region: LoanRegion;
  firstTime: boolean;
  /** 연소득 */
  income: number;
  /** 기존 대출의 연간 원리금 상환액 */
  existingAnnual: number;
  /** 새 대출 연 금리 (%) */
  ratePct: number;
  years: number;
  bank: boolean;
}

export interface LoanLimitResult {
  ltvLimit: number;
  priceCap: number | null;
  dsrLimit: number;
  stressRatePct: number;
  /** 최종 한도 = 셋 중 가장 작은 값 */
  limit: number;
  binding: "ltv" | "price" | "dsr";
  /** 한도만큼 받을 때 실제 금리 기준 월 상환액 */
  monthlyPayment: number;
}

/** 원리금균등 월 상환액으로 빌릴 수 있는 원금 (연이율 %) */
export function principalFromPayment(monthly: number, ratePct: number, months: number): number {
  const r = ratePct / 100 / 12;
  return r === 0 ? monthly * months : (monthly * (1 - Math.pow(1 + r, -months))) / r;
}

export function paymentFromPrincipal(principal: number, ratePct: number, months: number): number {
  const r = ratePct / 100 / 12;
  return r === 0 ? principal / months : (principal * r) / (1 - Math.pow(1 + r, -months));
}

/** 만 원 미만 버림 */
const floorMan = (n: number) => Math.floor(Math.max(0, n) / 10_000) * 10_000;

export function loanLimit(i: LoanLimitInput): LoanLimitResult {
  const months = Math.max(1, Math.round(i.years * 12));
  const stressRatePct = STRESS_RATE_PCT[i.region];
  const ltv = i.firstTime ? LTV[i.region].firstTime : LTV[i.region].normal;
  const ltvLimit = floorMan(i.price * ltv);
  const priceCap = i.region === "local" ? null : PRICE_CAPS.find((c) => i.price <= c.max)!.cap;
  const dsrRatio = i.bank ? DSR_LIMIT.bank : DSR_LIMIT.nonBank;
  const room = Math.max(0, (i.income * dsrRatio - i.existingAnnual) / 12);
  const dsrLimit = floorMan(principalFromPayment(room, i.ratePct + stressRatePct, months));

  const limit = Math.min(ltvLimit, priceCap ?? Infinity, dsrLimit);
  const binding = limit === dsrLimit ? "dsr" : limit === ltvLimit ? "ltv" : "price";
  return { ltvLimit, priceCap, dsrLimit, stressRatePct, limit, binding, monthlyPayment: Math.round(paymentFromPrincipal(limit, i.ratePct, months)) };
}
