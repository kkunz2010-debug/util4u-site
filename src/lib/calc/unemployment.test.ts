import { describe, expect, it } from "vitest";
import { benefitDaysFor, buildPaymentSchedule, unemploymentBenefit } from "./unemployment";

describe("소정급여일수 (고용보험법 별표 1)", () => {
  it("50세 미만 구간별 소정급여일수를 정확히 반환한다", () => {
    expect(benefitDaysFor("under50", "under1")).toBe(120);
    expect(benefitDaysFor("under50", "1to3")).toBe(150);
    expect(benefitDaysFor("under50", "3to5")).toBe(180);
    expect(benefitDaysFor("under50", "5to10")).toBe(210);
    expect(benefitDaysFor("under50", "10plus")).toBe(240);
  });

  it("50세 이상 및 장애인 구간별 소정급여일수를 정확히 반환한다", () => {
    expect(benefitDaysFor("50plusOrDisabled", "under1")).toBe(120);
    expect(benefitDaysFor("50plusOrDisabled", "1to3")).toBe(180);
    expect(benefitDaysFor("50plusOrDisabled", "3to5")).toBe(210);
    expect(benefitDaysFor("50plusOrDisabled", "5to10")).toBe(240);
    expect(benefitDaysFor("50plusOrDisabled", "10plus")).toBe(270);
  });
});

describe("실업급여 계산 (2026년 기준)", () => {
  it("고임금 근로자는 1일 상한액 68,100원이 적용된다", () => {
    const r = unemploymentBenefit({
      year: 2026,
      ageGroup: "under50",
      tenure: "3to5",
      monthlyWage: 4_000_000,
      periodDays: 90,
      dailyHours: 8,
    });
    expect(r.averageDailyWage).toBe(133_333);
    expect(r.rawDailyBenefit).toBe(80_000);
    expect(r.upperDaily).toBe(68_100);
    expect(r.lowerDaily).toBe(66_048);
    expect(r.dailyBenefit).toBe(68_100);
    expect(r.capStatus).toBe("upper");
    expect(r.benefitDays).toBe(180);
    expect(r.totalBenefit).toBe(68_100 * 180);
    expect(r.monthly30).toBe(2_043_000);
  });

  it("저임금 8시간 근로자는 2026년 하한액 66,048원이 적용된다", () => {
    const r = unemploymentBenefit({
      year: 2026,
      ageGroup: "under50",
      tenure: "1to3",
      monthlyWage: 2_500_000,
      periodDays: 90,
      dailyHours: 8,
    });
    expect(r.averageDailyWage).toBe(83_333);
    expect(r.rawDailyBenefit).toBe(50_000);
    expect(r.dailyBenefit).toBe(66_048);
    expect(r.capStatus).toBe("lower");
    expect(r.monthly30).toBe(1_981_440);
    expect(r.totalBenefit).toBe(66_048 * 150);
  });

  it("상·하한 사이 구간(월 335만 원, 90일)은 평균임금의 60%가 그대로 적용된다", () => {
    // 3,350,000 * 3 / 90 = 111,666.666... → * 0.6 = 67,000원 (66,048 < 67,000 < 68,100)
    const r = unemploymentBenefit({
      year: 2026,
      ageGroup: "under50",
      tenure: "1to3",
      monthlyWage: 3_350_000,
      periodDays: 90,
      dailyHours: 8,
    });
    expect(r.rawDailyBenefit).toBe(67_000);
    expect(r.dailyBenefit).toBe(67_000);
    expect(r.capStatus).toBe("normal");
  });

  it("상여금과 연차수당은 최근 1년 총액의 3/12만 3개월 임금에 합산된다", () => {
    const r = unemploymentBenefit({
      year: 2026,
      ageGroup: "under50",
      tenure: "1to3",
      monthlyWage: 3_000_000,
      annualBonus: 4_000_000,
      annualLeavePay: 800_000,
      periodDays: 90,
      dailyHours: 8,
    });
    // 3개월 9,000,000 + 상여 1,000,000 + 연차 200,000 = 10,200,000 / 90 = 113,333.33 -> 60% = 68,000
    expect(r.wages3mIncluded).toBe(10_200_000);
    expect(r.averageDailyWage).toBe(113_333);
    expect(r.rawDailyBenefit).toBe(68_000);
    expect(r.dailyBenefit).toBe(68_000);
    expect(r.capStatus).toBe("normal");
  });

  it("통상임금이 평균임금보다 높으면 통상임금을 기초일액으로 적용한다 (법 제45조 제2항)", () => {
    // 평균임금: 월 250만 (83,333원), 통상임금: 월 292.6만 ÷ 209 × 8 = 112,000원 → 60% = 67,200원
    const r = unemploymentBenefit({
      year: 2026,
      ageGroup: "under50",
      tenure: "1to3",
      monthlyWage: 2_500_000,
      monthlyOrdinary: 2_926_000,
      periodDays: 90,
      dailyHours: 8,
    });
    expect(r.usedOrdinary).toBe(true);
    expect(r.ordinaryDailyWage).toBe(112_000);
    expect(r.dailyBenefit).toBe(67_200);
    expect(r.capStatus).toBe("normal");
  });

  it("단시간 근로자(1일 4시간·2시간)는 실제 소정근로시간에 비례해 하한액을 산정한다", () => {
    const r4 = unemploymentBenefit({
      year: 2026,
      ageGroup: "under50",
      tenure: "under1",
      monthlyWage: 1_200_000,
      dailyHours: 4,
    });
    expect(r4.lowerDaily).toBe(33_024); // 10,320 * 0.8 * 4
    expect(r4.dailyBenefit).toBe(33_024);

    // 2023-12-01 개정 이후 3시간 이하 4시간 간주 규정 폐지 → 2시간 그대로 비례
    const r2 = unemploymentBenefit({
      year: 2026,
      ageGroup: "under50",
      tenure: "under1",
      monthlyWage: 600_000,
      dailyHours: 2,
    });
    expect(r2.lowerDaily).toBe(16_512); // 10,320 * 0.8 * 2
    expect(r2.dailyBenefit).toBe(16_512);
  });

  it("1일 소정근로시간이 8시간을 초과해도 하한액 산정에는 8시간까지만 반영한다", () => {
    const r = unemploymentBenefit({
      year: 2026,
      ageGroup: "under50",
      tenure: "under1",
      monthlyWage: 2_000_000,
      dailyHours: 10,
    });
    expect(r.appliedDailyHours).toBe(8);
    expect(r.lowerDaily).toBe(66_048);
  });
});

