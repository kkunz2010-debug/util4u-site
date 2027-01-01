import { describe, expect, it } from "vitest";
import {
  calcMonthlyKwh,
  calculateMonthlyBill,
  calculateMultiAppliances,
  calculateSingleAppliance,
} from "./appliance-electricity";

describe("calcMonthlyKwh", () => {
  it("소비전력(W) × 시간 × 일수 / 1,000 으로 월간 전력사용량(kWh)을 계산한다", () => {
    expect(calcMonthlyKwh(1000, 1, 30)).toBe(30);
    expect(calcMonthlyKwh(900, 8, 30)).toBe(216);
    expect(calcMonthlyKwh(35, 24, 30)).toBe(25.2);
    expect(calcMonthlyKwh(150, 8, 30, 2)).toBe(72);
  });

  it("0 이하 값이나 비정상 입력은 0을 반환한다", () => {
    expect(calcMonthlyKwh(0, 8, 30)).toBe(0);
    expect(calcMonthlyKwh(-100, 8, 30)).toBe(0);
    expect(calcMonthlyKwh(500, 0, 30)).toBe(0);
  });

  it("하루 24시간·월 31일 상한을 넘기지 않는다", () => {
    expect(calcMonthlyKwh(1000, 30, 40)).toBe(744); // 1kW * 24h * 31d
  });
});

describe("calculateMonthlyBill — 한국전력 2027년 1분기 주택용 요금표 검증", () => {
  it("주택용 저압 기타계절 300kWh (2단계) 청구금액을 정확히 계산한다", () => {
    const r = calculateMonthlyBill({ kwh: 300, voltage: "low", season: "other" });
    expect(r.valid).toBe(true);
    expect(r.tier).toBe(2);
    expect(r.baseFee).toBe(1_600);
    // 200*120.0 + 100*214.6 = 24,000 + 21,460 = 45,460
    expect(r.energyCharge).toBe(45_460);
    expect(r.climateCharge).toBe(2_700); // 300 * 9.0
    expect(r.fuelCharge).toBe(1_500); // 300 * 5.0
    expect(r.subtotalBeforeDiscount).toBe(51_260);
    expect(r.vat).toBe(5_126); // round(51260 * 0.1)
    expect(r.electricFund).toBe(1_380); // floor10(51260 * 0.027 = 1384.02)
    expect(r.totalBill).toBe(57_760); // floor10(51260 + 5126 + 1380 = 57766)
    expect(r.kwhToNextTier).toBe(100);
  });

  it("주택용 저압 하계(7~8월) 300kWh는 누진구간 완화로 1단계가 적용된다", () => {
    const r = calculateMonthlyBill({ kwh: 300, voltage: "low", season: "summer" });
    expect(r.tier).toBe(1);
    expect(r.baseFee).toBe(910);
    expect(r.energyCharge).toBe(36_000); // 300 * 120.0
    expect(r.climateCharge).toBe(2_700);
    expect(r.fuelCharge).toBe(1_500);
    expect(r.subtotalBeforeDiscount).toBe(41_110);
    expect(r.vat).toBe(4_111);
    expect(r.electricFund).toBe(1_100); // floor10(41110 * 0.027 = 1109.97)
    expect(r.totalBill).toBe(46_320); // floor10(46321)
  });

  it("주택용 고압(아파트) 기타계절 300kWh 청구금액을 정확히 계산한다", () => {
    const r = calculateMonthlyBill({ kwh: 300, voltage: "high", season: "other" });
    expect(r.tier).toBe(2);
    expect(r.baseFee).toBe(1_260);
    // 200*105.0 + 100*174.0 = 21,000 + 17,400 = 38,400
    expect(r.energyCharge).toBe(38_400);
    expect(r.subtotalBeforeDiscount).toBe(43_860);
    expect(r.vat).toBe(4_386);
    expect(r.electricFund).toBe(1_180); // floor10(43860 * 0.027 = 1184.22)
    expect(r.totalBill).toBe(49_420); // floor10(49426)
  });

  it("주택용 저압 3단계(450kWh 기타계절)는 기본요금 7,300원과 3단계 단가 307.3원이 적용된다", () => {
    const r = calculateMonthlyBill({ kwh: 450, voltage: "low", season: "other" });
    expect(r.tier).toBe(3);
    expect(r.baseFee).toBe(7_300);
    // 200*120 + 200*214.6 + 50*307.3 = 24000 + 42920 + 15365 = 82,285
    expect(r.energyCharge).toBe(82_285);
    expect(r.climateCharge).toBe(4_050);
    expect(r.fuelCharge).toBe(2_250);
    expect(r.subtotalBeforeDiscount).toBe(95_885);
    expect(r.vat).toBe(9_589); // round(9588.5)
    expect(r.electricFund).toBe(2_580); // floor10(95885 * 0.027 = 2588.895)
    expect(r.totalBill).toBe(108_050); // floor10(108054)
    expect(r.kwhToNextTier).toBeNull();
  });

  it("동계·하계 1,000kWh 초과 시 슈퍼유저 할증 단가가 적용되고 기타계절은 미적용된다", () => {
    const winterSuper = calculateMonthlyBill({ kwh: 1_100, voltage: "low", season: "winter" });
    const otherHigh = calculateMonthlyBill({ kwh: 1_100, voltage: "low", season: "other" });

    expect(winterSuper.tier).toBe(4);
    expect(otherHigh.tier).toBe(3);
    // 초과 100kWh에 대해 736.2 vs 307.3 → 순수 전력량 차액 42,890원
    expect(winterSuper.energyCharge - otherHigh.energyCharge).toBe(42_890);

    const highVoltageSummer = calculateMonthlyBill({ kwh: 1_100, voltage: "high", season: "summer" });
    expect(highVoltageSummer.tier).toBe(4);
    expect(highVoltageSummer.tierBreakdown[3]?.rate).toBe(601.3);
  });

  it("복지할인(대가족 30% 최대 16,000원, 생계·의료 하계 20,000원)이 세금 전 단계에서 차감된다", () => {
    const normal = calculateMonthlyBill({ kwh: 400, voltage: "low", season: "other" });
    const large = calculateMonthlyBill({
      kwh: 400,
      voltage: "low",
      season: "other",
      welfareDiscount: "largeFamily",
    });
    // 400kWh 전기요금계가 53,333원 초과하므로 월 한도 16,000원 전액 적용
    expect(large.welfareDiscountAmount).toBe(16_000);
    expect(large.subtotalAfterDiscount).toBe(normal.subtotalBeforeDiscount - 16_000);
    expect(large.vat).toBeLessThan(normal.vat);
    expect(large.electricFund).toBeLessThan(normal.electricFund);

    const basicSummer = calculateMonthlyBill({
      kwh: 300,
      voltage: "low",
      season: "summer",
      welfareDiscount: "basicLivingMedical",
    });
    expect(basicSummer.welfareDiscountAmount).toBe(20_000);
  });

  it("사용량이 0kWh일 때 valid=false와 0원을 반환한다", () => {
    const r = calculateMonthlyBill({ kwh: 0, voltage: "low", season: "other" });
    expect(r.valid).toBe(false);
    expect(r.totalBill).toBe(0);
  });
});

