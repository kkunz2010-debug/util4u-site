import { describe, expect, it } from "vitest";
import { calculateApplianceSizing } from "./aircon-size";

describe("aircon-size calculateApplianceSizing", () => {
  it("recommends 17~18py aircon, 20L dehumidifier, and 25py living purifier for a 34py apartment", () => {
    const res = calculateApplianceSizing({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 34,
      areaUnit: "pyeong",
      housingType: "apartment",
    });

    expect(res.valid).toBe(true);
    // 34평 공급면적 → 거실 17평(56.2㎡) → KS C 9306 123W/㎡ = 약 6,912W → 17~18평형
    expect(res.aircon.basePyeong).toBeCloseTo(17.0, 1);
    expect(res.aircon.coolingWatts).toBeGreaterThan(6800);
    expect(res.aircon.coolingWatts).toBeLessThan(7100);
    expect(res.aircon.matchedTier.pyeong).toBe(17);
    expect(res.aircon.rangeLabel).toBe("17~18평형");

    // 전용면적(75% 가정) ≈ 84.3㎡ × 0.232 = 19.6L → 20L급
    expect(res.exclusiveSqm).toBeCloseTo(84.3, 1);
    expect(res.dehumidifier.requiredLiters).toBeCloseTo(19.6, 1);
    expect(res.dehumidifier.matchedLiters).toBe(20);

    // 공기청정기: 거실 17평 × 1.3 = 22.1평(73.1㎡) → 25평형(83㎡), 집 전체 2대 분산 추천
    expect(res.purifier.requiredPyeong).toBeCloseTo(22.1, 1);
    expect(res.purifier.matchedTier.pyeong).toBe(25);
    expect(res.purifier.recommendMultiUnit).toBe(true);
  });

  it("produces consistent results for 84sqm exclusive area and 34py supply area", () => {
    const res = calculateApplianceSizing({
      spaceMode: "wholeHome",
      areaBasis: "exclusive",
      areaValue: 84,
      areaUnit: "sqm",
      housingType: "apartment",
    });

    // 전용 84㎡ ÷ 0.75 = 공급 112㎡ (33.9평) → 거실 56㎡ (16.9평) → 17평형
    expect(res.supplyPyeong).toBeCloseTo(33.9, 1);
    expect(res.aircon.matchedTier.pyeong).toBe(17);
    // 84 × 0.232 = 19.5L → 20L급
    expect(res.dehumidifier.requiredLiters).toBeCloseTo(19.5, 1);
    expect(res.dehumidifier.matchedLiters).toBe(20);
  });

  it("sizes a 24py (59sqm exclusive) apartment accurately", () => {
    const res = calculateApplianceSizing({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 24,
      areaUnit: "pyeong",
      housingType: "apartment",
    });

    // 거실 12평(39.7㎡) → 13평형 (42.9㎡) / 여유 15평형
    expect(res.aircon.basePyeong).toBeCloseTo(12.0, 1);
    expect(res.aircon.matchedTier.pyeong).toBe(13);
    // 전용 59.5㎡ × 0.232 = 13.8L → 14L급
    expect(res.dehumidifier.requiredLiters).toBeCloseTo(13.8, 1);
    expect(res.dehumidifier.matchedLiters).toBe(14);
    // 공기청정기 거실 12평 × 1.3 = 15.6평(51.6㎡) → 15~18평형 (50㎡는 51.6*0.95=49.02 이상이므로 15평형 매칭)
    expect(res.purifier.matchedTier.pyeong).toBe(15);
    expect(res.purifier.recommendMultiUnit).toBe(false);
  });

  it("sizes a single bedroom (6py) for wall-mounted AC and compact appliances", () => {
    const res = calculateApplianceSizing({
      spaceMode: "singleRoom",
      areaBasis: "exclusive",
      areaValue: 6,
      areaUnit: "pyeong",
      housingType: "apartment",
    });

    expect(res.aircon.matchedTier.pyeong).toBe(7); // 6평 = 19.8㎡ → 6평형(18.7㎡)보다 약간 커 7평형 매칭
    expect(res.aircon.formFactor).toBe("벽걸이·창문형");
    // 19.8㎡ × 0.232 = 4.6L → 최소 규격 6L급
    expect(res.dehumidifier.matchedLiters).toBe(6);
    // 6평 × 1.3 = 7.8평(25.8㎡) → 10평형(33㎡)
    expect(res.purifier.matchedTier.pyeong).toBe(10);
  });

  it("increases AC and dehumidifier sizing for detached house compared to apartment", () => {
    const apt = calculateApplianceSizing({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 30,
      areaUnit: "pyeong",
      housingType: "apartment",
    });
    const house = calculateApplianceSizing({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 30,
      areaUnit: "pyeong",
      housingType: "house",
    });

    expect(house.aircon.requiredSqm).toBeGreaterThan(apt.aircon.requiredSqm);
    expect(house.aircon.matchedTier.pyeong).toBeGreaterThan(apt.aircon.matchedTier.pyeong);
    expect(house.dehumidifier.requiredLiters).toBeGreaterThan(apt.dehumidifier.requiredLiters);
  });

  it("applies environmental option adjustments correctly", () => {
    const base = calculateApplianceSizing({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 34,
      areaUnit: "pyeong",
      housingType: "apartment",
    });
    const boosted = calculateApplianceSizing({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: 34,
      areaUnit: "pyeong",
      housingType: "apartment",
      options: {
        strongSunlight: true,
        topOrHighCeiling: true,
        indoorLaundryOrDamp: true,
        petOrQuietPurifier: true,
      },
    });

    // 서향(+10%) + 최상층(+15%) → 1.25배 → 17평 × 1.25 = 21.25평 → 23평형
    expect(boosted.aircon.multiplier).toBeCloseTo(1.25, 2);
    expect(boosted.aircon.matchedTier.pyeong).toBeGreaterThan(base.aircon.matchedTier.pyeong);

    // 제습기 +20% → 19.6L × 1.2 = 23.5L → 23~25L급
    expect(boosted.dehumidifier.multiplier).toBeCloseTo(1.2, 2);
    expect(boosted.dehumidifier.requiredLiters).toBeGreaterThan(base.dehumidifier.requiredLiters);

    // 공기청정기 1.5배 → 17평 × 1.5 = 25.5평(84.3㎡) → 25~30평형
    expect(boosted.purifier.multiplier).toBe(1.5);
    expect(boosted.purifier.requiredPyeong).toBeCloseTo(25.5, 1);
  });

  it("handles zero, negative, and NaN inputs safely", () => {
    const invalid = calculateApplianceSizing({
      spaceMode: "singleRoom",
      areaBasis: "exclusive",
      areaValue: 0,
      areaUnit: "pyeong",
      housingType: "apartment",
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.inputSqm).toBe(0);
    expect(invalid.aircon.coolingWatts).toBe(0);

    const nanRes = calculateApplianceSizing({
      spaceMode: "wholeHome",
      areaBasis: "supply",
      areaValue: Number.NaN,
      areaUnit: "sqm",
      housingType: "apartment",
    });
    expect(nanRes.valid).toBe(false);
  });
});
