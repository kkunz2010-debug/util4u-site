import { describe, expect, it } from "vitest";
import { earlyRepaymentFee } from "./early-repayment";
import { parseYMD } from "@/lib/date";

const d = (s: string) => parseYMD(s)!;
const base = { amount: 100_000_000, ratePct: 1.2, start: d("2026-01-01"), maturity: d("2056-01-01"), periodYears: 3 };

describe("중도상환수수료", () => {
  it("부과기간 3년 중 1년 뒤 상환하면 잔존 비율만큼 낸다", () => {
    const r = earlyRepaymentFee({ ...base, repay: d("2027-01-01") });
    expect(r.feeEnd).toEqual(d("2029-01-01"));
    expect([r.totalDays, r.remainDays]).toEqual([1096, 731]);
    expect(r.fee).toBe(Math.floor((100_000_000 * 0.012 * 731) / 1096));
  });
  it("부과기간이 끝난 뒤에는 0원", () => {
    expect(earlyRepaymentFee({ ...base, repay: d("2029-01-01") }).fee).toBe(0);
    expect(earlyRepaymentFee({ ...base, repay: d("2030-05-01") }).fee).toBe(0);
  });
  it("만기가 부과기간보다 짧으면 만기까지로 본다", () => {
    const r = earlyRepaymentFee({ ...base, maturity: d("2027-01-01"), repay: d("2026-07-02") });
    expect(r.feeEnd).toEqual(d("2027-01-01"));
    expect(r.totalDays).toBe(365);
    expect(r.remainDays).toBe(183);
  });
  it("실행 당일 상환이면 수수료율 그대로", () => {
    expect(earlyRepaymentFee({ ...base, repay: d("2026-01-01") }).fee).toBe(1_200_000);
    expect(earlyRepaymentFee({ ...base, ratePct: 0.7, repay: d("2026-01-01") }).fee).toBe(700_000);
    expect(earlyRepaymentFee({ ...base, ratePct: 1.4, repay: d("2026-01-01") }).fee).toBe(1_400_000);
  });
});
