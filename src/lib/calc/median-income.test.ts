import { describe, expect, it } from "vitest";
import { calcMedianIncome, estimateMonthlyFromNhis, medianBase100, medianThreshold } from "./median-income";

describe("medianBase100 — 2026·2027년 기준 중위소득 고시 금액", () => {
  it("2026년 1~7인 가구 고시 금액과 8인 이상 가산 공식이 정확하다", () => {
    expect(medianBase100(2026, 1)).toBe(2_564_238);
    expect(medianBase100(2026, 2)).toBe(4_199_292);
    expect(medianBase100(2026, 3)).toBe(5_359_036);
    expect(medianBase100(2026, 4)).toBe(6_494_738);
    expect(medianBase100(2026, 5)).toBe(7_556_719);
    expect(medianBase100(2026, 6)).toBe(8_555_952);
    expect(medianBase100(2026, 7)).toBe(9_515_150);
    // 8인: 9,515,150 + 959,198 = 10,474,348
    expect(medianBase100(2026, 8)).toBe(10_474_348);
  });

  it("2027년 1~7인 가구 고시 금액과 8인 이상 가산 공식이 정확하다", () => {
    expect(medianBase100(2027, 1)).toBe(2_736_042);
    expect(medianBase100(2027, 2)).toBe(4_480_645);
    expect(medianBase100(2027, 3)).toBe(5_718_091);
    expect(medianBase100(2027, 4)).toBe(6_929_885);
    expect(medianBase100(2027, 5)).toBe(8_063_019);
    expect(medianBase100(2027, 6)).toBe(9_129_201);
    expect(medianBase100(2027, 7)).toBe(10_152_665);
    // 8인: 10,152,665 + 1,023,464 = 11,176,129
    expect(medianBase100(2027, 8)).toBe(11_176_129);
    // 9인: 10,152,665 + 1,023,464 × 2 = 12,199,593
    expect(medianBase100(2027, 9)).toBe(12_199_593);
  });
});

describe("medianThreshold — 기초생활보장 급여별 선정기준 검증", () => {
  it("2027년 1~4인 생계(32%)·의료(40%)·주거(48%)·교육(50%) 기준이 고시와 일치한다", () => {
    // 생계급여 32%
    expect(medianThreshold(2027, 1, 32)).toBe(875_533);
    expect(medianThreshold(2027, 2, 32)).toBe(1_433_806);
    expect(medianThreshold(2027, 3, 32)).toBe(1_829_789);
    expect(medianThreshold(2027, 4, 32)).toBe(2_217_563);
    // 의료급여 40%
    expect(medianThreshold(2027, 1, 40)).toBe(1_094_417);
    expect(medianThreshold(2027, 2, 40)).toBe(1_792_258);
    expect(medianThreshold(2027, 3, 40)).toBe(2_287_236);
    expect(medianThreshold(2027, 4, 40)).toBe(2_771_954);
    // 주거급여 48%
    expect(medianThreshold(2027, 1, 48)).toBe(1_313_300);
    expect(medianThreshold(2027, 4, 48)).toBe(3_326_345);
    // 교육급여 50%
    expect(medianThreshold(2027, 1, 50)).toBe(1_368_021);
    expect(medianThreshold(2027, 4, 50)).toBe(3_464_943);
  });

  it("2026년 1·4인 급여별 선정기준이 고시와 일치한다", () => {
    expect(medianThreshold(2026, 1, 32)).toBe(820_556);
    expect(medianThreshold(2026, 4, 32)).toBe(2_078_316);
    expect(medianThreshold(2026, 1, 40)).toBe(1_025_695);
    expect(medianThreshold(2026, 4, 40)).toBe(2_597_895);
    expect(medianThreshold(2026, 1, 48)).toBe(1_230_834);
    expect(medianThreshold(2026, 4, 48)).toBe(3_117_474);
    expect(medianThreshold(2026, 1, 50)).toBe(1_282_119);
    expect(medianThreshold(2026, 4, 50)).toBe(3_247_369);
  });
});

describe("calcMedianIncome — 비율·복지자격·입력모드 판정", () => {
  it("2027년 4인 가구 월 200만 원이면 생계급여 충족 및 예상 차액이 정확하다", () => {
    const r = calcMedianIncome({ year: 2027, householdSize: 4, amount: 2_000_000 });
    expect(r.base100).toBe(6_929_885);
    expect(r.ratioPct).toBe(28.86);
    const livelihood = r.programs.find((p) => p.spec.id === "livelihood")!;
    expect(livelihood.eligible).toBe(true);
    // 2,217,563 - 2,000,000 = 217,563원
    expect(livelihood.estimatedBenefit).toBe(217_563);
    expect(r.strictestEligible?.spec.id).toBe("livelihood");
  });

  it("2027년 1인 가구 월 130만 원이면 생계·의료 초과, 주거·교육 충족이다", () => {
    const r = calcMedianIncome({ year: 2027, householdSize: 1, amount: 1_300_000 });
    const byId = Object.fromEntries(r.programs.map((p) => [p.spec.id, p]));
    expect(byId.livelihood.eligible).toBe(false);
    expect(byId.medical.eligible).toBe(false);
    expect(byId.housing.eligible).toBe(true); // 기준 1,313,300
    expect(byId.education.eligible).toBe(true); // 기준 1,368,021
    expect(r.strictestEligible?.spec.id).toBe("housing");
  });

  it("한부모가족 기준이 2026년 65%에서 2027년 66%로 반영된다", () => {
    const r26 = calcMedianIncome({ year: 2026, householdSize: 2, amount: 2_750_000 });
    const r27 = calcMedianIncome({ year: 2027, householdSize: 2, amount: 2_950_000 });
    const sp26 = r26.programs.find((p) => p.spec.id === "single-parent")!;
    const sp27 = r27.programs.find((p) => p.spec.id === "single-parent")!;
    expect(sp26.spec.ratioPct).toBe(65);
    expect(sp26.threshold).toBe(2_729_540); // 4,199,292 × 0.65
    expect(sp26.eligible).toBe(false);

    expect(sp27.spec.ratioPct).toBe(66);
    expect(sp27.threshold).toBe(2_957_226); // 4,480,645 × 0.66
    expect(sp27.eligible).toBe(true);
  });

  it("연 소득 모드(annual)와 직장 건강보험료 모드(nhis)가 월 소득으로 정확히 환산된다", () => {
    const annual = calcMedianIncome({ year: 2027, householdSize: 1, amount: 36_000_000, inputMode: "annual" });
    expect(annual.monthlyIncome).toBe(3_000_000);
    expect(annual.ratioPct).toBe(109.65);

    // 직장 건보료 107,850원 ÷ 0.03595 = 3,000,000원
    expect(estimateMonthlyFromNhis(107_850)).toBe(3_000_000);
    const nhis = calcMedianIncome({ year: 2027, householdSize: 1, amount: 107_850, inputMode: "nhis" });
    expect(nhis.monthlyIncome).toBe(3_000_000);
    expect(nhis.ratioPct).toBe(109.65);
  });

  it("기준 중위소득 200% 초과 소득이면 모든 사업 미충족 및 strictestEligible은 null이다", () => {
    const r = calcMedianIncome({ year: 2027, householdSize: 1, amount: 6_000_000 });
    expect(r.ratioPct).toBe(219.29);
    expect(r.strictestEligible).toBeNull();
    expect(r.programs.every((p) => !p.eligible)).toBe(true);
  });
});
