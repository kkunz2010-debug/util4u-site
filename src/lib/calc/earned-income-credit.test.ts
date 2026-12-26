import { describe, expect, it } from "vitest";
import { earnedIncomeCredit } from "./earned-income-credit";

describe("earnedIncomeCredit — 2026년 귀속 근로장려금", () => {
  it("단독가구 평탄구간(400만~900만 미만)은 최대 165만 원을 받는다", () => {
    const r = earnedIncomeCredit({ year: 2026, household: "single", earnedIncome: 6_000_000, assets: 50_000_000 });
    expect(r.eitc.eligible).toBe(true);
    expect(r.eitc.phase).toBe("plateau");
    expect(r.eitc.finalAmount).toBe(1_650_000);
    expect(r.ctc.eligible).toBe(false);
    expect(r.totalFinal).toBe(1_650_000);
  });

  it("단독가구 점증·점감·상한 경계값이 정확하다", () => {
    // 점증: 200만 × 165/400 = 825,000원
    const inc = earnedIncomeCredit({ year: 2026, household: "single", earnedIncome: 2_000_000, assets: 0 });
    expect(inc.eitc.phase).toBe("increasing");
    expect(inc.eitc.finalAmount).toBe(825_000);

    // 점감: 1,550만 → 165만 - (650만/1,300만)×165만 = 825,000원
    const dec = earnedIncomeCredit({ year: 2026, household: "single", earnedIncome: 15_500_000, assets: 0 });
    expect(dec.eitc.phase).toBe("decreasing");
    expect(dec.eitc.finalAmount).toBe(825_000);

    // 상한 2,200만 원 이상 제외
    const over = earnedIncomeCredit({ year: 2026, household: "single", earnedIncome: 22_000_000, assets: 0 });
    expect(over.eitc.eligible).toBe(false);
    expect(over.eitc.finalAmount).toBe(0);
  });

  it("홑벌이·맞벌이 평탄구간과 최대 지급액이 정확하다", () => {
    const singleEarner = earnedIncomeCredit({ year: 2026, household: "singleEarner", earnedIncome: 10_000_000, assets: 0 });
    expect(singleEarner.eitc.phase).toBe("plateau");
    expect(singleEarner.eitc.finalAmount).toBe(2_850_000);

    const dualEarner = earnedIncomeCredit({ year: 2026, household: "dualEarner", earnedIncome: 15_000_000, assets: 0 });
    expect(dualEarner.eitc.phase).toBe("plateau");
    expect(dualEarner.eitc.finalAmount).toBe(3_300_000);
  });

  it("맞벌이 가구가 합산 600만 원 미만이면 안내 플래그와 함께 미충족 처리한다", () => {
    const r = earnedIncomeCredit({ year: 2026, household: "dualEarner", earnedIncome: 5_000_000, assets: 0 });
    expect(r.dualEarnerUnderMin).toBe(true);
    expect(r.eitc.eligible).toBe(false);
    expect(r.eitc.finalAmount).toBe(0);
  });
});

describe("earnedIncomeCredit — 2027년 귀속 근로장려금 (2026년 12월 개정)", () => {
  it("2027년 귀속 최대지급액과 상향된 소득 기준이 반영된다", () => {
    // 단독 180만, 상한 2,600만 미만 (2,400만 원도 수급 가능)
    const sMax = earnedIncomeCredit({ year: 2027, household: "single", earnedIncome: 7_000_000, assets: 0 });
    expect(sMax.eitc.finalAmount).toBe(1_800_000);

    const s24 = earnedIncomeCredit({ year: 2027, household: "single", earnedIncome: 24_000_000, assets: 0 });
    expect(s24.eitc.eligible).toBe(true);
    expect(s24.eitc.finalAmount).toBe(211_000); // 180만 - (1500/1700)*180만 = 211,764 → 211,000

    // 홑벌이 310만, 상한 3,700만 미만
    const seMax = earnedIncomeCredit({ year: 2027, household: "singleEarner", earnedIncome: 12_000_000, assets: 0 });
    expect(seMax.eitc.finalAmount).toBe(3_100_000);

    // 맞벌이 360만, 평탄구간 1,800만 미만으로 확대 (1,750만 원도 최대 360만 원)
    const de175 = earnedIncomeCredit({ year: 2027, household: "dualEarner", earnedIncome: 17_500_000, assets: 0 });
    expect(de175.eitc.phase).toBe("plateau");
    expect(de175.eitc.finalAmount).toBe(3_600_000);

    // 맞벌이 상한 5,200만 원 이상 제외
    const deOver = earnedIncomeCredit({ year: 2027, household: "dualEarner", earnedIncome: 52_000_000, assets: 0 });
    expect(deOver.eitc.eligible).toBe(false);
  });
});

