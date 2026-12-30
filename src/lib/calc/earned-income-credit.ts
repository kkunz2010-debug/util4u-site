import {
  ASSET_LIMITS,
  CTC_RULES,
  DUAL_EARNER_COMBINED_MIN,
  EITC_MIN_RULES,
  EITC_RULES,
  LATE_APPLICATION_MULTIPLIER,
  type CreditYear,
  type HouseholdType,
} from "@/data/rates/earned-income-credit";

export interface EarnedIncomeCreditInput {
  /** 귀속 연도 (2026: 2027년 5월 정기신청 / 2027: 2026년 12월 개정, 2027년 소득분) */
  year: CreditYear;
  /** 가구 유형 */
  household: HouseholdType;
  /** 부부 합산 연간 총급여액 등 (근로·사업·종교인소득, 원) */
  earnedIncome: number;
  /** 이자·배당·연금·기타소득 합계 (자격 판정 총소득 합산용, 원) */
  otherIncome?: number;
  /** 만 18세 미만 부양자녀 수 (단독가구는 0으로 처리) */
  childrenCount?: number;
  /** 가구원 합산 재산 합계액 (부채 미차감, 원) */
  assets: number;
  /** 기한 후 신청 여부 (5% 감액) */
  isLateApplication?: boolean;
  /** 연말정산·종합소득세에서 받은 자녀세액공제액 (자녀장려금 중복 차감, 원) */
  childTaxCreditUsed?: number;
}

export type AssetStatus = "full" | "half" | "ineligible";
export type EitcPhase = "none" | "increasing" | "plateau" | "decreasing";
export type CtcPhase = "none" | "plateau" | "decreasing";

export interface EitcResult {
  eligible: boolean;
  ineligibleReason: string | null;
  phase: EitcPhase;
  incomeLimit: number;
  maxAmount: number;
  /** 공식 1차 산정액 (소액 보정 전, 원) */
  rawAmount: number;
  /** 최소지급·소액 기준 반영 후 금액 (1,000원 미만 절사, 원) */
  afterMinRule: number;
  /** 재산 50% 감액 반영 후 금액 (원) */
  afterAsset: number;
  /** 최종 예상 근로장려금 (원) */
  finalAmount: number;
}

export interface CtcResult {
  eligible: boolean;
  ineligibleReason: string | null;
  phase: CtcPhase;
  incomeLimit: number;
  maxPerChild: number;
  /** 자녀 1인당 산정액 (원) */
  perChildAmount: number;
  /** 재산·기한 감액 전 자녀장려금 합계 (원) */
  rawAmount: number;
  /** 재산 50% 감액 후 (원) */
  afterAsset: number;
  /** 기한 후 5% 감액 후 (원) */
  afterLate: number;
  /** 실제 차감된 자녀세액공제액 (원) */
  childTaxCreditDeducted: number;
  /** 최종 예상 자녀장려금 (원) */
  finalAmount: number;
}

export interface EarnedIncomeCreditResult {
  year: CreditYear;
  household: HouseholdType;
  earnedIncome: number;
  otherIncome: number;
  /** 자격 판정용 연간 총소득 (총급여액 등 + 이자·배당·연금·기타소득) */
  totalIncome: number;
  childrenCount: number;
  assets: number;
  assetStatus: AssetStatus;
  assetMultiplier: number;
  lateMultiplier: number;
  /** 맞벌이 선택 시 합산 600만 원 미만(각 300만 원 기준 미충족) 경고 */
  dualEarnerUnderMin: boolean;
  eitc: EitcResult;
  ctc: CtcResult;
  /** 근로장려금 + 자녀장려금 합계 (원) */
  totalFinal: number;
}

const floor1000 = (n: number) => Math.floor(n / 1000) * 1000;
const floor10 = (n: number) => Math.floor(n / 10) * 10;

