import { describe, expect, it } from "vitest";
import { MINIMUM_WAGE, MONTHLY_HOURS_40 } from "@/data/rates/minimum-wage";
import { ordinaryWage } from "./ordinary-wage";

describe("통상임금 및 연장·야간·휴일수당 계산 (근로기준법 제56조·제11조, 시행령 제6조)", () => {
  it("월 통상임금 300만 원(기본급 250만 + 고정수당 50만), 209시간, 5인 이상 사업장", () => {
    const r = ordinaryWage({
      mode: "monthly",
      baseMonthly: 2_500_000,
      fixedAllowance: 500_000,
      monthlyHours: MONTHLY_HOURS_40,
      dailyHours: 8,
      workplaceSize: "5plus",
      overtimeHours: 10,
      nightHours: 4,
      holidayWithin8Hours: 8,
      holidayOver8Hours: 2,
      year: 2026,
    });
    expect(r.effectiveMonthly).toBe(3_000_000);
    expect(r.hourlyWage).toBe(14_354);
    expect(r.dailyWage).toBe(114_832);
    expect(r.overtimePay).toBe(215_311);
    expect(r.nightPay).toBe(28_708);
    expect(r.holidayWithin8Pay).toBe(172_248);
    expect(r.holidayOver8Pay).toBe(57_416);
    expect(r.totalExtraPay).toBe(473_683);
    expect(r.isBelowMinWage).toBe(false);
  });

  it("평일 야간 연장근로 중복 가산 (2.0배) 및 휴일 10시간 중 야간 2시간 중복 가산 (2.5배)", () => {
    // 월 2,090,000원 ÷ 209시간 = 정확히 통상시급 10,000원
    const nightOvertime = ordinaryWage({
      mode: "monthly",
      baseMonthly: 2_090_000,
      monthlyHours: 209,
      workplaceSize: "5plus",
      overtimeHours: 2,
      nightHours: 2,
      year: 2026,
    });
    expect(nightOvertime.hourlyWage).toBe(10_000);
    expect(nightOvertime.overtimePay).toBe(30_000);
    expect(nightOvertime.nightPay).toBe(10_000);
    expect(nightOvertime.totalExtraPay).toBe(40_000);
    expect(nightOvertime.unitRates.overtimeNight).toBe(20_000);

    const holidayNight = ordinaryWage({
      mode: "monthly",
      baseMonthly: 2_090_000,
      monthlyHours: 209,
      workplaceSize: "5plus",
      holidayWithin8Hours: 8,
      holidayOver8Hours: 2,
      nightHours: 2,
      year: 2026,
    });
    expect(holidayNight.holidayWithin8Pay).toBe(120_000);
    expect(holidayNight.holidayOver8Pay).toBe(40_000);
    expect(holidayNight.nightPay).toBe(10_000);
    expect(holidayNight.totalExtraPay).toBe(170_000);
    expect(holidayNight.unitRates.holidayOver8Night).toBe(25_000);
  });

  it("연간 정기상여금 합산 (대법원 2024 전원합의체 판결 반영)", () => {
    const r = ordinaryWage({
      mode: "monthly",
      baseMonthly: 3_000_000,
      annualRegularBonus: 6_000_000,
      monthlyHours: 209,
      dailyHours: 8,
      overtimeHours: 5,
      year: 2026,
    });
    expect(r.monthlyBonus).toBe(500_000);
    expect(r.effectiveMonthly).toBe(3_500_000);
    expect(r.hourlyWage).toBe(16_746);
    expect(r.dailyWage).toBe(133_971);
    expect(r.overtimePay).toBe(125_598);
  });

  it("5인 미만 사업장은 가산수당 미적용 (연장·휴일 1.0배, 야간 가산 0원)", () => {
    const r = ordinaryWage({
      mode: "monthly",
      baseMonthly: 2_090_000,
      monthlyHours: 209,
      workplaceSize: "under5",
      overtimeHours: 10,
      nightHours: 4,
      holidayWithin8Hours: 6,
      holidayOver8Hours: 2,
      year: 2026,
    });
    expect(r.overtimePay).toBe(100_000);
    expect(r.nightPay).toBe(0);
    expect(r.holidayWithin8Pay).toBe(60_000);
    expect(r.holidayOver8Pay).toBe(20_000);
    expect(r.totalExtraPay).toBe(180_000);
    expect(r.unitRates.overtimeNight).toBe(10_000);
    expect(r.unitRates.holidayOver8Night).toBe(10_000);
  });

  it("시급 직접 입력 및 2026·2027년 최저임금 비교", () => {
    const ok2027 = ordinaryWage({
      mode: "hourly",
      baseMonthly: 0,
      hourlyOrdinary: MINIMUM_WAGE[2027],
      dailyHours: 8,
      overtimeHours: 4,
      year: 2027,
    });
    expect(ok2027.hourlyWage).toBe(10_700);
    expect(ok2027.dailyWage).toBe(85_600);
    expect(ok2027.overtimePay).toBe(64_200);
    expect(ok2027.isBelowMinWage).toBe(false);

    const low = ordinaryWage({
      mode: "monthly",
      baseMonthly: 2_000_000,
      monthlyHours: 209,
      year: 2026,
    });
    expect(low.isBelowMinWage).toBe(true);
    expect(low.minWage).toBe(MINIMUM_WAGE[2026]);
  });

  it("0 및 음수 입력 방어", () => {
    const r = ordinaryWage({
      mode: "monthly",
      baseMonthly: -100_000,
      fixedAllowance: -50_000,
      annualRegularBonus: -10_000,
      monthlyHours: 0,
      overtimeHours: -3,
      nightHours: -2,
    });
    expect(r.hourlyWage).toBe(0);
    expect(r.dailyWage).toBe(0);
    expect(r.totalExtraPay).toBe(0);
    expect(r.isBelowMinWage).toBe(false);
  });
});
