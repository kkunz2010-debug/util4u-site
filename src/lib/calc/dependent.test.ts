import { describe, expect, it } from "vitest";
import { checkDependent, dependentIncome, pensionIncome, type DependentInput } from "./dependent";

const base: DependentInput = { relation: "parent", birthYear: 1960, disabled: false, living: "together", supporting: false, takenByOther: false, gross: 0, pension: 0, other: 0 };
const ok = (o: Partial<DependentInput>) => checkDependent({ ...base, ...o }).ok;

describe("소득 요건 (소득세법 제50조)", () => {
  it("연금소득공제: 국세청 안내 5,166,667원이면 소득금액 100만 원", () => {
    expect(pensionIncome(3_500_000)).toBe(0);
    expect(pensionIncome(7_000_000)).toBe(2_100_000);
    expect(pensionIncome(14_000_000)).toBe(7_700_000);
    expect(pensionIncome(50_000_000)).toBe(41_000_000);
    expect(pensionIncome(5_166_667)).toBe(1_000_000);
    expect(ok({ pension: 5_166_667 })).toBe(true);
    expect(ok({ pension: 5_166_670 })).toBe(false);
  });
  it("근로소득만 있으면 총급여 500만 원, 섞이면 소득금액 100만 원", () => {
    expect(ok({ gross: 5_000_000 })).toBe(true);
    expect(ok({ gross: 5_000_001 })).toBe(false);
    expect(dependentIncome({ gross: 5_000_000, pension: 0, other: 1 }).ok).toBe(false);
    expect(dependentIncome({ gross: 3_000_000, pension: 0, other: 100_000 })).toMatchObject({ total: 1_000_000, ok: true });
    expect(ok({ other: 1_000_001 })).toBe(false);
  });
});

describe("나이·생계 요건 (소득세법 제50·53조)", () => {
  it("출생연도 경계", () => {
    expect([1966, 1967].map((birthYear) => ok({ birthYear }))).toEqual([true, false]);
    expect([2005, 2006].map((birthYear) => ok({ relation: "child", birthYear }))).toEqual([false, true]);
    expect([1966, 1967, 2005, 2006].map((birthYear) => ok({ relation: "sibling", birthYear }))).toEqual([true, false, false, true]);
    expect(ok({ relation: "spouse", birthYear: 1990 })).toBe(true);
    expect(ok({ birthYear: 1990, disabled: true })).toBe(true);
  });
  it("별거", () => {
    expect(ok({ living: "apart" })).toBe(false);
    expect(ok({ living: "apart", supporting: true })).toBe(true);
    expect(ok({ relation: "sibling", birthYear: 2008, living: "apart", supporting: true })).toBe(false);
    expect(ok({ relation: "sibling", birthYear: 2008, living: "away" })).toBe(true);
    expect(ok({ relation: "child", birthYear: 2010, living: "apart" })).toBe(true);
  });
  it("추가공제와 자녀세액공제", () => {
    expect(checkDependent({ ...base, birthYear: 1956, disabled: true }).total).toBe(4_500_000);
    expect(checkDependent({ ...base, birthYear: 1957 }).total).toBe(1_500_000);
    expect([2016, 2017].map((birthYear) => checkDependent({ ...base, relation: "child", birthYear }).childCredit)).toEqual([true, false]);
  });
  it("기본공제가 안 될 때 남는 공제", () => {
    const of = (o: Partial<DependentInput>) => checkDependent({ ...base, ...o }).others.length;
    expect(of({ relation: "child", birthYear: 2003 })).toBe(4);
    expect(of({ relation: "sibling", birthYear: 2003 })).toBe(3);
    expect(of({ other: 5_000_000 })).toBe(1);
    expect(of({ takenByOther: true })).toBe(0);
  });
});
