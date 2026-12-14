import { describe, expect, it } from "vitest";
import { ageCut, carAge, carTax, type CarTaxInput } from "./car-tax";

const base: CarTaxInput = { kind: "car", cc: 2000, loadKg: 0, taxYear: 2027, regYear: 2026, regHalf: 1 };

describe("자동차세 (지방세법 제127조)", () => {
  it("배기량 구간 경계: 전체 배기량에 곱한다", () => {
    const t = (cc: number) => carTax({ ...base, cc }).tax;
    expect([1000, 1600, 2000].map(t)).toEqual([80_000, 224_000, 400_000]);
    expect(t(1001)).toBe(140_140);
    expect(t(1601)).toBe(320_200);
    expect(carTax(base).total).toBe(520_000);
  });
  it("차령: 상반기·하반기 등록 (시행령 제122조)", () => {
    expect([carAge(2027, 2021, 1, 1), carAge(2027, 2021, 1, 2)]).toEqual([7, 7]);
    expect([carAge(2027, 2021, 2, 1), carAge(2027, 2021, 2, 2)]).toEqual([6, 7]);
    expect([1, 2, 3, 4, 11, 12, 20].map(ageCut)).toEqual([0, 0, 0.05, 0.1, 0.45, 0.5, 0.5]);
  });
  it("하반기 등록차는 기분마다 경감률이 다르다", () => {
    const r = carTax({ ...base, regYear: 2025, regHalf: 2 });
    expect([r.first.cut, r.second.cut]).toEqual([0, 0.05]);
    expect([r.first.tax, r.second.tax]).toEqual([200_000, 190_000]);
  });
  it("정액 세율: 전기차만 교육세, 승합·화물은 교육세 없음", () => {
    expect(carTax({ ...base, kind: "electric", regYear: 2015 }).total).toBe(130_000);
    expect(carTax({ ...base, kind: "van" })).toMatchObject({ total: 65_000, edu: 0 });
    expect(carTax({ ...base, kind: "truck", loadKg: 1000 }).total).toBe(28_500);
    expect(carTax({ ...base, kind: "truck", loadKg: 5000 }).total).toBe(79_500);
  });
});

describe("연납 공제 (지방세법 제128조 제3항, 시행령 제125조 제6항)", () => {
  it("2,000cc 새 차 손계산: 400,000 × 334/365 × 5% = 18,301", () => {
    const p = carTax(base).prepay;
    expect(p.map((x) => x.discount)).toEqual([18_300, 15_060, 10_000, 5_000]);
    expect(p[0]).toMatchObject({ saved: 23_790, yearTotal: 496_210 });
  });
  it("부산시 안내 비율(약 4.6 / 3.8 / 2.5 / 1.3%)과 일치", () => {
    const r = carTax(base);
    expect(r.prepay.map((x) => ((x.discount / r.tax) * 100).toFixed(1))).toEqual(["4.6", "3.8", "2.5", "1.3"]);
  });
  it("6월·9월은 하반기 세액만 기준", () => {
    const r = carTax({ ...base, regYear: 2025, regHalf: 2 });
    expect(r.prepay[2].discount).toBe(9_500);
    expect(r.prepay[3].discount).toBe(4_750);
  });
});
