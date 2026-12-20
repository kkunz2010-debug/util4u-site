import { describe, expect, it } from "vitest";
import { loanLimit, paymentFromPrincipal, principalFromPayment } from "./loan-limit";

const base = { price: 1_000_000_000, region: "regulated" as const, firstTime: false, income: 100_000_000, existingAnnual: 0, ratePct: 4, years: 30, bank: true };

describe("주담대 한도", () => {
  it("원리금 ↔ 원금 환산이 서로 역함수", () => {
    const p = principalFromPayment(1_000_000, 5, 360);
    expect(Math.abs(paymentFromPrincipal(p, 5, 360) - 1_000_000)).toBeLessThan(1);
  });
  it("규제지역 10억: LTV 4억, DSR은 연 4천만 원을 7%로 역산", () => {
    const r = loanLimit(base);
    expect(r.ltvLimit).toBe(400_000_000);
    expect(r.priceCap).toBe(600_000_000);
    const expected = Math.floor(principalFromPayment(40_000_000 / 12, 7, 360) / 10_000) * 10_000;
    expect(r.dsrLimit).toBe(expected);
    expect(r.limit).toBe(Math.min(400_000_000, expected));
  });
  it("가격별 상한: 20억은 4억, 30억은 2억", () => {
    expect(loanLimit({ ...base, price: 2_000_000_000, firstTime: true, income: 1e9 }).limit).toBe(400_000_000);
    expect(loanLimit({ ...base, price: 3_000_000_000, firstTime: true, income: 1e9 }).limit).toBe(200_000_000);
  });
  it("지방은 상한 없이 LTV 70%, 스트레스 0.75%p", () => {
    const r = loanLimit({ ...base, region: "local", income: 1e9 });
    expect(r.priceCap).toBeNull();
    expect(r.limit).toBe(700_000_000);
    expect(r.stressRatePct).toBe(0.75);
  });
  it("기존 상환액이 크면 DSR 한도 0", () => {
    const r = loanLimit({ ...base, existingAnnual: 50_000_000 });
    expect(r.limit).toBe(0);
    expect(r.binding).toBe("dsr");
  });
  it("비은행은 DSR 50%", () => {
    expect(loanLimit({ ...base, bank: false }).dsrLimit).toBeGreaterThan(loanLimit(base).dsrLimit);
  });
});
