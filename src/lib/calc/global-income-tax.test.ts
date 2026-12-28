import { describe, expect, it } from "vitest";
import {
  DEFAULT_GLOBAL_TAX_INPUT,
  bookkeepingCredit,
  calcSimpleExpense,
  globalIncomeTax,
  globalPensionCredit,
  yellowUmbrellaCap,
  yellowUmbrellaDeduction,
} from "./global-income-tax";
import { incomeTax } from "./year-end";

describe("종합소득세 기본세율 8단계 경계 검증 (소득세법 제55조)", () => {
  it("각 과세표준 경계값이 산출세액 공식과 정확히 일치한다", () => {
    expect(incomeTax(14_000_000)).toBe(840_000);
    expect(incomeTax(50_000_000)).toBe(6_240_000);
    expect(incomeTax(88_000_000)).toBe(15_360_000);
    expect(incomeTax(150_000_000)).toBe(37_060_000);
    expect(incomeTax(300_000_000)).toBe(94_060_000);
    expect(incomeTax(500_000_000)).toBe(174_060_000);
    expect(incomeTax(1_000_000_000)).toBe(384_060_000);
    // 15억: 384,060,000 + 500,000,000 * 0.45 = 609,060,000
    expect(incomeTax(1_500_000_000)).toBe(609_060_000);
  });
});

describe("단순경비율 4,000만 원 기본율·초과율 분할 계산", () => {
  it("940909 기타자영업: 4,000만 원 이하는 64.1%, 초과분은 49.7% 적용", () => {
    // 3,000만 원 → 19,230,000원
    expect(calcSimpleExpense(30_000_000, 0.641, 0.497)).toBe(19_230_000);
    // 5,000만 원 → 4,000만 * 64.1% (25,640,000) + 1,000만 * 49.7% (4,970,000) = 30,610,000원
    expect(calcSimpleExpense(50_000_000, 0.641, 0.497)).toBe(30_610_000);
  });
});

describe("노란우산공제 소득공제 한도 (조세특례제한법 제86조의3)", () => {
  it("사업소득금액 4단계 한도(600만·500만·400만·200만)를 정확히 적용한다", () => {
    expect(yellowUmbrellaCap(35_000_000)).toBe(6_000_000);
    expect(yellowUmbrellaCap(40_000_000)).toBe(6_000_000);
    expect(yellowUmbrellaCap(50_000_000)).toBe(5_000_000);
    expect(yellowUmbrellaCap(60_000_000)).toBe(5_000_000);
    expect(yellowUmbrellaCap(80_000_000)).toBe(4_000_000);
    expect(yellowUmbrellaCap(100_000_000)).toBe(4_000_000);
    expect(yellowUmbrellaCap(120_000_000)).toBe(2_000_000);
  });

  it("납입액·구간 한도·사업소득금액 중 가장 작은 금액을 공제한다", () => {
    expect(yellowUmbrellaDeduction(35_000_000, 7_000_000)).toBe(6_000_000);
    expect(yellowUmbrellaDeduction(35_000_000, 3_600_000)).toBe(3_600_000);
    expect(yellowUmbrellaDeduction(4_000_000, 6_000_000)).toBe(4_000_000);
  });
});

describe("종합소득세 연금계좌 및 기장 세액공제", () => {
  it("종합소득금액 4,500만 원 이하는 15%, 초과는 12%로 계산한다", () => {
    // 연금저축 600만 + IRP 300만 = 900만 한도
    expect(globalPensionCredit(45_000_000, 6_000_000, 3_000_000)).toBe(1_350_000);
    expect(globalPensionCredit(45_000_001, 6_000_000, 3_000_000)).toBe(1_080_000);
    // 연금저축만 800만 납입해도 600만 한도 적용
    expect(globalPensionCredit(30_000_000, 8_000_000, 0)).toBe(900_000);
  });

  it("기장세액공제는 사업소득 비율에 산출세액 20%를 적용하고 100만 원을 한도로 한다", () => {
    expect(bookkeepingCredit(3_000_000, 30_000_000, 30_000_000, true)).toBe(600_000);
    expect(bookkeepingCredit(8_000_000, 80_000_000, 80_000_000, true)).toBe(1_000_000);
    expect(bookkeepingCredit(4_000_000, 20_000_000, 40_000_000, true)).toBe(400_000);
    expect(bookkeepingCredit(4_000_000, 20_000_000, 40_000_000, false)).toBe(0);
  });
});

