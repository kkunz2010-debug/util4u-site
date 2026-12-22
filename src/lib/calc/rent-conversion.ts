import { BASE_RATE_PCT, CAP_ADD_PCT, CAP_FIXED_PCT } from "@/data/rates/rent-conversion";

/** 법정 상한 전환율(%) = min(10, 기준금리 + 2) */
export function legalCapPct(baseRatePct: number = BASE_RATE_PCT): number {
  return Math.min(CAP_FIXED_PCT, baseRatePct + CAP_ADD_PCT);
}

/** 보증금 줄이는 금액 → 월세 (원 미만 반올림) */
export function depositToMonthly(reduced: number, ratePct: number): number {
  return Math.round((reduced * ratePct) / 100 / 12);
}

/** 월세 → 늘려야 할 보증금 */
export function monthlyToDeposit(monthly: number, ratePct: number): number {
  return ratePct > 0 ? Math.round((monthly * 12 * 100) / ratePct) : 0;
}
