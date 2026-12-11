import { describe, expect, it } from "vitest";
import { annualToMonthly, calcSalary, childDeduction, employeeInsurance, incomeTaxByTable } from "./salary";

describe("간이세액표 (별표2, 2026.2.27)", () => {
  it("국세청 안내 예시 행: 월 350만 원 구간과 일치", () => {
    expect(incomeTaxByTable(3_500_000, 1)).toBe(127_220);
    expect(incomeTaxByTable(3_510_000, 2)).toBe(102_220);
    expect(incomeTaxByTable(3_519_999, 3)).toBe(62_460);
    expect(incomeTaxByTable(3_500_000, 4)).toBe(49_340);
  });
  it("구간 경계: 이상~미만", () => {
    expect(incomeTaxByTable(3_520_000, 1)).not.toBe(127_220);
    expect(incomeTaxByTable(769_999, 1)).toBe(0);
  });
  it("8세 이상 20세 이하 자녀 공제", () => {
    expect(childDeduction(1)).toBe(20_830);
    expect(childDeduction(2)).toBe(45_830);
    expect(childDeduction(3)).toBe(79_160);
    // 월 500만 원, 가족 4명(자녀 2명): 219,100 − 45,830
    expect(incomeTaxByTable(5_000_000, 4, 2)).toBe(173_270);
    // 음수면 0
    expect(incomeTaxByTable(2_000_000, 4, 3)).toBe(0);
  });
  it("원천징수 비율 80·120%", () => {
    expect(incomeTaxByTable(3_500_000, 1, 0, 1.2)).toBe(152_660);
    expect(incomeTaxByTable(3_500_000, 1, 0, 0.8)).toBe(101_770);
  });
  it("월 1,000만 원 정확히, 초과 구간 계산식", () => {
    expect(incomeTaxByTable(10_000_000, 1)).toBe(1_507_400);
    // 1,507,400 + 2,000,000 × 98% × 35% + 25,000
    expect(incomeTaxByTable(12_000_000, 1)).toBe(2_218_400);
    // 1,507,400 + 1,397,000 + 1,000,000 × 98% × 38%
    expect(incomeTaxByTable(15_000_000, 1)).toBe(3_276_800);
  });
  it("가족 11명 초과", () => {
    const v10 = incomeTaxByTable(9_000_000, 10);
    const v11 = incomeTaxByTable(9_000_000, 11);
    expect(incomeTaxByTable(9_000_000, 12)).toBe(v11 - (v10 - v11));
  });
});

describe("근로자 4대보험", () => {
  it("2027년 월 280만 원", () => {
    const r = employeeInsurance(2_800_000, "2027-01-15");
    expect(r.pension).toBe(140_000); // 5%
    expect(r.health).toBe(100_660); // 3.595%
    expect(r.ltc).toBe(13_990); // 건보료 × 0.9994/7.19
    expect(r.employment).toBe(25_200); // 0.9%
  });
  it("2026년 국민연금 4.75%, 상한 적용", () => {
    expect(employeeInsurance(2_800_000, "2026-08-01").pension).toBe(133_000);
    expect(employeeInsurance(10_000_000, "2026-08-01").pension).toBe(floor(6_590_000 * 0.0475));
    expect(employeeInsurance(10_000_000, "2026-03-01").pension).toBe(floor(6_370_000 * 0.0475));
  });
  it("국민연금 기준소득월액은 천원 미만 버림, 하한 적용", () => {
    expect(employeeInsurance(2_800_999, "2027-01-01").pensionBase).toBe(2_800_000);
    expect(employeeInsurance(300_000, "2027-01-01").pensionBase).toBe(410_000);
  });
});

describe("월급 실수령액", () => {
  it("공제 합계와 실수령액이 맞아떨어진다", () => {
    const r = calcSalary({ monthlyGross: 3_000_000, nonTaxable: 200_000, family: 1, children: 0, date: "2027-01-15" });
    expect(r.taxable).toBe(2_800_000);
    expect(r.localTax).toBe(Math.floor(r.incomeTax * 0.1 / 10) * 10);
    expect(r.net).toBe(3_000_000 - r.pension - r.health - r.ltc - r.employment - r.incomeTax - r.localTax);
  });
  it("연봉 → 월급", () => {
    expect(annualToMonthly(36_000_000)).toBe(3_000_000);
    expect(annualToMonthly(39_000_000, true)).toBe(3_000_000);
  });
});

function floor(n: number) {
  return Math.floor(n / 10) * 10;
}
