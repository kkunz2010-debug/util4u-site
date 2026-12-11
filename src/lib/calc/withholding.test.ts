import { describe, expect, it } from "vitest";
import { fromGross, fromNet, incomeTaxRateFor } from "./withholding";

describe("incomeTaxRateFor (지급일 기준)", () => {
  it("2026-12-31 지급분은 3%", () => {
    expect(incomeTaxRateFor("2026-12-31")).toBe(0.03);
  });
  it("2027-01-01 지급분부터 2%", () => {
    expect(incomeTaxRateFor("2027-01-01")).toBe(0.02);
    expect(incomeTaxRateFor("2027-06-15")).toBe(0.02);
  });
  it("예외 대상은 지급일과 무관하게 3%", () => {
    expect(incomeTaxRateFor("2027-03-01", true)).toBe(0.03);
  });
});

describe("fromGross", () => {
  it("100만 원, 3.3% → 33,000원 공제, 967,000원 수령", () => {
    const r = fromGross(1_000_000, 0.03);
    expect(r.incomeTax).toBe(30_000);
    expect(r.localTax).toBe(3_000);
    expect(r.totalTax).toBe(33_000);
    expect(r.net).toBe(967_000);
    expect(r.totalRate).toBe(0.033);
  });
  it("100만 원, 2.2% → 22,000원 공제", () => {
    const r = fromGross(1_000_000, 0.02);
    expect(r.totalTax).toBe(22_000);
    expect(r.net).toBe(978_000);
    expect(r.totalRate).toBe(0.022);
  });
  it("10원 미만 절사: 123,456원 × 3% = 3,703.68 → 3,700 / 지방세 370", () => {
    const r = fromGross(123_456, 0.03);
    expect(r.incomeTax).toBe(3_700);
    expect(r.localTax).toBe(370);
    expect(r.net).toBe(123_456 - 4_070);
  });
  it("0원과 음수는 0", () => {
    expect(fromGross(0, 0.03).net).toBe(0);
    expect(fromGross(-5, 0.03).gross).toBe(0);
  });
});

describe("fromNet (역산)", () => {
  it("967,000원 받으려면 100만 원 계약 (3.3%)", () => {
    expect(fromNet(967_000, 0.03).gross).toBe(1_000_000);
  });
  it("978,000원 받으려면 100만 원 계약 (2.2%)", () => {
    expect(fromNet(978_000, 0.02).gross).toBe(1_000_000);
  });
  it("역산 결과의 실수령액은 항상 목표 이상이고, 목표와의 차이는 절사 오차(10원대) 이내", () => {
    for (const target of [1, 999, 12_345, 500_000, 2_999_999, 31_415_926]) {
      for (const rate of [0.03, 0.02]) {
        const r = fromNet(target, rate);
        expect(r.net).toBeGreaterThanOrEqual(target);
        expect(r.net - target).toBeLessThan(20);
      }
    }
  });
});
