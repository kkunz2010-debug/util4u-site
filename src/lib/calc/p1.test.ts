import { describe, expect, it } from "vitest";
import { parseYMD } from "@/lib/date";
import { bmi, brokerageFee, monthlyRentBase, percent, pyeongToSqm, sqmToPyeong, textStats } from "./life";
import { deposit, installment, interestTax, loanSchedule, vatFromSupply, vatFromTotal } from "./money";
import { annualLeave, hourlyPay, insuranceBoth, severancePay } from "./work";

const d = (s: string) => parseYMD(s)!;

describe("시급·주휴수당", () => {
  it("2027 최저임금 주 40시간 → 월 209시간, 2,236,300원 (최저임금위 발표값)", () => {
    const r = hourlyPay(10_700, 40);
    expect(r.holidayHours).toBe(8);
    expect(r.monthlyHours).toBe(209);
    expect(r.monthly).toBe(2_236_300);
  });
  it("주 20시간 → 주휴 4시간, 주 15시간 미만은 주휴 없음", () => {
    expect(hourlyPay(10_700, 20).holidayHours).toBe(4);
    expect(hourlyPay(10_700, 14).holidayHours).toBe(0);
    expect(hourlyPay(10_700, 50).holidayHours).toBe(8);
  });
});

describe("퇴직금", () => {
  it("2년 근무, 3개월 임금 900만 원", () => {
    const r = severancePay({ start: d("2024-01-01"), end: d("2026-01-01"), wages3m: 9_000_000, annualBonus: 0, annualLeavePay: 0 });
    expect(r.serviceDays).toBe(731);
    expect(r.periodDays).toBe(92);
    expect(r.severance).toBe(Math.floor((9_000_000 / 92) * 30 * 731 / 365));
  });
  it("통상임금이 평균임금보다 높으면 통상임금 적용 (월 300만 원 → 1일 114,832원)", () => {
    const r = severancePay({ start: d("2025-01-01"), end: d("2026-01-01"), wages3m: 9_000_000, annualBonus: 0, annualLeavePay: 0, monthlyOrdinary: 3_000_000 });
    expect(Math.floor(r.ordinaryDailyWage)).toBe(114_832);
    expect(r.severance).toBe(3_444_976);
    const low = severancePay({ start: d("2025-01-01"), end: d("2026-01-01"), wages3m: 9_000_000, annualBonus: 0, annualLeavePay: 0, monthlyOrdinary: 1_000_000 });
    expect(low.appliedDailyWage).toBe(low.averageDailyWage);
  });
  it("1년 미만이면 대상 아님", () => {
    expect(severancePay({ start: d("2025-06-01"), end: d("2026-05-31"), wages3m: 9_000_000, annualBonus: 0, annualLeavePay: 0 }).eligible).toBe(false);
    expect(severancePay({ start: d("2025-06-01"), end: d("2026-06-01"), wages3m: 9_000_000, annualBonus: 0, annualLeavePay: 0 }).eligible).toBe(true);
  });
});

describe("연차", () => {
  it("1년 미만은 개근한 달마다 1일", () => {
    expect(annualLeave(d("2025-03-01"), d("2026-01-15")).days).toBe(10);
    expect(annualLeave(d("2025-03-01"), d("2026-02-28")).days).toBe(11);
  });
  it("1년 15일, 3년차부터 2년마다 1일, 최대 25일", () => {
    expect(annualLeave(d("2025-03-01"), d("2026-03-01")).days).toBe(15);
    expect(annualLeave(d("2023-03-01"), d("2026-03-01")).days).toBe(16);
    expect(annualLeave(d("2021-03-01"), d("2026-03-01")).days).toBe(17);
    expect(annualLeave(d("2000-03-01"), d("2026-03-01")).days).toBe(25);
  });
});

