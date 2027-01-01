/**
 * 고기·쌀 인분 및 쌀 포대 소비기간 계산 로직 (순수 함수)
 *
 * - 고기 인분: 요리 형태별 성인 1인 기준(g) × 식사량 배수 × 곁들임 보정 × 환산 인원
 *   → 구매 총량(g·kg), 정육 관습 1근(600g) 환산, 조리 후 예상 가식부, 팩 수, 100g 단가 기준 예상 비용,
 *     동일 인원 기준 함께 지을 밥(생쌀·종이컵) 산출
 * - 쌀·밥 계량: 식약처 210g(생쌀 90g)·농촌진흥청 종이컵(150g/180ml)·물 비율(1.05~5.5배) 기준
 * - 쌀 포대 소비기간: 직접 입력(끼니 수) 또는 통계청 양곡소비량조사(1인 일 147.7g) 기준
 */
import {
  APPETITE_OPTIONS,
  CHILD_MEAT_RATIO,
  CHILD_RICE_RATIO,
  GEUN_GRAMS,
  INSTANT_RICE_GRAMS,
  KOSTAT_DAILY_RICE_GRAMS,
  MEAT_TYPES,
  PAPER_CUP_ML,
  RICE_COOK_MODES,
  RICE_CUP_GRAMS,
  RICE_FRESH_DAYS,
  RICE_PORTIONS,
  SIDE_DISH_DISCOUNT,
  type AppetiteLevel,
  type MeatCategoryId,
  type RiceCookModeId,
  type RicePortionId,
} from "@/data/rates/serving-size";

export interface MeatServingInput {
  meatType: MeatCategoryId;
  adults: number;
  children: number;
  appetite: AppetiteLevel;
  /** 밥·찌개·면 등 곁들임이 푸짐할 때 -15% 보정 */
  withRichSides?: boolean;
  /** 선택 입력: 100g당 가격(원) */
  pricePer100g?: number;
}

export interface MeatServingResult {
  valid: boolean;
  meatType: MeatCategoryId;
  meatLabel: string;
  totalPeople: number;
  /** 어린이 가중치(0.55)를 반영한 성인 환산 인원 */
  effectiveAdults: number;
  /** 보정 후 성인 1인당 생고기 기준량 (g) */
  perAdultGrams: number;
  /** 보정 후 어린이 1인당 생고기 기준량 (g) */
  perChildGrams: number;
  /** 총 구매 권장 중량 (g, 10g 단위 반올림) */
  totalGrams: number;
  /** 총 구매 권장 중량 (kg, 소수 둘째 자리) */
  totalKg: number;
  /** 정육 관습 1근(600g) 환산 (소수 첫째 자리) */
  geun: number;
  /** 조리·손질 후 예상 실중량 / 가식부 (g) */
  cookedGrams: number;
  cookedYieldPct: number;
  yieldNote: string;
  /** 시중 소포장(packSizeG) 기준 권장 구매 팩 수 및 남는 여유량(g) */
  packSizeG: number;
  recommendedPacks: number;
  packSurplusG: number;
  /** 100g 단가 입력 시 예상 비용 */
  estimatedCost: number;
  costPerAdult: number;
  costPerPerson: number;
  /** 같은 인원이 표준 1공기씩 먹을 때 함께 지을 쌀 참고치 */
  companionRiceGrams: number;
  companionRiceCups: number;
  companionWaterMl: number;
  tip: string;
}

export interface RiceServingInput {
  adults: number;
  children: number;
  portion: RicePortionId;
  cookMode: RiceCookModeId;
}

export interface RiceServingResult {
  valid: boolean;
  totalPeople: number;
  /** 어린이 가중치(0.6)를 반영한 성인 환산 인분 */
  effectiveServings: number;
  /** 필요 생쌀 무게 (g) */
  rawRiceGrams: number;
  /** 필요 생쌀 무게 (kg) */
  rawRiceKg: number;
  /** 180ml 종이컵 / 전기밥솥 계량컵(1합, 150g) 기준 컵 수 */
  riceCups: number;
  /** 권장 물 양 (ml, 10ml 단위 반올림) */
  waterMl: number;
  /** 권장 물 양 (180ml 종이컵 컵 수) */
  waterCups: number;
  /** 완성 밥 예상 무게 (g) */
  cookedRiceGrams: number;
  /** 시중 즉석밥(210g) 환산 개수 */
  instantRicePacks: number;
  /** 1인(성인) 기준 생쌀 무게 (g) */
  perAdultRawG: number;
  cookModeLabel: string;
  tip: string;
}

