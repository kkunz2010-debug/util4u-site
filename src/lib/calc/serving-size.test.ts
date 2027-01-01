import { describe, expect, it } from "vitest";
import {
  calculateMeatServing,
  calculateRiceBagDuration,
  calculateRiceServing,
  formatWeight,
} from "./serving-size";

describe("formatWeight", () => {
  it("1kg 미만은 g, 1kg 이상은 kg으로 표기한다", () => {
    expect(formatWeight(800)).toBe("800g");
    expect(formatWeight(1000)).toBe("1kg");
    expect(formatWeight(1250)).toBe("1.25kg");
  });
});

describe("calculateMeatServing (고기 인분 계산)", () => {
  it("성인 4명 삼겹살 보통 기준 1kg(1.7근), 500g 팩 2팩을 산출한다", () => {
    const r = calculateMeatServing({
      meatType: "porkBelly",
      adults: 4,
      children: 0,
      appetite: "normal",
    });
    expect(r.valid).toBe(true);
    expect(r.perAdultGrams).toBe(250);
    expect(r.totalGrams).toBe(1000);
    expect(r.totalKg).toBe(1);
    expect(r.geun).toBe(1.7);
    expect(r.cookedGrams).toBe(720);
    expect(r.recommendedPacks).toBe(2);
    expect(r.packSurplusG).toBe(0);
    // 동일 인원 함께 지을 밥: 성인 4명 × 90g = 360g (2.4컵)
    expect(r.companionRiceGrams).toBe(360);
    expect(r.companionRiceCups).toBe(2.4);
  });

  it("캠핑 넉넉히(×1.25)는 성인 4명 삼겹살 1.25kg(2.1근)이 된다", () => {
    const r = calculateMeatServing({
      meatType: "porkBelly",
      adults: 4,
      children: 0,
      appetite: "hearty",
    });
    expect(r.totalGrams).toBe(1250);
    expect(r.totalKg).toBe(1.25);
    expect(r.geun).toBe(2.1);
    expect(r.recommendedPacks).toBe(3);
    expect(r.packSurplusG).toBe(250);
  });

  it("명절 갈비찜(성인 6 + 아이 2, 뼈 포함)은 어린이 0.55 가중치와 가식부 65%를 반영한다", () => {
    const r = calculateMeatServing({
      meatType: "galbi",
      adults: 6,
      children: 2,
      appetite: "normal",
    });
    // effectiveAdults = 6 + 2 * 0.55 = 7.1 -> 7.1 * 350 = 2485 -> 2490g
    expect(r.effectiveAdults).toBe(7.1);
    expect(r.totalGrams).toBe(2490);
    expect(r.geun).toBe(4.2);
    expect(r.cookedYieldPct).toBe(65);
    expect(r.cookedGrams).toBe(1620);
  });

  it("수육 성인 4명 기준 1.2kg(2.0근), 삶은 후 약 860g으로 계산된다", () => {
    const r = calculateMeatServing({
      meatType: "suyuk",
      adults: 4,
      children: 0,
      appetite: "normal",
    });
    expect(r.totalGrams).toBe(1200);
    expect(r.geun).toBe(2);
    expect(r.cookedGrams).toBe(860);
  });

  it("곁들임 푸짐 옵션(-15%)과 100g당 가격을 함께 반영한다", () => {
    const r = calculateMeatServing({
      meatType: "beefGrill",
      adults: 4,
      children: 0,
      appetite: "normal",
      withRichSides: true,
      pricePer100g: 10_000,
    });
    // 4 * 200 * 0.85 = 680g -> 68,000원 (1인 17,000원)
    expect(r.totalGrams).toBe(680);
    expect(r.estimatedCost).toBe(68_000);
    expect(r.costPerAdult).toBe(17_000);
    expect(r.costPerPerson).toBe(17_000);
  });

  it("불고기(200g)와 샤브샤브(150g)는 기본 중량 차이를 정확히 반영한다", () => {
    const bulgogi = calculateMeatServing({
      meatType: "bulgogi",
      adults: 4,
      children: 0,
      appetite: "normal",
    });
    const shabu = calculateMeatServing({
      meatType: "shabu",
      adults: 4,
      children: 0,
      appetite: "normal",
    });
    expect(bulgogi.totalGrams).toBe(800);
    expect(shabu.totalGrams).toBe(600);
  });

  it("인원이 0명이면 valid=false를 반환한다", () => {
    const r = calculateMeatServing({
      meatType: "porkBelly",
      adults: 0,
      children: 0,
      appetite: "normal",
    });
    expect(r.valid).toBe(false);
    expect(r.totalGrams).toBe(0);
    expect(r.estimatedCost).toBe(0);
  });
});

