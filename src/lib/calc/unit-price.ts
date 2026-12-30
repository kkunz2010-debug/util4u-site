/**
 * 단위가격 비교 계산 로직 (순수 함수)
 *
 * - 기준: 산업통상자원부 고시 「가격표시제 실시요령」 제8조 (1원 미만 반올림)
 * - 서로 다른 단위(g↔kg, ml↔L, m↔cm, 개·매)를 기본단위로 자동 환산하고,
 *   판매가 − 할인 + 배송비 기준의 실제 단위가격과 순수 상품가 단위가격을 함께 계산한다.
 */
import { DIMENSIONS, type UnitCode, type UnitDimension } from "@/data/rates/unit-price";
import { comma } from "@/lib/format";

export interface UnitPriceItemInput {
  id: string;
  name: string;
  /** 판매가 (원) */
  price: number;
  /** 할인·쿠폰·적립 (원, 기본 0) */
  discount?: number;
  /** 배송비 (원, 기본 0) */
  shipping?: number;
  /** 1개(1병·1롤·1팩)당 용량·길이·매수 */
  amount: number;
  /** 입력 단위 */
  unit: UnitCode;
  /** 묶음 수량 (기본 1) */
  packCount?: number;
}

export interface UnitPriceComparisonInput {
  dimension: UnitDimension;
  /** 기준단위 크기 (기본단위 기준, 예: 100g → 100, 10m → 10, 1매 → 1) */
  displayBase: number;
  items: readonly UnitPriceItemInput[];
}

export interface UnitPriceItemResult {
  id: string;
  name: string;
  valid: boolean;
  price: number;
  discount: number;
  shipping: number;
  /** 실결제 금액 = max(0, price - discount + shipping) */
  effectivePrice: number;
  /** 입력 단위 */
  unit: UnitCode;
  /** 묶음 수량 */
  packCount: number;
  /** 기본단위(g / ml / m / 개·매) 기준 총량 */
  totalBaseQty: number;
  /** 실결제 기준 정확한 단위가격 (소수 포함, 원) */
  unitPriceExact: number;
  /** 가격표시제 실시요령 제8조 기준 1원 미만 반올림 단위가격 (원) */
  unitPriceRounded: number;
  /** 배송비·할인 제외 순수 상품가 기준 단위가격 (원) */
  priceOnlyUnitExact: number;
  /** 순위 (1부터 시작, 유효하지 않으면 0) */
  rank: number;
  /** 최저가 여부 (동률 포함) */
  isBest: boolean;
  /** 최저가 대비 기준단위당 추가 비용 (원, 정밀값) */
  diffPerUnit: number;
  /** 최저가 대비 비싼 비율 (%, 예: 25.5) */
  diffPct: number;
  /** 이 상품의 총량만큼 최저가 상품으로 구매할 때 절약되는 금액 (원) */
  extraCostForOwnQty: number;
}

export interface UnitPriceComparisonResult {
  dimension: UnitDimension;
  displayBase: number;
  displayUnitLabel: string;
  items: UnitPriceItemResult[];
  validCount: number;
  bestIds: string[];
  bestUnitPriceExact: number;
  bestUnitPriceRounded: number;
  /** 유효 상품이 2개 이상이고 모든 상품의 단위가격이 사실상 동일할 때 true */
  allTied: boolean;
  /** 최고가 상품 대비 최저가 상품의 절감률 (%) */
  savingPctVsWorst: number;
  /** 배송비·할인 포함 여부에 따라 최저가 1등 상품이 바뀌었는지 여부 */
  shippingFlipped: boolean;
  /** 비교 상품 중 최대 총량 (기본단위 기준) */
  maxBaseQty: number;
  /** 최대 총량 기준으로 최고가 대신 최저가를 고를 때 아끼는 금액 (원) */
  maxSavingAtLargestQty: number;
}

const TIE_EPSILON = 1e-4;

function getUnitFactor(dimension: UnitDimension, unit: UnitCode): number {
  const found = DIMENSIONS[dimension].units.find((u) => u.code === unit);
  return found ? found.toBase : 1;
}

