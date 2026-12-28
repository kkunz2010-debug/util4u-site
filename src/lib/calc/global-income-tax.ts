import {
  GLOBAL_PENSION_CREDIT,
  GLOBAL_TAX_BRACKETS,
  GLOBAL_TAX_CREDITS,
  LOCAL_TAX_RATIO,
  PERSONAL,
  SIMPLE_EXPENSE_PRESETS,
  SIMPLE_EXPENSE_SPLIT,
  YELLOW_UMBRELLA_CAPS,
} from "@/data/rates/global-income-tax";
import { floor1, floor10 } from "@/lib/format";
import { childCredit, incomeTax, marginalRate } from "./year-end";

const pos = (n: number) => Math.max(0, n);

/** 10원 미만 버림 (양수·음수 모두 0 쪽으로 절사) */
function trunc10(n: number): number {
  const v = floor10(Math.abs(n));
  return n < 0 && v > 0 ? -v : v;
}

export type IncomeMode = "simpleRate" | "actual" | "direct";
export type PrepaidMode = "auto33" | "auto22" | "manual" | "none";
export type StandardCreditMode = "business" | "wage" | "none";

export interface GlobalTaxLine {
  label: string;
  amount: number;
}

export interface GlobalIncomeTaxInput {
  /** 소득 산출 방식: 단순경비율 추계 / 장부(실제 경비) / 소득금액 직접 입력 */
  mode: IncomeMode;
  /** 연간 총수입금액(매출) — simpleRate, actual 모드에서 사용 */
  grossRevenue: number;
  /** 단순경비율 업종코드 프리셋 (custom이면 customExpenseRatePct 사용) */
  presetCode: string;
  /** 단순경비율 직접 입력 (%) — presetCode === "custom" 일 때 사용 */
  customExpenseRatePct: number;
  /** 실제 필요경비 — actual 모드에서 사용 */
  actualExpense: number;
  /** 종합소득금액 직접 입력 — direct 모드에서 사용 */
  directIncome: number;
  /** 합산할 다른 종합소득금액 (예: 근로소득금액·임대·기타소득금액) */
  otherIncome: number;
  /** 기본공제 대상자 수 (본인 포함, 최소 1명) */
  dependents: number;
  /** 경로우대 (만 70세 이상, 1인당 100만 원) */
  seniors: number;
  /** 장애인 (본인 포함, 1인당 200만 원) */
  disabled: number;
  /** 추가공제: 한부모(100만 원) 또는 부녀자(50만 원, 종합소득금액 3,000만 원 이하) */
  single: "none" | "parent" | "woman";
  /** 국민연금 본인 납입액 (전액 소득공제) */
  nationalPension: number;
  /** 노란우산공제 연간 납입액 */
  yellowUmbrella: number;
  /** 기타 소득공제 (개인연금저축·투자조합 등) */
  otherDeduction: number;
  /** 자녀세액공제 대상 자녀 수 */
  creditKids: number;
  /** 연금저축 납입액 (한도 600만 원) */
  pensionSavings: number;
  /** 퇴직연금(IRP) 본인 납입액 (연금저축과 합산 900만 원 한도) */
  irp: number;
  /** 표준세액공제 구분 (사업자 7만 / 근로소득 합산 13만 / 미적용) */
  standardCredit: StandardCreditMode;
  /** 홈택스 직접 전자신고 여부 (2만 원) */
  eFiling: boolean;
  /** 간편장부대상자 복식부기 기장세액공제 (20%, 한도 100만 원) — actual 모드에서 적용 */
  bookkeeping: boolean;
  /** 기납부세액 방식 */
  prepaidMode: PrepaidMode;
  /** 기납부 소득세 직접 입력 (지방소득세 제외) — manual 모드에서 사용 */
  manualPaidIncomeTax: number;
}

