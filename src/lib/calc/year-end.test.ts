import { describe, expect, it } from "vitest";
import {
  EMPTY_YEAR_END, cardDeduction, childCredit, debitToLimit, donationCredit, earnedIncomeCredit, earnedIncomeDeduction,
  hometownCredit, incomeTax, medicalCredit, pensionAccountCredit, rentCredit, yearEndTax,
} from "./year-end";

const card = { gross: 40_000_000, credit: 0, debit: 0, market: 0, transit: 0, culture: 0, children: 0 };

describe("근로소득공제·세율 (소득세법 제47·55·59조)", () => {
  it("구간 경계값", () => {
    expect(earnedIncomeDeduction(3_000_000)).toBe(2_100_000);
    expect(earnedIncomeDeduction(15_000_000)).toBe(7_500_000);
    expect(earnedIncomeDeduction(45_000_000)).toBe(12_000_000);
    expect(earnedIncomeDeduction(100_000_000)).toBe(14_750_000);
    expect(earnedIncomeDeduction(500_000_000)).toBe(20_000_000);
    expect(incomeTax(14_000_000)).toBe(840_000);
    expect(incomeTax(50_000_000)).toBe(6_240_000);
    expect(incomeTax(88_000_000)).toBe(15_360_000);
    expect(incomeTax(1_000_000_000)).toBe(384_060_000);
  });
  it("근로소득세액공제 한도", () => {
    expect(earnedIncomeCredit(1_000_000, 30_000_000)).toBe(550_000);
    expect(earnedIncomeCredit(9_000_000, 33_000_000)).toBe(740_000);
    expect(earnedIncomeCredit(9_000_000, 38_000_000)).toBe(700_000);
    expect(earnedIncomeCredit(9_000_000, 50_000_000)).toBe(660_000);
    expect(earnedIncomeCredit(9_000_000, 80_000_000)).toBe(500_000);
    expect(earnedIncomeCredit(90_000_000, 200_000_000)).toBe(200_000);
  });
  it("자녀세액공제", () => {
    expect([0, 1, 2, 3, 4].map(childCredit)).toEqual([0, 250_000, 550_000, 950_000, 1_350_000]);
  });
});

describe("신용카드 소득공제 (조특법 제126조의2)", () => {
  it("총급여 25% 이하면 0원", () => {
    expect(cardDeduction({ ...card, credit: 10_000_000 }).deduction).toBe(0);
  });
  it("25%는 신용카드부터 채운다", () => {
    // 기준 1,000만. 신용 1,200만 중 200만×15% + 체크 500만×30% = 180만
    expect(cardDeduction({ ...card, credit: 12_000_000, debit: 5_000_000 }).deduction).toBe(1_800_000);
    // 신용 600만이면 체크 400만까지 문턱에 쓰임 → 체크 600만×30%
    expect(cardDeduction({ ...card, credit: 6_000_000, debit: 10_000_000 }).deduction).toBe(1_800_000);
    // 신용·체크로 부족하면 전통시장에서 빠진다 → (500만−100만)×40%
    expect(cardDeduction({ ...card, credit: 6_000_000, debit: 3_000_000, market: 5_000_000 }).deduction).toBe(1_600_000);
  });
  it("기본한도는 자녀 수로 늘고, 전통시장·대중교통·문화비는 추가 한도", () => {
    const big = { ...card, credit: 10_000_000, debit: 20_000_000 };
    expect([0, 1, 2, 3].map((children) => cardDeduction({ ...big, children }).deduction)).toEqual([3_000_000, 3_500_000, 4_000_000, 4_000_000]);
    const r = cardDeduction({ ...big, transit: 1_000_000, culture: 1_000_000 });
    expect([r.basic, r.extra, r.deduction]).toEqual([3_000_000, 700_000, 3_700_000]);
    expect(cardDeduction({ ...big, market: 20_000_000 }).extra).toBe(3_000_000);
  });
  it("총급여 7천만 원 초과: 한도 250/275/300, 추가 200, 문화비 제외", () => {
    const hi = { ...card, gross: 80_000_000, credit: 20_000_000, debit: 20_000_000, market: 10_000_000, culture: 5_000_000 };
    const r = cardDeduction(hi);
    expect([r.basic, r.extra]).toEqual([2_500_000, 2_000_000]);
    expect(r.total).toBe(50_000_000);
    expect(cardDeduction({ ...hi, children: 1 }).basic).toBe(2_750_000);
    expect(cardDeduction({ ...hi, children: 2 }).basic).toBe(3_000_000);
  });
  it("한도까지 더 쓸 금액", () => {
    expect(debitToLimit({ ...card, credit: 10_000_000 })).toBe(10_000_000);
    expect(debitToLimit({ ...card, credit: 10_000_000, debit: 10_000_000 })).toBe(0);
    expect(debitToLimit({ ...card, credit: 4_000_000 })).toBe(16_000_000);
  });
});