describe("calculateSingleAppliance — 기존 사용량에 얹었을 때 누진세 추가 요금", () => {
  it("기존 350kWh 가구(저압·기타)에 전기히터 1,500W 4시간×30일(180kWh)을 추가하면 2단계→3단계로 상승한다", () => {
    const r = calculateSingleAppliance({
      watts: 1_500,
      hoursPerDay: 4,
      daysPerMonth: 30,
      baseKwh: 350,
      voltage: "low",
      season: "winter",
    });
    expect(r.valid).toBe(true);
    expect(r.monthlyKwh).toBe(180);
    expect(r.combinedKwh).toBe(530);
    expect(r.baseBill.tier).toBe(2);
    expect(r.combinedBill.tier).toBe(3);
    expect(r.tierJumped).toBe(true);
    expect(r.addedMonthlyCost).toBe(r.combinedBill.totalBill - r.baseBill.totalBill);
    // 3단계 진입 + 기본요금 5,700원 점프로 인해 추가분 kWh당 실질 단가가 3단계 단가보다 훨씬 높아짐
    expect(r.marginalUnitPrice).toBeGreaterThan(320);
  });

  it("기존 사용량이 0kWh(단독)일 때보다 기존 400kWh(3단계 경계)에 얹을 때 추가 요금이 더 크다", () => {
    const solo = calculateSingleAppliance({
      watts: 900,
      hoursPerDay: 8,
      daysPerMonth: 30,
      baseKwh: 0,
      voltage: "high",
      season: "summer",
    });
    const heavy = calculateSingleAppliance({
      watts: 900,
      hoursPerDay: 8,
      daysPerMonth: 30,
      baseKwh: 400,
      voltage: "high",
      season: "summer",
    });
    expect(solo.monthlyKwh).toBe(216);
    expect(heavy.monthlyKwh).toBe(216);
    expect(heavy.addedMonthlyCost).toBeGreaterThan(solo.addedMonthlyCost);
  });
});

describe("calculateMultiAppliances — 여러 가전 합산 및 비중 배분", () => {
  it("여러 가전의 총 전력량과 비중(%) 합계가 일치한다", () => {
    const r = calculateMultiAppliances({
      baseKwh: 200,
      voltage: "high",
      season: "summer",
      items: [
        { id: "1", name: "스탠드 에어컨", watts: 900, hoursPerDay: 8, daysPerMonth: 30, count: 1 },
        { id: "2", name: "제습기", watts: 300, hoursPerDay: 6, daysPerMonth: 30, count: 1 },
        { id: "3", name: "선풍기", watts: 40, hoursPerDay: 10, daysPerMonth: 30, count: 2 },
      ],
    });
    expect(r.valid).toBe(true);
    // 216 + 54 + 24 = 294kWh
    expect(r.appliancesTotalKwh).toBe(294);
    expect(r.combinedKwh).toBe(494);
    expect(r.combinedBill.tier).toBe(3); // 하계 450kWh 초과 → 3단계
    expect(r.tierJumped).toBe(true);
    const pctSum = r.items.reduce((s, it) => s + it.sharePct, 0);
    expect(pctSum).toBeCloseTo(100, 0);
  });
});
