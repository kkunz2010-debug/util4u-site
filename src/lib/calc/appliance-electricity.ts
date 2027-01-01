/**
 * 가전 전기요금 및 한국전력 주택용(저압·고압) 누진제 계산 엔진
 *
 * 계산 순서 (한국전력공사 전기공급약관 · 2027년 1분기 기준):
 *   1) 기본요금: 월 총 사용량이 속한 누진 구간의 기본요금 적용
 *   2) 전력량요금: 1·2·3단계 및 (하계·동계 1,000kWh 초과 시) 슈퍼유저 구간 단가 합산 (원 미만 절사)
 *   3) 기후환경요금: 사용량(kWh) × 9.0원 (원 미만 절사)
 *   4) 연료비조정요금: 사용량(kWh) × +5.0원 (원 미만 절사)
 *   5) 전기요금계 = (1) + (2) + (3) + (4)
 *   6) 복지할인: 전기요금계에서 차감 (0원 하한)
 *   7) 부가가치세: 할인 후 전기요금계 × 10% (원 미만 사사오입)
 *   8) 전력산업기반기금: 할인 후 전기요금계 × 2.7% (10원 미만 절사)
 *   9) 최종 청구금액: (할인 후 전기요금계 + 부가가치세 + 전력산업기반기금)에서 10원 미만 절사
 */

import {
  CLIMATE_ENV_RATE,
  ELECTRIC_FUND_RATE,
  FUEL_ADJUSTMENT_RATE,
  KEPCO_TARIFFS,
  SEASON_SPECS,
  VAT_RATE,
  WELFARE_DISCOUNTS,
  type ElectricitySeason,
  type VoltageType,
  type WelfareDiscountId,
} from "@/data/rates/appliance-electricity";
import { floor1, floor10 } from "@/lib/format";

export type ProgressiveTier = 0 | 1 | 2 | 3 | 4; // 0: 0kWh, 1~3: 1~3단계, 4: 슈퍼유저(1,000kWh 초과)

export interface TierBreakdown {
  tier: 1 | 2 | 3 | 4;
  label: string;
  kwh: number;
  rate: number;
  charge: number;
}

export interface MonthlyBillInput {
  kwh: number;
  voltage: VoltageType;
  season: ElectricitySeason;
  welfareDiscount?: WelfareDiscountId;
}

export interface MonthlyBillResult {
  valid: boolean;
  kwh: number;
  voltage: VoltageType;
  season: ElectricitySeason;
  welfareDiscountId: WelfareDiscountId;
  tier: ProgressiveTier;
  tierLabel: string;
  baseFee: number;
  energyCharge: number;
  tierBreakdown: TierBreakdown[];
  climateCharge: number;
  fuelCharge: number;
  subtotalBeforeDiscount: number;
  welfareDiscountAmount: number;
  subtotalAfterDiscount: number;
  vat: number;
  electricFund: number;
  totalBill: number;
  /** 평균 kWh당 최종 청구 단가 (원/kWh) */
  effectiveUnitPrice: number;
  /** 다음 누진 구간까지 남은 여유 kWh (최고 구간이면 null) */
  kwhToNextTier: number | null;
  nextTierLabel: string | null;
}

export interface SingleApplianceInput {
  watts: number;
  hoursPerDay: number;
  daysPerMonth: number;
  /** 우리 집 기존 월 전력사용량 (kWh). 0이면 가전 단독 기준 */
  baseKwh: number;
  voltage: VoltageType;
  season: ElectricitySeason;
  welfareDiscount?: WelfareDiscountId;
}