export interface RiceBagInput {
  /** 쌀 포대 무게 (kg) */
  bagKg: number;
  adults: number;
  children: number;
  /** true이면 통계청 1인 일평균(147.7g) 기준, false이면 하루 집밥 끼니 수 기준 */
  useKostatAverage: boolean;
  /** 1인당 하루 집밥 끼니 수 (0.5 ~ 3) */
  mealsPerDay: number;
  portion: RicePortionId;
}

export interface RiceBagResult {
  valid: boolean;
  bagKg: number;
  bagGrams: number;
  totalPeople: number;
  effectivePeople: number;
  /** 포대 전체로 지을 수 있는 표준 공기 수 */
  totalBowls: number;
  /** 포대 전체 종이컵 수 (150g/컵) */
  totalCups: number;
  /** 하루 가구 생쌀 소비량 (g) */
  dailyGrams: number;
  /** 예상 소비 일수 (소수 첫째 자리) */
  days: number;
  /** 예상 소비 주수 */
  weeks: number;
  /** 예상 소비 개월수 (30일 기준) */
  months: number;
  /** 도정 후 권장 소비기한(60일) 초과 여부 */
  exceedsFreshPeriod: boolean;
  /** 가구 소비 속도에 맞는 권장 포대 크기 (kg) */
  recommendedBagKg: 4 | 10 | 20;
  freshnessNote: string;
}

function clampCount(n: number, max: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(Math.floor(n), max);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** g 숫자를 "1.2kg (1,200g)" 또는 "800g" 형태로 깔끔하게 포맷 */
export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    const kg = round2(grams / 1000);
    return `${kg}kg`;
  }
  return `${Math.round(grams).toLocaleString("ko-KR")}g`;
}

/** 고기 인분·구매량 계산 */
export function calculateMeatServing(input: MeatServingInput): MeatServingResult {
  const spec = MEAT_TYPES[input.meatType];
  const appetiteObj = APPETITE_OPTIONS.find((a) => a.id === input.appetite) ?? APPETITE_OPTIONS[1];
  const adults = clampCount(input.adults, 100);
  const children = clampCount(input.children, 100);
  const totalPeople = adults + children;
  const valid = totalPeople > 0;

  const sideFactor = input.withRichSides ? SIDE_DISH_DISCOUNT : 1;
  const combinedFactor = appetiteObj.multiplier * sideFactor;
  const perAdultGrams = Math.round(spec.basePerAdultG * combinedFactor);
  const perChildGrams = Math.round(perAdultGrams * CHILD_MEAT_RATIO);

  const effectiveAdults = round2(adults + children * CHILD_MEAT_RATIO);
  const rawTotalG = effectiveAdults * spec.basePerAdultG * combinedFactor;
  const totalGrams = valid ? Math.max(10, Math.round(rawTotalG / 10) * 10) : 0;
  const totalKg = round2(totalGrams / 1000);
  const geun = round1(totalGrams / GEUN_GRAMS);

  const cookedGrams = valid ? Math.round((totalGrams * spec.cookedYieldRatio) / 10) * 10 : 0;
  const cookedYieldPct = Math.round(spec.cookedYieldRatio * 100);

  const recommendedPacks = valid ? Math.ceil(totalGrams / spec.packSizeG) : 0;
  const packSurplusG = valid ? recommendedPacks * spec.packSizeG - totalGrams : 0;

  const pricePer100g =
    input.pricePer100g && Number.isFinite(input.pricePer100g) && input.pricePer100g > 0
      ? Math.min(input.pricePer100g, 1_000_000)
      : 0;
  const estimatedCost = valid && pricePer100g > 0 ? Math.round((totalGrams / 100) * pricePer100g) : 0;
  const costPerAdult = adults > 0 && estimatedCost > 0 ? Math.round(estimatedCost / adults) : 0;
  const costPerPerson = totalPeople > 0 && estimatedCost > 0 ? Math.round(estimatedCost / totalPeople) : 0;

  const companionRice = calculateRiceServing({
    adults,
    children,
    portion: "standard",
    cookMode: "whiteElectric",
  });

  return {
    valid,
    meatType: input.meatType,
    meatLabel: spec.label,
    totalPeople,
    effectiveAdults,
    perAdultGrams,
    perChildGrams,
    totalGrams,
    totalKg,
    geun,
    cookedGrams,
    cookedYieldPct,
    yieldNote: spec.yieldNote,
    packSizeG: spec.packSizeG,
    recommendedPacks,
    packSurplusG,
    estimatedCost,
    costPerAdult,
    costPerPerson,
    companionRiceGrams: companionRice.rawRiceGrams,
    companionRiceCups: companionRice.riceCups,
    companionWaterMl: companionRice.waterMl,
    tip: spec.tip,
  };
}