describe("4대보험 사업주 부담", () => {
  it("150인 미만, 산재 평균 1.47%", () => {
    const r = insuranceBoth(3_000_000, "2027-01-01");
    expect(r.employer.pension).toBe(150_000);
    expect(r.employer.stability).toBe(7_500);
    expect(r.employer.accident).toBe(44_100);
    expect(r.employer.employment).toBe(27_000);
  });
});

describe("부가세", () => {
  it("양방향", () => {
    expect(vatFromSupply(100_000)).toEqual({ supply: 100_000, vat: 10_000, total: 110_000 });
    expect(vatFromTotal(110_000)).toEqual({ supply: 100_000, vat: 10_000, total: 110_000 });
    expect(vatFromTotal(55_555)).toEqual({ supply: 50_505, vat: 5_050, total: 55_555 });
  });
});

describe("대출", () => {
  it("원리금균등: 1억, 연 4%, 30년 → 월 약 477,415원", () => {
    const r = loanSchedule(100_000_000, 0.04, 360, "equal-payment");
    expect(r.rows[0].interest).toBe(333_333);
    expect(Math.abs(r.firstPayment - 477_415)).toBeLessThanOrEqual(1);
    expect(r.rows.reduce((s, x) => s + x.principal, 0)).toBe(100_000_000);
    expect(r.rows.at(-1)!.balance).toBe(0);
  });
  it("원금균등·만기일시", () => {
    const a = loanSchedule(12_000_000, 0.06, 12, "equal-principal");
    expect(a.rows[0]).toMatchObject({ principal: 1_000_000, interest: 60_000 });
    const b = loanSchedule(12_000_000, 0.06, 12, "bullet");
    expect(b.totalInterest).toBe(720_000);
    expect(b.rows.at(-1)!.principal).toBe(12_000_000);
  });
});

describe("예적금", () => {
  it("이자소득세 15.4% (소득세·지방세 각각 10원 미만 절사)", () => {
    expect(interestTax(300_000, "normal")).toBe(46_200);
  });
  it("예금 단리 1,000만 원 3% 1년", () => {
    expect(deposit(10_000_000, 0.03, 12, false, "normal")).toMatchObject({ interest: 300_000, net: 253_800 });
  });
  it("적금 단리 월 10만 원 3% 12개월", () => {
    expect(installment(100_000, 0.03, 12, "normal")).toMatchObject({ principal: 1_200_000, interest: 19_500, tax: 3_000, net: 16_500 });
  });
});

describe("중개보수", () => {
  it("매매", () => {
    expect(brokerageFee("sale", 500_000_000, false).fee).toBe(2_000_000);
    expect(brokerageFee("sale", 100_000_000, false).fee).toBe(500_000);
    expect(brokerageFee("sale", 30_000_000, false).fee).toBe(180_000);
    expect(brokerageFee("sale", 1_000_000_000, true).total).toBe(5_500_000);
  });
  it("임대차 한도·월세 환산", () => {
    expect(brokerageFee("lease", 80_000_000, false).fee).toBe(300_000);
    expect(monthlyRentBase(10_000_000, 500_000)).toBe(60_000_000);
    expect(monthlyRentBase(5_000_000, 300_000)).toBe(26_000_000);
  });
});

describe("생활", () => {
  it("BMI", () => {
    expect(bmi(170, 65)).toMatchObject({ bmi: 22.5, level: "정상", normalMin: 53.5, normalMax: 66.2 });
    expect(bmi(170, 75)!.level).toBe("1단계 비만");
  });
  it("평수", () => {
    expect(sqmToPyeong(84).toFixed(2)).toBe("25.41");
    expect(pyeongToSqm(1).toFixed(4)).toBe("3.3058");
  });
  it("퍼센트", () => {
    expect(percent.of(200, 15)).toBe(30);
    expect(percent.change(100, 120)).toBeCloseTo(20);
    expect(percent.ratio(30, 200)).toBe(15);
  });
  it("글자 수", () => {
    expect(textStats("안녕 hi\n")).toEqual({ withSpaces: 6, withoutSpaces: 4, words: 2, lines: 2, bytesUtf8: 10, bytesKorean2: 8 });
  });
});