describe("calculateRiceServing (쌀·밥 계량)", () => {
  it("성인 1인 표준(90g) 백미 전기밥솥 기준: 종이컵 0.6컵, 물 110ml, 밥 210g(즉석밥 1개)", () => {
    const r = calculateRiceServing({
      adults: 1,
      children: 0,
      portion: "standard",
      cookMode: "whiteElectric",
    });
    expect(r.valid).toBe(true);
    expect(r.rawRiceGrams).toBe(90);
    expect(r.riceCups).toBe(0.6);
    expect(r.waterMl).toBe(110);
    expect(r.cookedRiceGrams).toBe(210);
    expect(r.instantRicePacks).toBe(1);
  });

  it("성인 5인 표준은 생쌀 450g으로 정확히 종이컵 3.0컵이다", () => {
    const r = calculateRiceServing({
      adults: 5,
      children: 0,
      portion: "standard",
      cookMode: "whiteElectric",
    });
    expect(r.rawRiceGrams).toBe(450);
    expect(r.riceCups).toBe(3);
    expect(r.waterMl).toBe(540);
    expect(r.waterCups).toBe(3);
    expect(r.instantRicePacks).toBe(5);
  });

  it("성인 2 + 어린이 2 가족(환산 3.2인분)과 잡곡·압력솥·죽 물 비율 차이를 반영한다", () => {
    const white = calculateRiceServing({
      adults: 2,
      children: 2,
      portion: "standard",
      cookMode: "whiteElectric",
    });
    const pressure = calculateRiceServing({
      adults: 2,
      children: 2,
      portion: "standard",
      cookMode: "whitePressure",
    });
    const multi = calculateRiceServing({
      adults: 2,
      children: 2,
      portion: "standard",
      cookMode: "multigrain",
    });
    const porridge = calculateRiceServing({
      adults: 2,
      children: 0,
      portion: "small",
      cookMode: "porridge",
    });

    // 3.2 * 90 = 288g
    expect(white.rawRiceGrams).toBe(288);
    expect(pressure.waterMl).toBeLessThan(white.waterMl);
    expect(multi.waterMl).toBeGreaterThan(white.waterMl);
    // 죽: 2 * 75 = 150g, 물 150 * 5.5 = 825 -> 830ml
    expect(porridge.rawRiceGrams).toBe(150);
    expect(porridge.waterMl).toBe(830);
  });

  it("인원이 0명이면 valid=false를 반환한다", () => {
    const r = calculateRiceServing({
      adults: 0,
      children: 0,
      portion: "standard",
      cookMode: "whiteElectric",
    });
    expect(r.valid).toBe(false);
    expect(r.rawRiceGrams).toBe(0);
  });
});

describe("calculateRiceBagDuration (쌀 포대 소비기간)", () => {
  it("1인 가구 10kg·20kg 통계청 평균(일 147.7g) 기준 약 68일·135일을 산출한다", () => {
    const r10 = calculateRiceBagDuration({
      bagKg: 10,
      adults: 1,
      children: 0,
      useKostatAverage: true,
      mealsPerDay: 2,
      portion: "standard",
    });
    const r20 = calculateRiceBagDuration({
      bagKg: 20,
      adults: 1,
      children: 0,
      useKostatAverage: true,
      mealsPerDay: 2,
      portion: "standard",
    });

    expect(r10.valid).toBe(true);
    expect(r10.dailyGrams).toBe(148);
    expect(r10.totalBowls).toBe(111);
    expect(r10.days).toBeCloseTo(67.6, 0);
    expect(r10.exceedsFreshPeriod).toBe(true);
    expect(r10.recommendedBagKg).toBe(10);

    expect(r20.totalBowls).toBe(222);
    expect(r20.days).toBeCloseTo(135.1, 0);
    expect(r20.exceedsFreshPeriod).toBe(true);
  });

  it("4인 가족(성인 2 + 아이 2) 하루 2끼 기준 20kg은 약 35일로 신선 기간 내 소비한다", () => {
    const r = calculateRiceBagDuration({
      bagKg: 20,
      adults: 2,
      children: 2,
      useKostatAverage: false,
      mealsPerDay: 2,
      portion: "standard",
    });
    // effectivePeople = 3.2, daily = 3.2 * 90 * 2 = 576g, 20000 / 576 = 34.7일
    expect(r.dailyGrams).toBe(576);
    expect(r.days).toBe(34.7);
    expect(r.exceedsFreshPeriod).toBe(false);
    expect(r.recommendedBagKg).toBe(20);
  });

  it("포대 무게나 인원이 0이면 valid=false를 반환한다", () => {
    const r = calculateRiceBagDuration({
      bagKg: 0,
      adults: 2,
      children: 0,
      useKostatAverage: false,
      mealsPerDay: 2,
      portion: "standard",
    });
    expect(r.valid).toBe(false);
    expect(r.days).toBe(0);
  });
});