describe("종합소득세 통합 계산 및 3.3% vs 2.2% 비교", () => {
  it("프리랜서(940909) 연 3,600만 원 단순경비율·본인 1명 기준 환급액을 정확히 계산한다", () => {
    const r = globalIncomeTax({
      ...DEFAULT_GLOBAL_TAX_INPUT,
      mode: "simpleRate",
      grossRevenue: 36_000_000,
      presetCode: "940909",
      dependents: 1,
      standardCredit: "business",
      eFiling: true,
      prepaidMode: "auto33",
    });
    // 필요경비: 36,000,000 * 0.641 = 23,076,000
    expect(r.expense).toBe(23_076_000);
    // 사업소득금액: 12,924,000
    expect(r.businessIncome).toBe(12_924_000);
    // 과세표준: 12,924,000 - 1,500,000 = 11,424,000 (6% 구간)
    expect(r.taxBase).toBe(11_424_000);
    expect(r.marginalRate).toBe(0.06);
    // 산출세액: 11,424,000 * 0.06 = 685,440
    expect(r.computedTax).toBe(685_440);
    // 세액공제: 표준 70,000 + 전자신고 20,000 = 90,000
    expect(r.totalCredit).toBe(90_000);
    // 결정세액: 595,440 / 지방소득세: 59,540 / 총 654,980
    expect(r.finalIncomeTax).toBe(595_440);
    expect(r.localIncomeTax).toBe(59_540);
    expect(r.totalFinalTax).toBe(654_980);
    // 기납부(3.3%): 소득세 1,080,000 + 지방소득세 108,000 = 1,188,000
    expect(r.paidIncomeTax).toBe(1_080_000);
    expect(r.paidLocalTax).toBe(108_000);
    // 환급(음수): 595,440 - 1,080,000 = -484,560 / 지방 -48,460 / 총 -533,020
    expect(r.payableIncomeTax).toBe(-484_560);
    expect(r.payableLocalTax).toBe(-48_460);
    expect(r.totalPayable).toBe(-533_020);
  });

  it("2026년(3.3%)과 2027년(2.2%) 원천징수 비교 시 최종 결정세액은 동일하고 정산액만 1.1% 차이난다", () => {
    const r33 = globalIncomeTax({ ...DEFAULT_GLOBAL_TAX_INPUT, grossRevenue: 50_000_000, prepaidMode: "auto33" });
    const r22 = globalIncomeTax({ ...DEFAULT_GLOBAL_TAX_INPUT, grossRevenue: 50_000_000, prepaidMode: "auto22" });

    expect(r33.totalFinalTax).toBe(r22.totalFinalTax);
    // 기납부 차이: 5,000만 * 1.1% = 550,000원
    expect(r33.totalPaidTax - r22.totalPaidTax).toBe(550_000);
    expect(r22.totalPayable - r33.totalPayable).toBe(550_000);
  });

  it("장부 모드 + 복식부기 기장세액공제 + 부녀자공제 소득 요건을 정확히 처리한다", () => {
    // 종합소득금액 2,500만 원(3,000만 이하) → 부녀자 50만 적용
    const low = globalIncomeTax({
      ...DEFAULT_GLOBAL_TAX_INPUT,
      mode: "actual",
      grossRevenue: 45_000_000,
      actualExpense: 20_000_000,
      single: "woman",
      bookkeeping: true,
      prepaidMode: "none",
    });
    expect(low.incomeDeductions.find((x) => x.label.startsWith("인적공제"))?.amount).toBe(2_000_000);
    expect(low.credits.some((x) => x.label.includes("기장세액공제"))).toBe(true);

    // 종합소득금액 3,500만 원(3,000만 초과) → 부녀자 미적용
    const high = globalIncomeTax({
      ...DEFAULT_GLOBAL_TAX_INPUT,
      mode: "actual",
      grossRevenue: 55_000_000,
      actualExpense: 20_000_000,
      single: "woman",
      prepaidMode: "none",
    });
    expect(high.incomeDeductions.find((x) => x.label.startsWith("인적공제"))?.amount).toBe(1_500_000);
  });

  it("직접 입력 모드와 경비 초과·세액공제 초과 시 음수 세액이 나오지 않는다", () => {
    const loss = globalIncomeTax({
      ...DEFAULT_GLOBAL_TAX_INPUT,
      mode: "actual",
      grossRevenue: 10_000_000,
      actualExpense: 15_000_000,
      prepaidMode: "auto33",
    });
    expect(loss.businessIncome).toBe(0);
    expect(loss.finalIncomeTax).toBe(0);
    expect(loss.totalPayable).toBe(-330_000);

    const direct = globalIncomeTax({
      ...DEFAULT_GLOBAL_TAX_INPUT,
      mode: "direct",
      directIncome: 60_000_000,
      dependents: 2,
      prepaidMode: "manual",
      manualPaidIncomeTax: 5_000_000,
    });
    expect(direct.effectiveRateOnRevenue).toBeNull();
    expect(direct.taxBase).toBe(57_000_000);
    expect(direct.marginalRate).toBe(0.24);
  });
});
