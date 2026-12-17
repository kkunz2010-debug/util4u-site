import { describe, expect, it } from "vitest";
import { MINIMUM_WAGE, MONTHLY_HOURS_40 } from "@/data/rates/minimum-wage";
import { parseYMD } from "@/lib/date";
import { annualLeavePay, annualLeaveUnusedByDate } from "./annual-leave-pay";

const d = (s: string) => parseYMD(s)!;

describe("연차수당 계산 (근로기준법 제60조, 시행령 제6조)", () => {
  it("월 통상임금 300만 원, 주 40시간(209시간), 1일 8시간, 미사용 5일", () => {
    const r = annualLeavePay({
      mode: "monthly",
      monthlyOrdinary: 3_000_000,
      monthlyHours: MONTHLY_HOURS_40,
      dailyHours: 8,
      unusedDays: 5,
      year: 2026,
    });
    expect(r.hourlyWage).toBe(14_354);
    expect(r.dailyWage).toBe(114_832);
    expect(r.totalPay).toBe(574_162);
    expect(r.isBelowMinWage).toBe(false);
  });

  it("연간 정기상여금 합산 (월 환산 50만 원 추가)", () => {
    const r = annualLeavePay({
      mode: "monthly",
      monthlyOrdinary: 3_000_000,
      annualRegularBonus: 6_000_000,
      monthlyHours: 209,
      dailyHours: 8,
      unusedDays: 5,
      year: 2026,
    });
    expect(r.monthlyBonus).toBe(500_000);
    expect(r.effectiveMonthly).toBe(3_500_000);
    expect(r.hourlyWage).toBe(16_746);
    expect(r.dailyWage).toBe(133_971);
    expect(r.totalPay).toBe(669_856);
  });

  it("시급 직접 입력 및 반차(0.5일) 계산", () => {
    const r = annualLeavePay({
      mode: "hourly",
      monthlyOrdinary: 0,
      hourlyOrdinary: 15_000,
      dailyHours: 8,
      unusedDays: 3.5,
      year: 2026,
    });
    expect(r.hourlyWage).toBe(15_000);
    expect(r.dailyWage).toBe(120_000);
    expect(r.totalPay).toBe(420_000);
  });

  it("2026·2027년 최저임금 비교 및 미달 감지", () => {
    const ok2026 = annualLeavePay({
      mode: "hourly",
      monthlyOrdinary: 0,
      hourlyOrdinary: MINIMUM_WAGE[2026],
      dailyHours: 8,
      unusedDays: 11,
      year: 2026,
    });
    expect(ok2026.isBelowMinWage).toBe(false);
    expect(ok2026.totalPay).toBe(908_160);

    const ok2027 = annualLeavePay({
      mode: "monthly",
      monthlyOrdinary: MINIMUM_WAGE[2027] * 209,
      monthlyHours: 209,
      dailyHours: 8,
      unusedDays: 15,
      year: 2027,
    });
    expect(ok2027.isBelowMinWage).toBe(false);
    expect(ok2027.hourlyWage).toBe(10_700);
    expect(ok2027.dailyWage).toBe(85_600);
    expect(ok2027.totalPay).toBe(1_284_000);

    const low = annualLeavePay({
      mode: "monthly",
      monthlyOrdinary: 2_000_000,
      monthlyHours: 209,
      dailyHours: 8,
      unusedDays: 5,
      year: 2026,
    });
    expect(low.isBelowMinWage).toBe(true);
    expect(low.minWage).toBe(10_320);
    expect(low.minDailyWage).toBe(82_560);
    expect(low.minTotalPay).toBe(412_800);
  });

  it("입사일 기준 발생 연차에서 사용 일수 차감", () => {
    const u1 = annualLeaveUnusedByDate(d("2025-01-01"), d("2026-06-01"), 4.5);
    expect(u1.accruedDays).toBe(15);
    expect(u1.unusedDays).toBe(10.5);

    const u2 = annualLeaveUnusedByDate(d("2026-01-01"), d("2026-08-15"), 2);
    expect(u2.accruedDays).toBe(7);
    expect(u2.unusedDays).toBe(5);

    const over = annualLeaveUnusedByDate(d("2026-01-01"), d("2026-04-01"), 10);
    expect(over.unusedDays).toBe(0);
  });

  it("0 또는 음수 입력 방어", () => {
    const r = annualLeavePay({
      mode: "monthly",
      monthlyOrdinary: 0,
      monthlyHours: 0,
      dailyHours: 8,
      unusedDays: -2,
      year: 2026,
    });
    expect(r.hourlyWage).toBe(0);
    expect(r.dailyWage).toBe(0);
    expect(r.totalPay).toBe(0);
    expect(r.isBelowMinWage).toBe(false);
  });
});