describe("earnedIncomeCredit — 자녀장려금 및 감액·소액 기준", () => {
  it("홑벌이·맞벌이 자녀장려금 평탄·점감 구간이 정확하다", () => {
    // 홑벌이 2,000만, 자녀 2명 → 자녀당 100만 = 200만
    const r1 = earnedIncomeCredit({ year: 2026, household: "singleEarner", earnedIncome: 20_000_000, childrenCount: 2, assets: 100_000_000 });
    expect(r1.ctc.eligible).toBe(true);
    expect(r1.ctc.phase).toBe("plateau");
    expect(r1.ctc.finalAmount).toBe(2_000_000);

    // 홑벌이 4,550만 (근로장려금 제외, 자녀장려금 점감 정확히 절반: 2,100만 + 2,450만 = 75만/명)
    const r2 = earnedIncomeCredit({ year: 2026, household: "singleEarner", earnedIncome: 45_500_000, childrenCount: 2, assets: 100_000_000 });
    expect(r2.eitc.eligible).toBe(false);
    expect(r2.ctc.eligible).toBe(true);
    expect(r2.ctc.perChildAmount).toBe(750_000);
    expect(r2.ctc.finalAmount).toBe(1_500_000);

    // 맞벌이 4,750만 (2,500만 + 2,250만 = 정확히 절반 → 75만/명)
    const r3 = earnedIncomeCredit({ year: 2026, household: "dualEarner", earnedIncome: 47_500_000, childrenCount: 1, assets: 0 });
    expect(r3.ctc.perChildAmount).toBe(750_000);
    expect(r3.ctc.finalAmount).toBe(750_000);

    // 총소득 7,000만 원 이상 자녀장려금 제외
    const r4 = earnedIncomeCredit({ year: 2026, household: "dualEarner", earnedIncome: 70_000_000, childrenCount: 2, assets: 0 });
    expect(r4.ctc.eligible).toBe(false);
    expect(r4.ctc.finalAmount).toBe(0);
  });

  it("재산 1억 7,000만 원 이상은 50% 감액, 2억 4,000만 원 이상은 제외된다", () => {
    const half = earnedIncomeCredit({ year: 2026, household: "single", earnedIncome: 6_000_000, assets: 170_000_000 });
    expect(half.assetStatus).toBe("half");
    expect(half.eitc.finalAmount).toBe(825_000);

    const over = earnedIncomeCredit({ year: 2026, household: "single", earnedIncome: 6_000_000, assets: 240_000_000 });
    expect(over.assetStatus).toBe("ineligible");
    expect(over.eitc.eligible).toBe(false);
    expect(over.totalFinal).toBe(0);
  });

  it("기한 후 신청 5% 감액과 자녀세액공제 중복 차감이 반영된다", () => {
    const r = earnedIncomeCredit({
      year: 2026,
      household: "singleEarner",
      earnedIncome: 10_000_000,
      childrenCount: 2,
      assets: 100_000_000,
      isLateApplication: true,
      childTaxCreditUsed: 550_000,
    });
    // EITC: 2,850,000 × 0.95 = 2,707,500
    expect(r.eitc.finalAmount).toBe(2_707_500);
    // CTC: 2,000,000 × 0.95 = 1,900,000 - 550,000 = 1,350,000
    expect(r.ctc.afterLate).toBe(1_900_000);
    expect(r.ctc.childTaxCreditDeducted).toBe(550_000);
    expect(r.ctc.finalAmount).toBe(1_350_000);
    expect(r.totalFinal).toBe(4_057_500);
  });

  it("기타소득 합산으로 총소득 상한을 넘기면 자격 미달 처리된다", () => {
    const r = earnedIncomeCredit({
      year: 2026,
      household: "single",
      earnedIncome: 18_000_000,
      otherIncome: 5_000_000, // 합계 2,300만 >= 2,200만
      assets: 0,
    });
    expect(r.totalIncome).toBe(23_000_000);
    expect(r.eitc.eligible).toBe(false);
    expect(r.eitc.finalAmount).toBe(0);
  });

  it("소액 기준: 1만 5,000원 미만 부지급, 점증 10만 원·점감 3만 원 하한을 지킨다", () => {
    // 2026 단독 30,000원 × 165/400 = 12,375원 (< 15,000 → 부지급)
    const tiny = earnedIncomeCredit({ year: 2026, household: "single", earnedIncome: 30_000, assets: 0 });
    expect(tiny.eitc.eligible).toBe(false);
    expect(tiny.eitc.finalAmount).toBe(0);

    // 2026 단독 100,000원 × 165/400 = 41,250원 (15,000 이상 100,000 미만 점증 → 100,000원)
    const incFloor = earnedIncomeCredit({ year: 2026, household: "single", earnedIncome: 100_000, assets: 0 });
    expect(incFloor.eitc.eligible).toBe(true);
    expect(incFloor.eitc.finalAmount).toBe(100_000);

    // 2026 단독 21,850,000원 → 165만 - (1285/1300)*165만 = 19,038원 (15,000 이상 30,000 미만 점감 → 30,000원)
    const decFloor = earnedIncomeCredit({ year: 2026, household: "single", earnedIncome: 21_850_000, assets: 0 });
    expect(decFloor.eitc.eligible).toBe(true);
    expect(decFloor.eitc.finalAmount).toBe(30_000);
  });
});
