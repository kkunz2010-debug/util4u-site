import { describe, expect, it } from "vitest";
import {
  accountScoreByMonths,
  calcAccountFromDates,
  calcHomelessFromDates,
  dependentsScore,
  diffFullMonths,
  homelessScoreByMonths,
  housingScoreDetailed,
  housingScoreQuick,
  spouseAccountBonusByMonths,
} from "./housing-score";

describe("청약 가점 기본 점수표 (주택공급에 관한 규칙 별표 1)", () => {
  it("84점 만점 조합 (무주택 15년+ 32점 · 부양가족 6명+ 35점 · 통장 15년+ 17점)", () => {
    const r = housingScoreQuick({
      homelessBandId: 16,
      dependents: 6,
      accountBandId: 17,
      spouseAccountBand: "none",
    });
    expect(r.homelessScore).toBe(32);
    expect(r.dependentsScore).toBe(35);
    expect(r.accountTotalScore).toBe(17);
    expect(r.totalScore).toBe(84);
  });

  it("최저점 조합 (만 30세 미만 미혼 · 부양가족 0명 · 통장 미가입 = 5점)", () => {
    const r = housingScoreQuick({
      homelessBandId: 0,
      dependents: 0,
      accountBandId: 0,
      spouseAccountBand: "none",
    });
    expect(r.homelessScore).toBe(0);
    expect(r.dependentsScore).toBe(5);
    expect(r.accountTotalScore).toBe(0);
    expect(r.totalScore).toBe(5);
  });

  it("무주택기간 경계값 (1년 미만 2점, 1년 4점, 14년 11개월 30점, 15년 32점)", () => {
    expect(homelessScoreByMonths(null).points).toBe(0);
    expect(homelessScoreByMonths(0).points).toBe(2);
    expect(homelessScoreByMonths(11).points).toBe(2);
    expect(homelessScoreByMonths(12).points).toBe(4);
    expect(homelessScoreByMonths(179).points).toBe(30);
    expect(homelessScoreByMonths(180).points).toBe(32);
    expect(homelessScoreByMonths(240).points).toBe(32);
  });

  it("부양가족 수 경계값 (0명 5점 ~ 6명 이상 35점 상한)", () => {
    expect(dependentsScore(0).points).toBe(5);
    expect(dependentsScore(1).points).toBe(10);
    expect(dependentsScore(3).points).toBe(20);
    expect(dependentsScore(6).points).toBe(35);
    expect(dependentsScore(8).points).toBe(35);
  });

  it("청약통장 가입기간 경계값 (6개월 미만 1점, 6~12개월 2점, 1년 3점, 15년 17점)", () => {
    expect(accountScoreByMonths(null).points).toBe(0);
    expect(accountScoreByMonths(0).points).toBe(1);
    expect(accountScoreByMonths(5).points).toBe(1);
    expect(accountScoreByMonths(6).points).toBe(2);
    expect(accountScoreByMonths(11).points).toBe(2);
    expect(accountScoreByMonths(12).points).toBe(3);
    expect(accountScoreByMonths(179).points).toBe(16);
    expect(accountScoreByMonths(180).points).toBe(17);
  });

  it("배우자 통장 합산 (1년 미만 +1, 1~2년 +2, 2년 이상 +3) 및 17점 상한 적용", () => {
    expect(spouseAccountBonusByMonths(null).points).toBe(0);
    expect(spouseAccountBonusByMonths(0).points).toBe(1);
    expect(spouseAccountBonusByMonths(11).points).toBe(1);
    expect(spouseAccountBonusByMonths(12).points).toBe(2);
    expect(spouseAccountBonusByMonths(23).points).toBe(2);
    expect(spouseAccountBonusByMonths(24).points).toBe(3);
    expect(spouseAccountBonusByMonths(120).points).toBe(3);

    // 본인 14년 이상(16점) + 배우자 2년 이상(3점) → 합계 17점 상한, 실제 가산 +1점
    const capped = housingScoreQuick({
      homelessBandId: 10,
      dependents: 2,
      accountBandId: 16,
      spouseAccountBand: "2yPlus",
    });
    expect(capped.selfAccountScore).toBe(16);
    expect(capped.rawSpouseBonus).toBe(3);
    expect(capped.appliedSpouseBonus).toBe(1);
    expect(capped.accountTotalScore).toBe(17);
    expect(capped.accountCappedByMax).toBe(true);
  });
});