export const DEFAULT_GLOBAL_TAX_INPUT: GlobalIncomeTaxInput = {
  mode: "simpleRate",
  grossRevenue: 36_000_000,
  presetCode: "940909",
  customExpenseRatePct: 64.1,
  actualExpense: 18_000_000,
  directIncome: 30_000_000,
  otherIncome: 0,
  dependents: 1,
  seniors: 0,
  disabled: 0,
  single: "none",
  nationalPension: 0,
  yellowUmbrella: 0,
  otherDeduction: 0,
  creditKids: 0,
  pensionSavings: 0,
  irp: 0,
  standardCredit: "business",
  eFiling: true,
  bookkeeping: false,
  prepaidMode: "auto33",
  manualPaidIncomeTax: 0,
};

export interface GlobalIncomeTaxResult {
  grossRevenue: number;
  expense: number;
  /** 적용된 실효 경비율 (%) */
  effectiveExpenseRatePct: number;
  businessIncome: number;
  otherIncome: number;
  totalIncome: number;
  incomeDeductions: GlobalTaxLine[];
  totalIncomeDeduction: number;
  yellowUmbrellaCap: number;
  taxBase: number;
  marginalRate: number;
  progressiveDeduction: number;
  computedTax: number;
  credits: GlobalTaxLine[];
  totalCredit: number;
  /** 결정세액 (국세 소득세, 10원 미만 절사) */
  finalIncomeTax: number;
  /** 개인지방소득세 (결정세액 × 10%, 10원 미만 절사) */
  localIncomeTax: number;
  /** 총 결정세액 (소득세 + 지방소득세) */
  totalFinalTax: number;
  /** 기납부 소득세 (지방소득세 제외) */
  paidIncomeTax: number;
  /** 기납부 지방소득세 */
  paidLocalTax: number;
  /** 총 기납부세액 */
  totalPaidTax: number;
  /** 차감납부세액 — 소득세 (양수: 추가 납부, 음수: 환급) */
  payableIncomeTax: number;
  /** 차감납부세액 — 지방소득세 (양수: 추가 납부, 음수: 환급) */
  payableLocalTax: number;
  /** 최종 정산액 (양수: 추가 납부, 음수: 환급) */
  totalPayable: number;
  /** 종합소득금액 대비 총 결정세액 실효세율 (%) */
  effectiveRateOnIncome: number;
  /** 총수입금액 대비 총 결정세액 비율 (%) — direct 모드는 null */
  effectiveRateOnRevenue: number | null;
}

/** 단순경비율 필요경비 계산 (4,000만 원 기본율 + 초과분 초과율) */
export function calcSimpleExpense(
  revenue: number,
  baseRate: number,
  excessRate: number,
  splitAt = SIMPLE_EXPENSE_SPLIT,
): number {
  const rev = pos(revenue);
  const basePart = Math.min(rev, splitAt) * Math.max(0, Math.min(1, baseRate));
  const excessPart = pos(rev - splitAt) * Math.max(0, Math.min(1, excessRate));
  return floor1(basePart + excessPart);
}

/** 노란우산공제 소득공제 한도 조회 (조세특례제한법 제86조의3) */
export function yellowUmbrellaCap(businessIncome: number): number {
  const inc = pos(businessIncome);
  for (const tier of YELLOW_UMBRELLA_CAPS) {
    if (inc <= tier.maxIncome) return tier.cap;
  }
  return YELLOW_UMBRELLA_CAPS[YELLOW_UMBRELLA_CAPS.length - 1].cap;
}

/** 노란우산공제 실제 공제액 (납입액·구간별 한도·사업소득금액 중 최솟값) */
export function yellowUmbrellaDeduction(businessIncome: number, paid: number): number {
  const inc = pos(businessIncome);
  return Math.min(pos(paid), yellowUmbrellaCap(inc), inc);
}

/** 종합소득세 연금계좌 세액공제 (소득세법 제59조의3: 종합소득금액 4,500만 원 기준) */
export function globalPensionCredit(totalIncome: number, savings: number, irp: number): number {
  const p = GLOBAL_PENSION_CREDIT;
  const base = Math.min(p.totalMax, Math.min(p.savingsMax, pos(savings)) + pos(irp));
  const rate = totalIncome <= p.incomeLine ? p.rateLow : p.rateHigh;
  return floor1(base * rate);
}