export interface SingleApplianceResult {
  valid: boolean;
  /** 가전 1개월 소비전력량 (kWh) */
  monthlyKwh: number;
  /** 1일 소비전력량 (kWh) */
  dailyKwh: number;
  /** 1시간 소비전력량 (kWh) */
  hourlyKwh: number;
  /** 기존 월 사용량 (kWh) */
  baseKwh: number;
  /** 합산 월 사용량 (kWh) */
  combinedKwh: number;
  /** 기존 청구금액 (원) */
  baseBill: MonthlyBillResult;
  /** 추가 후 청구금액 (원) */
  combinedBill: MonthlyBillResult;
  /** 이 가전 때문에 실제로 늘어나는 월 전기요금 (원) */
  addedMonthlyCost: number;
  /** 1일 환산 추가 요금 (원) */
  addedDailyCost: number;
  /** 1시간 환산 추가 요금 (원) */
  addedHourlyCost: number;
  /** 추가분 kWh당 실질 단가 (원/kWh) */
  marginalUnitPrice: number;
  /** 누진 구간이 한 단계 이상 상승했는지 여부 */
  tierJumped: boolean;
  /** 누진 단계 이동 문구 */
  tierChangeNote: string;
}

export interface MultiApplianceItemInput {
  id: string;
  name: string;
  watts: number;
  hoursPerDay: number;
  daysPerMonth: number;
  count: number;
}

export interface MultiApplianceItemResult extends MultiApplianceItemInput {
  monthlyKwh: number;
  sharePct: number;
  /** 추가 요금(또는 총 요금) 중 전력량 비중 배분 추정액 (원) */
  estimatedCostShare: number;
}

export interface MultiApplianceInput {
  items: MultiApplianceItemInput[];
  baseKwh: number;
  voltage: VoltageType;
  season: ElectricitySeason;
  welfareDiscount?: WelfareDiscountId;
}

