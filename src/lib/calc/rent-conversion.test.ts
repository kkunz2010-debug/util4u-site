import { describe, expect, it } from "vitest";
import { depositToMonthly, legalCapPct, monthlyToDeposit } from "./rent-conversion";

describe("전월세 전환율", () => {
  it("상한은 10%와 기준금리+2% 중 낮은 쪽", () => {
    expect(legalCapPct(3.25)).toBe(5.25);
    expect(legalCapPct(0.5)).toBe(2.5);
    expect(legalCapPct(9)).toBe(10);
  });
  it("보증금 1억 감액, 5.25% → 월 437,500원", () => {
    expect(depositToMonthly(100_000_000, 5.25)).toBe(437_500);
  });
  it("월세 50만 원, 5.25% → 보증금 약 1.14억", () => {
    expect(monthlyToDeposit(500_000, 5.25)).toBe(114_285_714);
  });
});