function calcEitcCore(
  year: CreditYear,
  household: HouseholdType,
  earnedIncome: number,
  totalIncome: number,
  assetStatus: AssetStatus,
  assetMultiplier: number,
  lateMultiplier: number,
): EitcResult {
  const rule = EITC_RULES[year][household];
  const base: EitcResult = {
    eligible: false,
    ineligibleReason: null,
    phase: "none",
    incomeLimit: rule.incomeLimit,
    maxAmount: rule.maxAmount,
    rawAmount: 0,
    afterMinRule: 0,
    afterAsset: 0,
    finalAmount: 0,
  };

  if (earnedIncome <= 0) {
    return { ...base, ineligibleReason: "근로·사업·종교인소득(총급여액 등)이 있어야 신청할 수 있습니다." };
  }
  if (assetStatus === "ineligible") {
    return { ...base, ineligibleReason: "가구원 합산 재산이 2억 4,000만 원 이상이어서 지급 대상에서 제외됩니다." };
  }
  if (household === "dualEarner" && earnedIncome < DUAL_EARNER_COMBINED_MIN) {
    return {
      ...base,
      ineligibleReason:
        "맞벌이 가구는 부부 각자의 총급여액 등이 300만 원 이상(합산 600만 원 이상)이어야 합니다. 한쪽이 300만 원 미만이면 홑벌이 가구로 계산하세요.",
    };
  }
  if (totalIncome >= rule.incomeLimit) {
    return {
      ...base,
      ineligibleReason: `연간 총소득이 ${year}년 귀속 기준(${(rule.incomeLimit / 10_000).toLocaleString("ko-KR")}만 원 미만) 이상입니다.`,
    };
  }

  let phase: EitcPhase;
  let raw: number;

  if (earnedIncome < rule.plateauStart) {
    phase = "increasing";
    raw = (earnedIncome * rule.maxAmount) / rule.plateauStart;
  } else if (earnedIncome < rule.plateauEnd) {
    phase = "plateau";
    raw = rule.maxAmount;
  } else {
    phase = "decreasing";
    const span = rule.incomeLimit - rule.plateauEnd;
    raw = rule.maxAmount - ((earnedIncome - rule.plateauEnd) * rule.maxAmount) / span;
  }

  const rawRounded = Math.max(0, Math.round(raw));

  // 조세특례제한법 제100조의5 · 제100조의7 소액 처리 기준
  let afterMinRule: number;
  if (raw < EITC_MIN_RULES.cutoff) {
    afterMinRule = 0;
  } else if (phase === "increasing" && raw < EITC_MIN_RULES.increasingFloor) {
    afterMinRule = EITC_MIN_RULES.increasingFloor;
  } else if (phase === "decreasing" && raw < EITC_MIN_RULES.decreasingFloor) {
    afterMinRule = EITC_MIN_RULES.decreasingFloor;
  } else {
    afterMinRule = floor1000(raw);
  }

  if (afterMinRule === 0) {
    return {
      ...base,
      phase,
      rawAmount: rawRounded,
      ineligibleReason: "산정된 근로장려금이 1만 5,000원 미만이어서 법령상 지급되지 않습니다.",
    };
  }

  const afterAsset = floor10(afterMinRule * assetMultiplier);
  const afterLate = floor10(afterAsset * lateMultiplier);
  const finalAmount = afterLate < EITC_MIN_RULES.cutoff ? 0 : afterLate;

  if (finalAmount === 0) {
    return {
      ...base,
      phase,
      rawAmount: rawRounded,
      afterMinRule,
      afterAsset,
      ineligibleReason: "감액 후 최종 근로장려금이 1만 5,000원 미만이어서 지급되지 않습니다.",
    };
  }

  return {
    eligible: true,
    ineligibleReason: null,
    phase,
    incomeLimit: rule.incomeLimit,
    maxAmount: rule.maxAmount,
    rawAmount: rawRounded,
    afterMinRule,
    afterAsset,
    finalAmount,
  };
}