describe("날짜 정밀 계산 (무주택 기산일 · 미성년자 5년/2년 부칙)", () => {
  it("만 개월 수 경계 (1년 하루 전 11개월, 1년 당일 12개월)", () => {
    expect(diffFullMonths({ y: 2025, m: 3, d: 10 }, { y: 2026, m: 3, d: 9 })).toBe(11);
    expect(diffFullMonths({ y: 2025, m: 3, d: 10 }, { y: 2026, m: 3, d: 10 })).toBe(12);
  });

  it("만 30세 미만 미혼은 무주택기간 0점, 만 30세 이전 혼인자는 혼인신고일부터 기산", () => {
    const noticeDate = { y: 2026, m: 12, d: 28 };
    const birthDate = { y: 1998, m: 5, d: 1 }; // 공고일 기준 만 28세

    const single = calcHomelessFromDates({
      noticeDate,
      birthDate,
      married: false,
      currentlyOwns: false,
      hadHousingBefore: false,
    });
    expect(single.points).toBe(0);

    const marriedEarly = calcHomelessFromDates({
      noticeDate,
      birthDate,
      married: true,
      marriageDate: { y: 2024, m: 10, d: 1 }, // 2년 2개월
      currentlyOwns: false,
      hadHousingBefore: false,
    });
    expect(marriedEarly.months).toBe(26);
    expect(marriedEarly.points).toBe(6);
  });

  it("만 30세 이후 혼인 시 만 30세 기산, 주택 처분일이 더 늦으면 처분일부터 기산", () => {
    const noticeDate = { y: 2026, m: 12, d: 28 };
    const birthDate = { y: 1990, m: 6, d: 1 }; // 만 30세 = 2020-06-01

    const marriedAfter30 = calcHomelessFromDates({
      noticeDate,
      birthDate,
      married: true,
      marriageDate: { y: 2023, m: 1, d: 1 },
      currentlyOwns: false,
      hadHousingBefore: false,
    });
    expect(marriedAfter30.startDate).toEqual({ y: 2020, m: 6, d: 1 });
    expect(marriedAfter30.months).toBe(78); // 6년 6개월 → 14점
    expect(marriedAfter30.points).toBe(14);

    const soldLater = calcHomelessFromDates({
      noticeDate,
      birthDate,
      married: true,
      marriageDate: { y: 2018, m: 1, d: 1 },
      currentlyOwns: false,
      hadHousingBefore: true,
      disposalDate: { y: 2024, m: 6, d: 1 }, // 2년 6개월 → 6점
    });
    expect(soldLater.startDate).toEqual({ y: 2024, m: 6, d: 1 });
    expect(soldLater.points).toBe(6);
  });

  it("미성년자 통장 가입기간 부칙: 2023-12-31 이전 성년자는 최대 2년, 2024년 이후 미성년 기간 있으면 합산 최대 5년", () => {
    const noticeDate = { y: 2026, m: 12, d: 28 };

    // 2000-06-01생 (2019-06-01 성년), 2010-06-01 가입: 미성년 9년 → 최대 2년 + 성년 7년 6개월 = 9년 6개월(114개월 → 11점)
    const oldMinor = calcAccountFromDates(
      { y: 2010, m: 6, d: 1 },
      noticeDate,
      { y: 2000, m: 6, d: 1 },
    );
    expect(oldMinor.minorCapped).toBe(true);
    expect(oldMinor.recognizedMonths).toBe(114);
    expect(oldMinor.points).toBe(11);

    // 2006-06-01생 (2025-06-01 성년), 2018-06-01 가입:
    // 2024-01-01 전 미성년 5년 7개월 → 24개월 인정 + 2024-01-01~2025-06-01 17개월 = 미성년 41개월 + 성년 18개월 = 59개월(4년 11개월 → 6점)
    const newMinor = calcAccountFromDates(
      { y: 2018, m: 6, d: 1 },
      noticeDate,
      { y: 2006, m: 6, d: 1 },
    );
    expect(newMinor.minorCapped).toBe(true);
    expect(newMinor.recognizedMonths).toBe(59);
    expect(newMinor.points).toBe(6);
  });

  it("날짜 정밀 계산 통합 시나리오 (기혼 · 자녀 1명 · 배우자 통장 3년)", () => {
    const res = housingScoreDetailed({
      noticeDate: { y: 2026, m: 12, d: 28 },
      birthDate: { y: 1990, m: 3, d: 15 }, // 만 30세 2020-03-15 (6년 9개월 → 14점)
      married: true,
      marriageDate: { y: 2021, m: 5, d: 1 },
      currentlyOwns: false,
      hadHousingBefore: false,
      childrenCount: 1, // 배우자 1 + 자녀 1 = 2명 (15점)
      parentsCount: 0,
      selfJoinDate: { y: 2016, m: 6, d: 1 }, // 10년 6개월 → 12점
      spouseJoinDate: { y: 2023, m: 6, d: 1 }, // 3년 6개월 → +3점
    });
    expect(res.homelessScore).toBe(14);
    expect(res.dependentsCount).toBe(2);
    expect(res.dependentsScore).toBe(15);
    expect(res.selfAccountScore).toBe(12);
    expect(res.appliedSpouseBonus).toBe(3);
    expect(res.accountTotalScore).toBe(15);
    expect(res.totalScore).toBe(44);
  });
});