/** 간편장부대상자 복식부기 기장세액공제 (소득세법 제56조의2: 산출세액의 20%, 한도 100만 원) */
export function bookkeepingCredit(
  computedTax: number,
  businessIncome: number,
  totalIncome: number,
  applied: boolean,
): number {
  if (!applied || computedTax <= 0 || businessIncome <= 0 || totalIncome <= 0) return 0;
  const ratio = Math.min(1, businessIncome / totalIncome);
  return Math.min(
    GLOBAL_TAX_CREDITS.bookkeepingMax,
    floor1(computedTax * ratio * GLOBAL_TAX_CREDITS.bookkeepingRate),
  );
}

/** 과세표준 구간의 누진공제액 */
export function progressiveDeductionFor(taxBase: number): number {
  const base = pos(taxBase);
  let pd = 0;
  for (const b of GLOBAL_TAX_BRACKETS) {
    if (base > b.over) pd = b.progressiveDeduction;
  }
  return pd;
}

export function globalIncomeTax(i: GlobalIncomeTaxInput): GlobalIncomeTaxResult {
  const grossRevenue = i.mode === "direct" ? 0 : pos(i.grossRevenue);
  let expense = 0;
  let businessIncome = 0;

  if (i.mode === "simpleRate") {
    const preset = SIMPLE_EXPENSE_PRESETS.find((p) => p.code === i.presetCode);
    if (preset) {
      expense = calcSimpleExpense(grossRevenue, preset.baseRate, preset.excessRate);
    } else {
      const rate = Math.max(0, Math.min(100, i.customExpenseRatePct)) / 100;
      expense = floor1(grossRevenue * rate);
    }
    businessIncome = pos(grossRevenue - expense);
  } else if (i.mode === "actual") {
    expense = pos(i.actualExpense);
    businessIncome = pos(grossRevenue - expense);
  } else {
    expense = 0;
    businessIncome = pos(i.directIncome);
  }

  const otherIncome = pos(i.otherIncome);
  const totalIncome = businessIncome + otherIncome;
  const effectiveExpenseRatePct =
    grossRevenue > 0 ? Math.round((expense / grossRevenue) * 1000) / 10 : 0;

  // 1. 소득공제
  const people = Math.max(1, Math.floor(i.dependents));
  const seniors = Math.min(people, Math.max(0, Math.floor(i.seniors)));
  const disabled = Math.min(people, Math.max(0, Math.floor(i.disabled)));
  const singleExtra =
    i.single === "parent"
      ? PERSONAL.singleParent
      : i.single === "woman" && totalIncome <= PERSONAL.womanIncomeMax
        ? PERSONAL.woman
        : 0;
  const personalTotal =
    people * PERSONAL.basic +
    seniors * PERSONAL.senior +
    disabled * PERSONAL.disabled +
    singleExtra;

  const pensionDed = pos(i.nationalPension);
  const yuCap = yellowUmbrellaCap(businessIncome);
  const yuDed = yellowUmbrellaDeduction(businessIncome, i.yellowUmbrella);
  const otherDed = pos(i.otherDeduction);

  const rawDeductions: GlobalTaxLine[] = [
    { label: `인적공제 (${people}명)`, amount: personalTotal },
    { label: "국민연금 보험료", amount: pensionDed },
    { label: "노란우산공제", amount: yuDed },
    { label: "기타 소득공제", amount: otherDed },
  ];
  const incomeDeductions = rawDeductions.filter((x) => x.amount > 0);
  const totalIncomeDeduction = incomeDeductions.reduce((s, x) => s + x.amount, 0);

  // 2. 과세표준 및 산출세액 (소득세법 제55조)
  const taxBase = pos(totalIncome - totalIncomeDeduction);
  const computedTax = incomeTax(taxBase);
  const mRate = taxBase > 0 ? marginalRate(taxBase) : 0;
  const progressiveDeduction = taxBase > 0 ? progressiveDeductionFor(taxBase) : 0;

  // 3. 세액공제
  const stdAmt =
    i.standardCredit === "business"
      ? GLOBAL_TAX_CREDITS.standardBusiness
      : i.standardCredit === "wage"
        ? GLOBAL_TAX_CREDITS.standardWage
        : 0;
  const eFileAmt = i.eFiling ? GLOBAL_TAX_CREDITS.eFiling : 0;
  const kidsAmt = childCredit(Math.max(0, Math.floor(i.creditKids)));
  const pensionCreditAmt = globalPensionCredit(totalIncome, i.pensionSavings, i.irp);
  const bookAmt = bookkeepingCredit(
    computedTax,
    businessIncome,
    totalIncome,
    i.mode === "actual" && i.bookkeeping,
  );

  const rawCredits: GlobalTaxLine[] = [
    { label: "표준세액공제", amount: stdAmt },
    { label: "전자신고 세액공제", amount: eFileAmt },
    { label: "자녀세액공제", amount: kidsAmt },
    { label: "연금계좌 세액공제", amount: pensionCreditAmt },
    { label: "기장세액공제 (복식부기)", amount: bookAmt },
  ];
  const credits = rawCredits.filter((x) => x.amount > 0);
  const totalCredit = credits.reduce((s, x) => s + x.amount, 0);

  // 4. 결정세액 (소득세 + 지방소득세 10%, 10원 미만 절사)
  const finalIncomeTax = floor10(pos(computedTax - totalCredit));
  const localIncomeTax = floor10(finalIncomeTax * LOCAL_TAX_RATIO);
  const totalFinalTax = finalIncomeTax + localIncomeTax;

  // 5. 기납부세액 (원천징수 3.3% / 2.2% / 직접 입력 / 없음)
  let paidIncomeTax = 0;
  let paidLocalTax = 0;
  if (i.prepaidMode === "auto33" && i.mode !== "direct") {
    paidIncomeTax = floor10(grossRevenue * 0.03);
    paidLocalTax = floor10(paidIncomeTax * LOCAL_TAX_RATIO);
  } else if (i.prepaidMode === "auto22" && i.mode !== "direct") {
    paidIncomeTax = floor10(grossRevenue * 0.02);
    paidLocalTax = floor10(paidIncomeTax * LOCAL_TAX_RATIO);
  } else if (i.prepaidMode === "manual") {
    paidIncomeTax = floor10(pos(i.manualPaidIncomeTax));
    paidLocalTax = floor10(paidIncomeTax * LOCAL_TAX_RATIO);
  }
  const totalPaidTax = paidIncomeTax + paidLocalTax;

  // 6. 최종 정산 (양수: 추가 납부, 음수: 환급)
  const payableIncomeTax = trunc10(finalIncomeTax - paidIncomeTax);
  const payableLocalTax = trunc10(localIncomeTax - paidLocalTax);
  const totalPayable = payableIncomeTax + payableLocalTax;

  const effectiveRateOnIncome =
    totalIncome > 0 ? Math.round((totalFinalTax / totalIncome) * 1000) / 10 : 0;
  const effectiveRateOnRevenue =
    i.mode !== "direct" && grossRevenue > 0
      ? Math.round((totalFinalTax / grossRevenue) * 1000) / 10
      : null;

  return {
    grossRevenue,
    expense,
    effectiveExpenseRatePct,
    businessIncome,
    otherIncome,
    totalIncome,
    incomeDeductions,
    totalIncomeDeduction,
    yellowUmbrellaCap: yuCap,
    taxBase,
    marginalRate: mRate,
    progressiveDeduction,
    computedTax,
    credits,
    totalCredit,
    finalIncomeTax,
    localIncomeTax,
    totalFinalTax,
    paidIncomeTax,
    paidLocalTax,
    totalPaidTax,
    payableIncomeTax,
    payableLocalTax,
    totalPayable,
    effectiveRateOnIncome,
    effectiveRateOnRevenue,
  };
}