export interface MultiApplianceResult {
  valid: boolean;
  items: MultiApplianceItemResult[];
  appliancesTotalKwh: number;
  baseKwh: number;
  combinedKwh: number;
  baseBill: MonthlyBillResult;
  combinedBill: MonthlyBillResult;
  addedMonthlyCost: number;
  tierJumped: boolean;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function getTierLabel(tier: ProgressiveTier): string {
  switch (tier) {
    case 0:
      return "사용량 없음";
    case 1:
      return "1단계";
    case 2:
      return "2단계";
    case 3:
      return "3단계";
    case 4:
      return "3단계 + 슈퍼유저";
  }
}

/** 소비전력(W), 하루 사용시간(h), 월 일수로 월간 전력사용량(kWh) 계산 */
export function calcMonthlyKwh(watts: number, hoursPerDay: number, daysPerMonth: number, count = 1): number {
  if (
    !Number.isFinite(watts) ||
    !Number.isFinite(hoursPerDay) ||
    !Number.isFinite(daysPerMonth) ||
    !Number.isFinite(count) ||
    watts <= 0 ||
    hoursPerDay <= 0 ||
    daysPerMonth <= 0 ||
    count <= 0
  ) {
    return 0;
  }
  const h = Math.min(hoursPerDay, 24);
  const d = Math.min(daysPerMonth, 31);
  return round2((watts * h * d * count) / 1_000);
}

/** 한국전력 주택용(저압·고압) 월간 전기요금 계산 */
export function calculateMonthlyBill(input: MonthlyBillInput): MonthlyBillResult {
  const welfareDiscountId: WelfareDiscountId = input.welfareDiscount ?? "none";
  const kwh = Number.isFinite(input.kwh) ? Math.max(0, round2(input.kwh)) : 0;

  if (kwh <= 0) {
    return {
      valid: false,
      kwh: 0,
      voltage: input.voltage,
      season: input.season,
      welfareDiscountId,
      tier: 0,
      tierLabel: getTierLabel(0),
      baseFee: 0,
      energyCharge: 0,
      tierBreakdown: [],
      climateCharge: 0,
      fuelCharge: 0,
      subtotalBeforeDiscount: 0,
      welfareDiscountAmount: 0,
      subtotalAfterDiscount: 0,
      vat: 0,
      electricFund: 0,
      totalBill: 0,
      effectiveUnitPrice: 0,
      kwhToNextTier: SEASON_SPECS[input.season].tier1Max,
      nextTierLabel: "2단계",
    };
  }

  const tariff = KEPCO_TARIFFS[input.voltage];
  const seasonSpec = SEASON_SPECS[input.season];
  const { tier1Max, tier2Max, superUserThreshold } = seasonSpec;

  const t1Kwh = round2(Math.min(kwh, tier1Max));
  const t2Kwh = round2(Math.max(0, Math.min(kwh, tier2Max) - tier1Max));
  const t3Kwh =
    superUserThreshold !== null
      ? round2(Math.max(0, Math.min(kwh, superUserThreshold) - tier2Max))
      : round2(Math.max(0, kwh - tier2Max));
  const tSuperKwh = superUserThreshold !== null ? round2(Math.max(0, kwh - superUserThreshold)) : 0;

  let tier: ProgressiveTier = 1;
  let baseFee = tariff.baseFees[0];
  let kwhToNextTier: number | null = round1(tier1Max - kwh);
  let nextTierLabel: string | null = "2단계";

  if (tSuperKwh > 0) {
    tier = 4;
    baseFee = tariff.baseFees[2];
    kwhToNextTier = null;
    nextTierLabel = null;
  } else if (t3Kwh > 0) {
    tier = 3;
    baseFee = tariff.baseFees[2];
    if (superUserThreshold !== null) {
      kwhToNextTier = round1(superUserThreshold - kwh);
      nextTierLabel = "슈퍼유저(1,000kWh 초과)";
    } else {
      kwhToNextTier = null;
      nextTierLabel = null;
    }
  } else if (t2Kwh > 0) {
    tier = 2;
    baseFee = tariff.baseFees[1];
    kwhToNextTier = round1(tier2Max - kwh);
    nextTierLabel = "3단계";
  }

  const tierBreakdown: TierBreakdown[] = [];
  if (t1Kwh > 0) {
    tierBreakdown.push({
      tier: 1,
      label: `1단계 (0~${tier1Max}kWh)`,
      kwh: t1Kwh,
      rate: tariff.energyRates[0],
      charge: floor1(t1Kwh * tariff.energyRates[0]),
    });
  }
  if (t2Kwh > 0) {
    tierBreakdown.push({
      tier: 2,
      label: `2단계 (${tier1Max + 1}~${tier2Max}kWh)`,
      kwh: t2Kwh,
      rate: tariff.energyRates[1],
      charge: floor1(t2Kwh * tariff.energyRates[1]),
    });
  }
  if (t3Kwh > 0) {
    tierBreakdown.push({
      tier: 3,
      label:
        superUserThreshold !== null
          ? `3단계 (${tier2Max + 1}~${superUserThreshold}kWh)`
          : `3단계 (${tier2Max}kWh 초과)`,
      kwh: t3Kwh,
      rate: tariff.energyRates[2],
      charge: floor1(t3Kwh * tariff.energyRates[2]),
    });
  }
  if (tSuperKwh > 0) {
    tierBreakdown.push({
      tier: 4,
      label: `슈퍼유저 (${superUserThreshold}kWh 초과)`,
      kwh: tSuperKwh,
      rate: tariff.superUserRate,
      charge: floor1(tSuperKwh * tariff.superUserRate),
    });
  }

  // 전력량요금은 전체 구간 합산 후 원 미만 절사 (한전 공식 산식 기준)
  const rawEnergyCharge =
    t1Kwh * tariff.energyRates[0] +
    t2Kwh * tariff.energyRates[1] +
    t3Kwh * tariff.energyRates[2] +
    tSuperKwh * tariff.superUserRate;
  const energyCharge = floor1(rawEnergyCharge);

  const climateCharge = floor1(kwh * CLIMATE_ENV_RATE);
  const fuelCharge = FUEL_ADJUSTMENT_RATE >= 0 ? floor1(kwh * FUEL_ADJUSTMENT_RATE) : -floor1(kwh * -FUEL_ADJUSTMENT_RATE);

  const subtotalBeforeDiscount = baseFee + energyCharge + climateCharge + fuelCharge;

  const discountSpec = WELFARE_DISCOUNTS[welfareDiscountId];
  let welfareDiscountAmount = 0;
  if (welfareDiscountId !== "none") {
    const cap = input.season === "summer" ? discountSpec.maxSummer : discountSpec.maxOther;
    const rawDiscount = discountSpec.rate < 1 ? floor1(subtotalBeforeDiscount * discountSpec.rate) : subtotalBeforeDiscount;
    welfareDiscountAmount = Math.min(rawDiscount, cap, subtotalBeforeDiscount);
  }

  const subtotalAfterDiscount = Math.max(0, subtotalBeforeDiscount - welfareDiscountAmount);

  // 부가가치세 10% (원 미만 사사오입), 전력산업기반기금 2.7% (10원 미만 절사)
  const vat = Math.round(subtotalAfterDiscount * VAT_RATE);
  const electricFund = floor10(subtotalAfterDiscount * ELECTRIC_FUND_RATE);

  // 최종 청구금액 10원 미만 절사
  const totalBill = floor10(subtotalAfterDiscount + vat + electricFund);
  const effectiveUnitPrice = kwh > 0 ? Math.round(totalBill / kwh) : 0;

  return {
    valid: true,
    kwh,
    voltage: input.voltage,
    season: input.season,
    welfareDiscountId,
    tier,
    tierLabel: getTierLabel(tier),
    baseFee,
    energyCharge,
    tierBreakdown,
    climateCharge,
    fuelCharge,
    subtotalBeforeDiscount,
    welfareDiscountAmount,
    subtotalAfterDiscount,
    vat,
    electricFund,
    totalBill,
    effectiveUnitPrice,
    kwhToNextTier,
    nextTierLabel,
  };
}

/** 가전 1대 사용 시 월 소비전력량 및 기존 사용량 대비 실질 추가 요금 계산 */
export function calculateSingleAppliance(input: SingleApplianceInput): SingleApplianceResult {
  const baseKwh = Number.isFinite(input.baseKwh) ? Math.max(0, round2(input.baseKwh)) : 0;
  const monthlyKwh = calcMonthlyKwh(input.watts, input.hoursPerDay, input.daysPerMonth, 1);
  const baseBill = calculateMonthlyBill({
    kwh: baseKwh,
    voltage: input.voltage,
    season: input.season,
    welfareDiscount: input.welfareDiscount,
  });

  if (monthlyKwh <= 0) {
    return {
      valid: false,
      monthlyKwh: 0,
      dailyKwh: 0,
      hourlyKwh: 0,
      baseKwh,
      combinedKwh: baseKwh,
      baseBill,
      combinedBill: baseBill,
      addedMonthlyCost: 0,
      addedDailyCost: 0,
      addedHourlyCost: 0,
      marginalUnitPrice: 0,
      tierJumped: false,
      tierChangeNote: "",
    };
  }

  const h = Math.min(input.hoursPerDay, 24);
  const d = Math.min(input.daysPerMonth, 31);
  const hourlyKwh = round2(input.watts / 1_000);
  const dailyKwh = round2((input.watts * h) / 1_000);
  const combinedKwh = round2(baseKwh + monthlyKwh);

  const combinedBill = calculateMonthlyBill({
    kwh: combinedKwh,
    voltage: input.voltage,
    season: input.season,
    welfareDiscount: input.welfareDiscount,
  });

  const addedMonthlyCost = Math.max(0, combinedBill.totalBill - baseBill.totalBill);
  const addedDailyCost = d > 0 ? Math.round(addedMonthlyCost / d) : 0;
  const totalHours = h * d;
  const addedHourlyCost = totalHours > 0 ? Math.round(addedMonthlyCost / totalHours) : 0;
  const marginalUnitPrice = monthlyKwh > 0 ? Math.round(addedMonthlyCost / monthlyKwh) : 0;

  const tierJumped = baseKwh > 0 && combinedBill.tier > baseBill.tier;
  let tierChangeNote = "";
  if (baseKwh === 0) {
    tierChangeNote = `단독 사용 기준(${combinedBill.tierLabel}, 기본요금 포함)으로 계산했습니다. 우리 집 기존 월 전기사용량을 넣으면 누진세가 반영된 실제 추가 부담액을 확인할 수 있어요.`;
  } else if (combinedBill.tier === 4 && baseBill.tier < 4) {
    tierChangeNote = `주의: 기존 ${baseBill.tierLabel}에서 슈퍼유저 구간(1,000kWh 초과)으로 진입해 초과분 단가가 크게 올라갑니다. 사용 시간 분산이나 고효율 모드를 꼭 점검하세요.`;
  } else if (tierJumped) {
    const baseFeeDiff = combinedBill.baseFee - baseBill.baseFee;
    tierChangeNote =
      baseFeeDiff > 0
        ? `누진 구간 상승 (${baseBill.tierLabel} → ${combinedBill.tierLabel}): 전력량 단가가 오르고 기본요금도 ${baseFeeDiff.toLocaleString("ko-KR")}원 추가되어 체감 요금이 크게 늘어납니다.`
        : `누진 구간 상승 (${baseBill.tierLabel} → ${combinedBill.tierLabel}): 초과 사용분에 더 높은 전력량 단가가 적용됩니다.`;
  } else {
    tierChangeNote = `기존과 같은 ${combinedBill.tierLabel} 구간을 유지하므로 기본요금 변동 없이 전력량·기후·연료비 단가만큼만 추가됩니다.`;
  }

  return {
    valid: true,
    monthlyKwh,
    dailyKwh,
    hourlyKwh,
    baseKwh,
    combinedKwh,
    baseBill,
    combinedBill,
    addedMonthlyCost,
    addedDailyCost,
    addedHourlyCost,
    marginalUnitPrice,
    tierJumped,
    tierChangeNote,
  };
}

/** 여러 가전 합산 시 총 전력량 및 가전별 분담 요금 계산 */
export function calculateMultiAppliances(input: MultiApplianceInput): MultiApplianceResult {
  const baseKwh = Number.isFinite(input.baseKwh) ? Math.max(0, round2(input.baseKwh)) : 0;
  const baseBill = calculateMonthlyBill({
    kwh: baseKwh,
    voltage: input.voltage,
    season: input.season,
    welfareDiscount: input.welfareDiscount,
  });

  const computedRaw = input.items.map((item) => ({
    ...item,
    monthlyKwh: calcMonthlyKwh(item.watts, item.hoursPerDay, item.daysPerMonth, item.count),
  }));

  const appliancesTotalKwh = round2(computedRaw.reduce((sum, x) => sum + x.monthlyKwh, 0));
  if (appliancesTotalKwh <= 0) {
    return {
      valid: false,
      items: computedRaw.map((x) => ({ ...x, sharePct: 0, estimatedCostShare: 0 })),
      appliancesTotalKwh: 0,
      baseKwh,
      combinedKwh: baseKwh,
      baseBill,
      combinedBill: baseBill,
      addedMonthlyCost: 0,
      tierJumped: false,
    };
  }

  const combinedKwh = round2(baseKwh + appliancesTotalKwh);
  const combinedBill = calculateMonthlyBill({
    kwh: combinedKwh,
    voltage: input.voltage,
    season: input.season,
    welfareDiscount: input.welfareDiscount,
  });

  const addedMonthlyCost = Math.max(0, combinedBill.totalBill - baseBill.totalBill);
  const tierJumped = baseKwh > 0 && combinedBill.tier > baseBill.tier;

  const items: MultiApplianceItemResult[] = computedRaw.map((item) => {
    const ratio = appliancesTotalKwh > 0 ? item.monthlyKwh / appliancesTotalKwh : 0;
    return {
      ...item,
      sharePct: round1(ratio * 100),
      estimatedCostShare: Math.round(addedMonthlyCost * ratio),
    };
  });

  return {
    valid: true,
    items,
    appliancesTotalKwh,
    baseKwh,
    combinedKwh,
    baseBill,
    combinedBill,
    addedMonthlyCost,
    tierJumped,
  };
}