describe("실업급여 계산 (2027년 기준)", () => {
  it("2027년 8시간 근로자는 하한액 68,480원이 현행 상한액(68,100원)보다 높아 68,480원이 우선 적용된다", () => {
    const high = unemploymentBenefit({
      year: 2027,
      ageGroup: "50plusOrDisabled",
      tenure: "10plus",
      monthlyWage: 5_000_000,
      dailyHours: 8,
    });
    expect(high.lowerDaily).toBe(68_480); // 10,700 * 0.8 * 8
    expect(high.upperDaily).toBe(68_100);
    expect(high.dailyBenefit).toBe(68_480);
    expect(high.capStatus).toBe("lower_override_upper");
    expect(high.benefitDays).toBe(270);
    expect(high.totalBenefit).toBe(68_480 * 270);
    expect(high.monthly30).toBe(2_054_400);
    expect(high.upperPendingRevision).toBe(true);

    const low = unemploymentBenefit({
      year: 2027,
      ageGroup: "under50",
      tenure: "under1",
      monthlyWage: 2_300_000,
      dailyHours: 8,
    });
    expect(low.dailyBenefit).toBe(68_480);
    expect(low.capStatus).toBe("lower");
  });

  it("2027년 단시간 근로자(1일 6시간)는 하한액 51,360원~상한액 68,100원 구간이 정상 작동한다", () => {
    const r = unemploymentBenefit({
      year: 2027,
      ageGroup: "under50",
      tenure: "1to3",
      monthlyWage: 3_000_000,
      periodDays: 90,
      dailyHours: 6,
    });
    // 평균임금 100,000 * 0.6 = 60,000 (51,360 < 60,000 < 68,100)
    expect(r.lowerDaily).toBe(51_360);
    expect(r.dailyBenefit).toBe(60_000);
    expect(r.capStatus).toBe("normal");
  });
});

describe("회차별 실업인정 지급 일정", () => {
  it("1차 8일분, 이후 28일 단위, 마지막 회차 잔여일수의 합이 소정급여일수와 일치한다", () => {
    for (const days of [120, 150, 180, 210, 240, 270]) {
      const rounds = buildPaymentSchedule(68_100, days);
      expect(rounds[0].days).toBe(8);
      expect(rounds.at(-1)?.cumulativeDays).toBe(days);
      expect(rounds.at(-1)?.cumulativeAmount).toBe(68_100 * days);
      const sumDays = rounds.reduce((acc, x) => acc + x.days, 0);
      expect(sumDays).toBe(days);
    }
  });

  it("급여가 0원이면 지급 일정은 빈 배열이고 총액은 0원이다", () => {
    const r = unemploymentBenefit({
      year: 2026,
      ageGroup: "under50",
      tenure: "under1",
      monthlyWage: 0,
      dailyHours: 8,
    });
    expect(r.dailyBenefit).toBe(0);
    expect(r.totalBenefit).toBe(0);
    expect(r.schedule).toEqual([]);
  });
});