/** 기준단위 표시 라벨 생성 (예: 100g, 100ml, 10m, 1매, 10개) */
export function getDisplayUnitLabel(
  dimension: UnitDimension,
  displayBase: number,
  items?: readonly UnitPriceItemInput[],
): string {
  if (dimension === "count") {
    const allSheet = items && items.length > 0 && items.every((i) => i.unit === "sheet");
    const allEa = items && items.length > 0 && items.every((i) => i.unit === "ea");
    const suffix = allSheet ? "매" : allEa ? "개" : "개·매";
    return `${comma(displayBase)}${suffix}`;
  }
  const found = DIMENSIONS[dimension].displayBases.find((b) => b.baseAmount === displayBase);
  if (found) return found.label;
  return `${comma(displayBase)}${DIMENSIONS[dimension].baseUnitName}`;
}

/** 총량을 사람이 읽기 쉬운 문자열로 변환 (예: 10,000ml (10L), 810m, 1,000매) */
export function formatTotalQty(
  totalBaseQty: number,
  dimension: UnitDimension,
  unitCode?: UnitCode,
): string {
  if (!Number.isFinite(totalBaseQty) || totalBaseQty <= 0) return "0";
  const fmtDec = (n: number) => {
    const rounded = Math.round(n * 100) / 100;
    return Number.isInteger(rounded) ? comma(rounded) : rounded.toLocaleString("ko-KR", { maximumFractionDigits: 2 });
  };

  if (dimension === "weight") {
    if (totalBaseQty >= 1000) {
      return `${fmtDec(totalBaseQty)}g (${fmtDec(totalBaseQty / 1000)}kg)`;
    }
    return `${fmtDec(totalBaseQty)}g`;
  }
  if (dimension === "volume") {
    if (totalBaseQty >= 1000) {
      return `${fmtDec(totalBaseQty)}ml (${fmtDec(totalBaseQty / 1000)}L)`;
    }
    return `${fmtDec(totalBaseQty)}ml`;
  }
  if (dimension === "length") {
    return `${fmtDec(totalBaseQty)}m`;
  }
  const suffix = unitCode === "sheet" ? "매" : "개";
  return `${fmtDec(totalBaseQty)}${suffix}`;
}

/** 단위가격 정밀 포맷 (100원 미만은 소수 첫째 자리까지 표시해 미세 차이를 구분) */
export function formatUnitPrice(exact: number, forceDecimal = false): string {
  if (!Number.isFinite(exact) || exact <= 0) return "0원";
  if (forceDecimal || exact < 100) {
    const rounded1 = Math.round(exact * 10) / 10;
    if (Number.isInteger(rounded1)) return `${comma(rounded1)}원`;
    return `${rounded1.toLocaleString("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}원`;
  }
  return `${comma(Math.round(exact))}원`;
}

