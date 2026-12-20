import { addMonths, diffDays, type YMD } from "@/lib/date";

export interface EarlyRepaymentInput {
  /** 이번에 갚는 원금 */
  amount: number;
  /** 수수료율 (%) — 은행·상품마다 다르다 */
  ratePct: number;
  start: YMD;
  maturity: YMD;
  repay: YMD;
  /** 수수료 부과기간 (년, 법상 최장 3년) */
  periodYears: number;
}

export interface EarlyRepaymentResult {
  fee: number;
  /** 수수료가 붙는 마지막 날 (부과기간 끝과 만기 중 이른 날) */
  feeEnd: YMD;
  /** 분모: 대출 실행일부터 feeEnd까지 일수 */
  totalDays: number;
  /** 분자: 상환일부터 feeEnd까지 일수 (0이면 면제) */
  remainDays: number;
}

/** 중도상환수수료 = 상환금액 × 수수료율 × (잔존일수 ÷ 부과기간 일수), 원 미만 버림 */
export function earlyRepaymentFee(i: EarlyRepaymentInput): EarlyRepaymentResult {
  const cap = addMonths(i.start, i.periodYears * 12);
  const feeEnd = diffDays(cap, i.maturity) < 0 ? i.maturity : cap;
  const totalDays = Math.max(0, diffDays(i.start, feeEnd));
  const remainDays = Math.min(totalDays, Math.max(0, diffDays(i.repay, feeEnd)));
  // 1e-6: 0.7% 같은 소수의 부동소수점 오차로 1원이 덜 나오는 것을 막는다
  const fee = totalDays === 0 ? 0 : Math.floor((i.amount * (i.ratePct / 100) * remainDays) / totalDays + 1e-6);
  return { fee, feeEnd, totalDays, remainDays };
}