function calcCtcCore(
  household: HouseholdType,
  earnedIncome: number,
  totalIncome: number,
  childrenCount: number,
  assetStatus: AssetStatus,
  assetMultiplier: number,
  lateMultiplier: number,
  childTaxCreditUsed: number,
): CtcResult {
  const fallbackLimit = CTC_RULES.singleEarner.incomeLimit;
  const fallbackMax = CTC_RULES.singleEarner.maxPerChild;
  const base: CtcResult = {
    eligible: false,
    ineligibleReason: null,
    phase: "none",
    incomeLimit: fallbackLimit,
    maxPerChild: fallbackMax,
    perChildAmount: 0,
    rawAmount: 0,
    afterAsset: 0,
    afterLate: 0,
    childTaxCreditDeducted: 0,
    finalAmount: 0,
  };

  if (household === "single") {
    return { ...base, ineligibleReason: "단독 가구는 부양자녀가 없으므로 자녀장려금 대상이 아닙니다." };
  }
  if (childrenCount <= 0) {
    return { ...base, ineligibleReason: "만 18세 미만 부양자녀(중증장애인은 연령 무관)가 1명 이상 있어야 합니다." };
  }
  if (earnedIncome <= 0) {
    return { ...base, ineligibleReason: "근로·사업·종교인소득(총급여액 등)이 있어야 신청할 수 있습니다." };
  }
  if (assetStatus === "ineligible") {
    return { ...base, ineligibleReason: "가구원 합산 재산이 2억 4,000만 원 이상이어서 지급 대상에서 제외됩니다." };
  }
  if (household === "dualEarner" && earnedIncome < DUAL_EARNER_COMBINED_MIN) {
    return {
      ...base,
      ineligibleReason: "맞벌이 가구는 부부 각자 총급여액 등 300만 원 이상(합산 600만 원 이상)이어야 합니다.",
    };
  }

  const rule = CTC_RULES[household];
  if (totalIncome >= rule.incomeLimit) {
    return {
      ...base,
      ineligibleReason: "부부 합산 연간 총소득이 7,000만 원 이상이어서 자녀장려금 대상에서 제외됩니다.",
    };
  }

  let phase: CtcPhase;
  let perChildAmount: number;

  if (earnedIncome < rule.plateauEnd) {
    phase = "plateau";
    perChildAmount = rule.maxPerChild;
  } else {
    phase = "decreasing";
    const span = rule.incomeLimit - rule.plateauEnd;
    const drop = rule.maxPerChild - rule.minPerChild;
    const rawPerChild = rule.maxPerChild - ((earnedIncome - rule.plateauEnd) * drop) / span;
    perChildAmount = Math.max(rule.minPerChild, floor1000(rawPerChild));
  }

  const rawAmount = perChildAmount * childrenCount;
  const afterAsset = floor10(rawAmount * assetMultiplier);
  const afterLate = floor10(afterAsset * lateMultiplier);
  const safeTaxCredit = Math.max(0, Math.floor(childTaxCreditUsed));
  const childTaxCreditDeducted = Math.min(afterLate, safeTaxCredit);
  const finalAmount = floor10(Math.max(0, afterLate - childTaxCreditDeducted));

  return {
    eligible: true,
    ineligibleReason: null,
    phase,
    incomeLimit: rule.incomeLimit,
    maxPerChild: rule.maxPerChild,
    perChildAmount,
    rawAmount,
    afterAsset,
    afterLate,
    childTaxCreditDeducted,
    finalAmount,
  };
}

/**
 * 근로·자녀장려금 예상 지급액 및 자격 판정
 */
export function earnedIncomeCredit(input: EarnedIncomeCreditInput): EarnedIncomeCreditResult {
  const earnedIncome = Math.max(0, Math.floor(input.earnedIncome));
  const otherIncome = Math.max(0, Math.floor(input.otherIncome ?? 0));
  const totalIncome = earnedIncome + otherIncome;
  const childrenCount = input.household === "single" ? 0 : Math.max(0, Math.floor(input.childrenCount ?? 0));
  const assets = Math.max(0, Math.floor(input.assets));
  const childTaxCreditUsed = Math.max(0, Math.floor(input.childTaxCreditUsed ?? 0));

  let assetStatus: AssetStatus;
  let assetMultiplier: number;
  if (assets >= ASSET_LIMITS.maxLimit) {
    assetStatus = "ineligible";
    assetMultiplier = 0;
  } else if (assets >= ASSET_LIMITS.reductionStart) {
    assetStatus = "half";
    assetMultiplier = ASSET_LIMITS.reductionMultiplier;
  } else {
    assetStatus = "full";
    assetMultiplier = 1;
  }

  const lateMultiplier = input.isLateApplication ? LATE_APPLICATION_MULTIPLIER : 1;
  const dualEarnerUnderMin = input.household === "dualEarner" && earnedIncome > 0 && earnedIncome < DUAL_EARNER_COMBINED_MIN;

  const eitc = calcEitcCore(input.year, input.household, earnedIncome, totalIncome, assetStatus, assetMultiplier, lateMultiplier);
  const ctc = calcCtcCore(
    input.household,
    earnedIncome,
    totalIncome,
    childrenCount,
    assetStatus,
    assetMultiplier,
    lateMultiplier,
    childTaxCreditUsed,
  );

  return {
    year: input.year,
    household: input.household,
    earnedIncome,
    otherIncome,
    totalIncome,
    childrenCount,
    assets,
    assetStatus,
    assetMultiplier,
    lateMultiplier,
    dualEarnerUnderMin,
    eitc,
    ctc,
    totalFinal: eitc.finalAmount + ctc.finalAmount,
  };
}