/** 여러 상품의 단위가격을 일괄 계산하고 최저가·차이·배송비 역전 여부를 판정한다 */
export function compareUnitPrices(input: UnitPriceComparisonInput): UnitPriceComparisonResult {
  const displayBase = Number.isFinite(input.displayBase) && input.displayBase > 0
    ? input.displayBase
    : DIMENSIONS[input.dimension].defaultDisplayBase;
  const displayUnitLabel = getDisplayUnitLabel(input.dimension, displayBase, input.items);

  const rawItems: UnitPriceItemResult[] = input.items.map((item, idx) => {
    const price = Number.isFinite(item.price) && item.price > 0 ? item.price : 0;
    const discount = Number.isFinite(item.discount) && (item.discount ?? 0) > 0 ? item.discount! : 0;
    const shipping = Number.isFinite(item.shipping) && (item.shipping ?? 0) > 0 ? item.shipping! : 0;
    const amount = Number.isFinite(item.amount) && item.amount > 0 ? item.amount : 0;
    const packCount = Number.isFinite(item.packCount) && (item.packCount ?? 0) > 0 ? item.packCount! : 1;
    const factor = getUnitFactor(input.dimension, item.unit);
    const totalBaseQty = amount * factor * packCount;
    const effectivePrice = Math.max(0, price - discount + shipping);
    const valid = price > 0 && totalBaseQty > 0;
    const unitPriceExact = valid ? (effectivePrice / totalBaseQty) * displayBase : 0;
    const unitPriceRounded = valid ? Math.round(unitPriceExact) : 0;
    const priceOnlyUnitExact = valid ? (price / totalBaseQty) * displayBase : 0;

    return {
      id: item.id,
      name: item.name.trim() || `상품 ${String.fromCharCode(65 + idx)}`,
      valid,
      price,
      discount,
      shipping,
      effectivePrice,
      unit: item.unit,
      packCount,
      totalBaseQty,
      unitPriceExact,
      unitPriceRounded,
      priceOnlyUnitExact,
      rank: 0,
      isBest: false,
      diffPerUnit: 0,
      diffPct: 0,
      extraCostForOwnQty: 0,
    };
  });

  const validItems = rawItems.filter((x) => x.valid);
  if (validItems.length === 0) {
    return {
      dimension: input.dimension,
      displayBase,
      displayUnitLabel,
      items: rawItems,
      validCount: 0,
      bestIds: [],
      bestUnitPriceExact: 0,
      bestUnitPriceRounded: 0,
      allTied: false,
      savingPctVsWorst: 0,
      shippingFlipped: false,
      maxBaseQty: 0,
      maxSavingAtLargestQty: 0,
    };
  }

  const sorted = [...validItems].sort((a, b) => a.unitPriceExact - b.unitPriceExact);
  const bestUnitPriceExact = sorted[0].unitPriceExact;
  const worstUnitPriceExact = sorted[sorted.length - 1].unitPriceExact;
  const bestUnitPriceRounded = Math.round(bestUnitPriceExact);
  const allTied = validItems.length >= 2 && worstUnitPriceExact - bestUnitPriceExact <= TIE_EPSILON;

  // 순위 계산 (동률 허용)
  const rankMap = new Map<string, number>();
  let currentRank = 1;
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i].unitPriceExact - sorted[i - 1].unitPriceExact > TIE_EPSILON) {
      currentRank = i + 1;
    }
    rankMap.set(sorted[i].id, currentRank);
  }

  // 배송비·할인 제외 기준 1등 판정 (역전 감지용)
  let shippingFlipped = false;
  const hasAnyExtra = validItems.some((x) => x.shipping > 0 || x.discount > 0);
  if (validItems.length >= 2 && hasAnyExtra) {
    const sortedPriceOnly = [...validItems].sort((a, b) => a.priceOnlyUnitExact - b.priceOnlyUnitExact);
    const bestPriceOnlyVal = sortedPriceOnly[0].priceOnlyUnitExact;
    const priceOnlyBestIds = sortedPriceOnly
      .filter((x) => x.priceOnlyUnitExact - bestPriceOnlyVal <= TIE_EPSILON)
      .map((x) => x.id);
    const effectiveBestIds = sorted
      .filter((x) => x.unitPriceExact - bestUnitPriceExact <= TIE_EPSILON)
      .map((x) => x.id);
    const sameSet =
      priceOnlyBestIds.length === effectiveBestIds.length &&
      priceOnlyBestIds.every((id) => effectiveBestIds.includes(id));
    shippingFlipped = !sameSet;
  }

  const maxBaseQty = Math.max(...validItems.map((x) => x.totalBaseQty));
  const bestIds: string[] = [];

  const items = rawItems.map((item) => {
    if (!item.valid) return item;
    const rank = rankMap.get(item.id) ?? 0;
    const isBest = item.unitPriceExact - bestUnitPriceExact <= TIE_EPSILON;
    if (isBest) bestIds.push(item.id);
    const diffPerUnit = isBest ? 0 : item.unitPriceExact - bestUnitPriceExact;
    const diffPct = isBest || bestUnitPriceExact <= 0 ? 0 : (diffPerUnit / bestUnitPriceExact) * 100;
    const extraCostForOwnQty = isBest ? 0 : Math.round((diffPerUnit / displayBase) * item.totalBaseQty);

    return {
      ...item,
      rank,
      isBest,
      diffPerUnit,
      diffPct,
      extraCostForOwnQty,
    };
  });

  const savingPctVsWorst =
    worstUnitPriceExact > 0 && !allTied
      ? ((worstUnitPriceExact - bestUnitPriceExact) / worstUnitPriceExact) * 100
      : 0;
  const maxSavingAtLargestQty = allTied
    ? 0
    : Math.round(((worstUnitPriceExact - bestUnitPriceExact) / displayBase) * maxBaseQty);

  return {
    dimension: input.dimension,
    displayBase,
    displayUnitLabel,
    items,
    validCount: validItems.length,
    bestIds,
    bestUnitPriceExact,
    bestUnitPriceRounded,
    allTied,
    savingPctVsWorst,
    shippingFlipped,
    maxBaseQty,
    maxSavingAtLargestQty,
  };
}
