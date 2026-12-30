import { describe, expect, it } from "vitest";
import { needsExtensionEligibility, parentalLeaveBenefit } from "./parental-leave";

describe("육아휴직 급여 계산 (2025 개정 · 2026~2027년 기준)", () => {
  it("일반 육아휴직 12개월 상한 적용 시 총 2,310만 원을 지급한다", () => {
    const r = parentalLeaveBenefit({
      mode: "general",
      monthlyOrdinary: 3_000_000,
      months: 12,
    });
    // 1~3개월 250만×3(750만) + 4~6개월 200만×3(600만) + 7~12개월 160만×6(960만) = 2,310만
    expect(r.totalBenefit).toBe(23_100_000);
    expect(r.firstMonthAmount).toBe(2_500_000);
    expect(r.averageMonthly).toBe(1_925_000);
    expect(r.extraOverGeneral).toBe(0);
    expect(r.schedule).toHaveLength(12);
    expect(r.schedule[0].amount).toBe(2_500_000);
    expect(r.schedule[3].amount).toBe(2_000_000);
    expect(r.schedule[6].amount).toBe(1_600_000);
  });

  it("일반 육아휴직 18개월 연장 시 총 3,270만 원을 지급한다", () => {
    const r = parentalLeaveBenefit({
      mode: "general",
      monthlyOrdinary: 3_000_000,
      months: 18,
    });
    // 1~12개월 2,310만 + 13~18개월 160만×6(960만) = 3,270만
    expect(r.totalBenefit).toBe(32_700_000);
    expect(r.schedule).toHaveLength(18);
  });

  it("통상임금이 중간 구간(180만 원)이면 1~3개월 180만, 4~6개월 180만, 7~12개월 144만 원이다", () => {
    const r = parentalLeaveBenefit({
      mode: "general",
      monthlyOrdinary: 1_800_000,
      months: 12,
    });
    expect(r.schedule[0].amount).toBe(1_800_000);
    expect(r.schedule[0].capState).toBe("normal");
    expect(r.schedule[3].amount).toBe(1_800_000);
    expect(r.schedule[6].amount).toBe(1_440_000);
    expect(r.totalBenefit).toBe(1_800_000 * 6 + 1_440_000 * 6);
  });

  it("통상임금이 낮아 80% 산정액이 하한(70만 원) 미만이면 하한액 70만 원을 적용한다", () => {
    const r = parentalLeaveBenefit({
      mode: "general",
      monthlyOrdinary: 800_000,
      months: 12,
    });
    // 1~6개월: 80만 원(정상), 7~12개월: 64만 원 → 하한 70만 원
    expect(r.schedule[0].amount).toBe(800_000);
    expect(r.schedule[6].amount).toBe(700_000);
    expect(r.schedule[6].capState).toBe("lower");
    expect(r.totalBenefit).toBe(800_000 * 6 + 700_000 * 6);
  });

  it("6+6 부모육아휴직제: 부모 각 6개월·통상임금 450만 원 이상이면 각 2,000만 원(부부 합산 4,000만 원)이다", () => {
    const r = parentalLeaveBenefit({
      mode: "parents66",
      monthlyOrdinary: 4_500_000,
      months: 6,
      spouseMonths: 6,
      spouseMonthlyOrdinary: 4_500_000,
    });
    // 250 + 250 + 300 + 350 + 400 + 450 = 2,000만
    expect(r.appliedParents66Months).toBe(6);
    expect(r.totalBenefit).toBe(20_000_000);
    expect(r.extraOverGeneral).toBe(6_500_000);
    expect(r.spouse?.totalBenefit).toBe(20_000_000);
    expect(r.coupleTotalBenefit).toBe(40_000_000);
    expect(r.coupleExtraOverGeneral).toBe(13_000_000);
    expect(r.canExtendTo18).toBe(true);
  });

  it("6+6 부모육아휴직제: 본인 12개월·배우자 3개월이면 공통 3개월만 특례 적용, 4개월차부터 일반 기준을 적용한다", () => {
    const r = parentalLeaveBenefit({
      mode: "parents66",
      monthlyOrdinary: 4_000_000,
      months: 12,
      spouseMonths: 3,
      spouseMonthlyOrdinary: 4_000_000,
    });
    expect(r.appliedParents66Months).toBe(3);
    // 본인: 250 + 250 + 300 + 200×3 + 160×6 = 800 + 600 + 960 = 2,360만
    expect(r.totalBenefit).toBe(23_600_000);
    expect(r.extraOverGeneral).toBe(500_000);
    expect(r.schedule[2].amount).toBe(3_000_000);
    expect(r.schedule[3].amount).toBe(2_000_000);
    // 배우자: 250 + 250 + 300 = 800만
    expect(r.spouse?.totalBenefit).toBe(8_000_000);
    expect(r.coupleTotalBenefit).toBe(31_600_000);
    expect(r.canExtendTo18).toBe(true);
  });

  it("6+6 부모육아휴직제: 배우자가 2개월만 사용하면 1년 6개월 연장 요건(각 3개월)은 미충족이다", () => {
    const r = parentalLeaveBenefit({
      mode: "parents66",
      monthlyOrdinary: 3_500_000,
      months: 12,
      spouseMonths: 2,
      spouseMonthlyOrdinary: 3_500_000,
    });
    expect(r.appliedParents66Months).toBe(2);
    expect(r.canExtendTo18).toBe(false);
    // 1~2개월 6+6 상한이 250만 원으로 일반 1~2개월(250만 원)과 동일
    expect(r.extraOverGeneral).toBe(0);
  });

  it("한부모 특례는 1~3개월 상한 300만 원으로 12개월 총 2,460만 원(일반 대비 +150만 원)이다", () => {
    const r = parentalLeaveBenefit({
      mode: "singleParent",
      monthlyOrdinary: 3_500_000,
      months: 12,
    });
    // 300×3(900) + 200×3(600) + 160×6(960) = 2,460만
    expect(r.totalBenefit).toBe(24_600_000);
    expect(r.extraOverGeneral).toBe(1_500_000);
    expect(r.canExtendTo18).toBe(true);
  });

  it("1개월 미만 추가 잔여일수(3개월 15일)를 일할 계산한다", () => {
    const r = parentalLeaveBenefit({
      mode: "general",
      monthlyOrdinary: 3_000_000,
      months: 3,
      extraDays: 15,
    });
    // 1~3개월 750만 + 4개월차 200만 × 15/30(100만) = 850만
    expect(r.totalBenefit).toBe(8_500_000);
    expect(r.schedule).toHaveLength(4);
    expect(r.schedule[3].isPartial).toBe(true);
    expect(r.schedule[3].amount).toBe(1_000_000);
  });

  it("18개월 선택 시 잔여일수가 추가로 붙지 않는다", () => {
    const r = parentalLeaveBenefit({
      mode: "singleParent",
      monthlyOrdinary: 3_000_000,
      months: 18,
      extraDays: 10,
    });
    expect(r.extraDays).toBe(0);
    expect(r.schedule).toHaveLength(18);
  });

  it("월 통상임금이 0원이면 지급액과 스케줄이 비어 있다", () => {
    const r = parentalLeaveBenefit({
      mode: "general",
      monthlyOrdinary: 0,
      months: 12,
    });
    expect(r.totalBenefit).toBe(0);
    expect(r.schedule).toHaveLength(0);
  });

  it("12개월 초과 연장 요건 판정 헬퍼가 정확히 동작한다", () => {
    expect(needsExtensionEligibility(12, 0)).toBe(false);
    expect(needsExtensionEligibility(12, 1)).toBe(true);
    expect(needsExtensionEligibility(13, 0)).toBe(true);
  });
});