describe("월세 세액공제 (조특법 제95조의2)", () => {
  it("총급여별 17%·15%·대상 아님, 연 1,000만 원 한도", () => {
    expect(rentCredit(55_000_000, 6_000_000).credit).toBe(1_020_000);
    expect(rentCredit(55_000_001, 6_000_000).credit).toBe(900_000);
    expect(rentCredit(40_000_000, 12_000_000).credit).toBe(1_700_000);
    expect(rentCredit(80_000_001, 6_000_000)).toMatchObject({ eligible: false, credit: 0 });
  });
  it("주소가 다른 배우자는 합계 1,000만 원에서 남은 금액만", () => {
    expect(rentCredit(40_000_000, 6_000_000, 7_200_000).base).toBe(2_800_000);
    expect(rentCredit(40_000_000, 6_000_000, 12_000_000).base).toBe(0);
  });
});

describe("특별세액공제", () => {
  it("의료비: 총급여 3%를 일반 → 본인 등 → 난임 순서로 뺀다", () => {
    expect(medicalCredit(50_000_000, 0, 2_000_000, 0)).toBe(75_000);
    expect(medicalCredit(50_000_000, 1_000_000, 2_000_000, 0)).toBe(225_000);
    expect(medicalCredit(50_000_000, 10_000_000, 0, 0)).toBe(1_050_000);
    expect(medicalCredit(50_000_000, 0, 1_000_000, 1_500_000)).toBe(300_000);
  });
  it("기부금·고향사랑·연금계좌", () => {
    expect(donationCredit(12_000_000)).toBe(2_100_000);
    expect(hometownCredit(100_000)).toBe(90_909);
    expect(hometownCredit(200_000)).toBe(130_909);
    expect(hometownCredit(300_000)).toBe(145_909);
    expect(pensionAccountCredit(55_000_000, 9_000_000, 0)).toBe(900_000);
    expect(pensionAccountCredit(60_000_000, 6_000_000, 5_000_000)).toBe(1_080_000);
  });
});

describe("연말정산 전체", () => {
  it("총급여 5,000만 원, 본인만 — 손계산과 일치", () => {
    const r = yearEndTax({ ...EMPTY_YEAR_END, gross: 50_000_000, paidTax: 3_000_000 });
    expect(r.income).toBe(37_750_000);
    // 국민연금 197,880×12, 건강 149,790 + 장기 19,680 + 고용 37,490 = 206,960×12
    expect(r.taxBase).toBe(37_750_000 - 1_500_000 - 2_374_560 - 2_483_520);
    expect(r.computedTax).toBe(3_448_788);
    expect(r.finalTax).toBe(2_788_788);
    expect(r.refundIncome).toBe(211_210);
    expect(r.refundLocal).toBe(21_120);
  });
  it("공제가 많아도 환급은 낸 세금을 넘지 않는다", () => {
    const r = yearEndTax({ ...EMPTY_YEAR_END, gross: 24_000_000, rent: 10_000_000, pensionSavings: 6_000_000, paidTax: 200_000 });
    expect(r.finalTax).toBe(0);
    expect(r.refund).toBe(220_000);
  });
  it("표준세액공제가 유리하면 자동으로 고른다", () => {
    // 과세표준 6% 구간에서는 보험료 공제(약 99만×6%)보다 13만 원이 유리
    const r = yearEndTax({ ...EMPTY_YEAR_END, gross: 20_000_000 });
    expect(r.usedStandard).toBe(true);
    expect(r.credits.find((c) => c.label === "표준세액공제")?.amount).toBe(130_000);
  });
  it("주택자금: 전세대출+청약 400만 원, 주담대 이자까지 조건별 한도, 종합한도 2,500만 원", () => {
    const of = (o: object) => yearEndTax({ ...EMPTY_YEAR_END, gross: 70_000_000, ...o }).incomeDeductions.find((x) => x.label.startsWith("주택"))?.amount;
    expect(of({ rentLoan: 20_000_000, subscription: 3_000_000 })).toBe(4_000_000);
    expect(of({ mortgageInterest: 10_000_000, mortgageLimit: 8_000_000 })).toBe(8_000_000);
    const r = yearEndTax({ ...EMPTY_YEAR_END, gross: 70_000_000, mortgageInterest: 30_000_000, kids: 2, card: { credit: 0, debit: 40_000_000, market: 10_000_000, transit: 0, culture: 0 } });
    const sum = r.incomeDeductions.filter((x) => /주택|신용카드/.test(x.label)).reduce((s, x) => s + x.amount, 0);
    expect(sum).toBe(25_000_000);
  });
  it("매달 뗀 세금을 비우면 간이세액표로 추정", () => {
    const r = yearEndTax({ ...EMPTY_YEAR_END, gross: 40_000_000 });
    expect(r.paidEstimated).toBe(true);
    expect(r.paidTax).toBeGreaterThan(0);
  });
});