/** 쌀·밥 인분 및 물 계량 계산 */
export function calculateRiceServing(input: RiceServingInput): RiceServingResult {
  const portionSpec = RICE_PORTIONS[input.portion];
  const modeSpec = RICE_COOK_MODES[input.cookMode];
  const adults = clampCount(input.adults, 100);
  const children = clampCount(input.children, 100);
  const totalPeople = adults + children;
  const valid = totalPeople > 0;

  const effectiveServings = round2(adults + children * CHILD_RICE_RATIO);
  const rawRiceGrams = valid ? Math.round(effectiveServings * portionSpec.rawGrams) : 0;
  const rawRiceKg = round2(rawRiceGrams / 1000);
  const riceCups = round1(rawRiceGrams / RICE_CUP_GRAMS);

  const waterMl = valid ? Math.round((rawRiceGrams * modeSpec.waterWeightRatio) / 10) * 10 : 0;
  const waterCups = round1(waterMl / PAPER_CUP_ML);

  const cookedRiceGrams = valid ? Math.round(rawRiceGrams * modeSpec.cookedWeightRatio) : 0;
  const instantRicePacks = round1(cookedRiceGrams / INSTANT_RICE_GRAMS);

  return {
    valid,
    totalPeople,
    effectiveServings,
    rawRiceGrams,
    rawRiceKg,
    riceCups,
    waterMl,
    waterCups,
    cookedRiceGrams,
    instantRicePacks,
    perAdultRawG: portionSpec.rawGrams,
    cookModeLabel: modeSpec.label,
    tip: modeSpec.tip,
  };
}

/** 쌀 한 포대(4kg·10kg·20kg) 소비 기간 계산 */
export function calculateRiceBagDuration(input: RiceBagInput): RiceBagResult {
  const bagKg = Number.isFinite(input.bagKg) && input.bagKg > 0 ? Math.min(input.bagKg, 100) : 0;
  const adults = clampCount(input.adults, 30);
  const children = clampCount(input.children, 30);
  const totalPeople = adults + children;
  const portionSpec = RICE_PORTIONS[input.portion];
  const mealsPerDay =
    Number.isFinite(input.mealsPerDay) && input.mealsPerDay > 0
      ? Math.min(input.mealsPerDay, 5)
      : 0;

  const valid = bagKg > 0 && totalPeople > 0 && (input.useKostatAverage || mealsPerDay > 0);
  const bagGrams = Math.round(bagKg * 1000);
  const effectivePeople = round2(adults + children * CHILD_RICE_RATIO);

  const dailyGrams = valid
    ? Math.round(
        input.useKostatAverage
          ? effectivePeople * KOSTAT_DAILY_RICE_GRAMS
          : effectivePeople * portionSpec.rawGrams * mealsPerDay,
      )
    : 0;

  const totalBowls = bagGrams > 0 ? Math.floor(bagGrams / portionSpec.rawGrams) : 0;
  const totalCups = round1(bagGrams / RICE_CUP_GRAMS);
  const days = valid && dailyGrams > 0 ? round1(bagGrams / dailyGrams) : 0;
  const weeks = round1(days / 7);
  const months = round1(days / 30);
  const exceedsFreshPeriod = days > RICE_FRESH_DAYS;

  // 45~60일 안에 소비 가능한 최대 포대 크기 추천
  const sixtyDayKg = (dailyGrams * RICE_FRESH_DAYS) / 1000;
  const recommendedBagKg: 4 | 10 | 20 = sixtyDayKg >= 16 ? 20 : sixtyDayKg >= 7 ? 10 : 4;

  const freshnessNote = !valid
    ? ""
    : exceedsFreshPeriod
      ? `예상 소비 기간이 약 ${months}개월(${Math.round(days)}일)로 도정 후 권장 신선 기간(1~2개월)을 넘습니다. ${recommendedBagKg}kg 소포장으로 자주 사거나, 밀폐 용기에 소분해 냉장(4~15℃) 보관하는 편이 밥맛 유지에 유리해요.`
      : `예상 소비 기간이 약 ${Math.round(days)}일(${months}개월)로 도정 후 1~2개월 안에 신선하게 다 드실 수 있는 적정 용량입니다. 서늘하고 습기가 적은 곳에 밀폐 보관하세요.`;

  return {
    valid,
    bagKg,
    bagGrams,
    totalPeople,
    effectivePeople,
    totalBowls,
    totalCups,
    dailyGrams,
    days,
    weeks,
    months,
    exceedsFreshPeriod,
    recommendedBagKg,
    freshnessNote,
  };
}
