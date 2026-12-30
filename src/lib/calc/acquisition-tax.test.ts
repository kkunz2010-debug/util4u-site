import { describe, expect, it } from "vitest";
import { acquisitionTax, baseRate } from "./acquisition-tax";

const base = { price: 500_000_000, houses: 1, adjusted: false, temporary: false, area: 84 };

describe("취득세", () => {
  it("6억 이하 1%, 9억 초과 3%, 7.5억은 2%", () => {
    expect(baseRate(600_000_000)).toBe(0.01);
    expect(baseRate(900_000_001)).toBe(0.03);
    expect(baseRate(750_000_000)).toBeCloseTo(0.02, 10);
  });
  it("5억·85㎡ 이하: 취득세 500만 + 지방교육세 50만", () => {
    const r = acquisitionTax(base);
    expect(r.acquisition).toBe(5_000_000);
    expect(r.education).toBe(500_000);
    expect(r.special).toBe(0);
  });
  it("10억·85㎡ 초과: 3% + 0.3% + 0.2% = 3.5%", () => {
    const r = acquisitionTax({ ...base, price: 1_000_000_000, area: 100 });
    expect(r.total).toBe(35_000_000);
  });
  it("조정지역 2주택 8%: 85㎡ 이하 8.4%, 초과 9.0%", () => {
    const p = { ...base, price: 1_000_000_000, houses: 2, adjusted: true };
    expect(acquisitionTax(p).total).toBe(84_000_000);
    expect(acquisitionTax({ ...p, area: 100 }).total).toBe(90_000_000);
  });
  it("조정지역 3주택 12%: 초과 13.4%", () => {
    expect(acquisitionTax({ ...base, price: 1_000_000_000, houses: 3, adjusted: true, area: 100 }).total).toBe(134_000_000);
  });
  it("비조정 2주택·일시적 2주택은 중과 없음, 비조정 3주택은 8%", () => {
    expect(acquisitionTax({ ...base, houses: 2 }).heavy).toBe(false);
    expect(acquisitionTax({ ...base, houses: 2, adjusted: true, temporary: true }).heavy).toBe(false);
    expect(acquisitionTax({ ...base, houses: 3 }).rate).toBe(0.08);
    expect(acquisitionTax({ ...base, houses: 4 }).rate).toBe(0.12);
  });
});
