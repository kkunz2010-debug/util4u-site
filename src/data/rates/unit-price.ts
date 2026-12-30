/**
 * 단위가격 표시 기준 및 장보기 프리셋 데이터
 *
 * 근거 (2026-12-31 검증)
 * - 산업통상자원부 고시 「가격표시제 실시요령」 제8조 (표시단위):
 *   · 제1항: 10진수의 중량·용적·길이·개수 단위(g, kg, ml, L, m, 개, 매 등)로 [별표 2] 표시단위를 원칙으로 표시
 *   · 제2항: 표시단위가격은 1원으로 하며 1원 미만은 반올림(사사오입)하여 표시
 * - 2025년 4월 「가격표시제 실시요령」 개정 (1년 유예 후 2026년 4월 7일 온라인 대규모점포 의무 시행):
 *   · 단위가격 표시 의무 품목 84개 → 114개 확대 (가공식품 76개, 일용잡화 35개, 신선식품 등 포함)
 *   · 연간 거래금액 10조 원 이상 대규모 온라인쇼핑몰 단위가격 표시 의무화
 * - [별표 2] 주요 품목 표시단위:
 *   · 가공식품·가루세제·세탁비누·반려동물 사료: 100g
 *   · 커피(원두·인스턴트 등 액상 제외): 10g
 *   · 생수·우유·음료·액체 세탁세제·주방세제·섬유유연제: 100ml
 *   · 화장지(롤): 10m / 키친타올: 1m
 *   · 물티슈·종이기저귀·생리대: 1매(1개) / 미용티슈(상자): 10매
 */

export type UnitDimension = "weight" | "volume" | "length" | "count";

export type UnitCode = "g" | "kg" | "ml" | "L" | "m" | "cm" | "ea" | "sheet";

export interface UnitOption {
  code: UnitCode;
  label: string;
  /** 기본단위(g / ml / m / ea)로 환산하는 배수 */
  toBase: number;
}

export interface DisplayBaseOption {
  /** 기준단위 크기 (기본단위 기준, 예: 100g → 100, 1kg → 1000) */
  baseAmount: number;
  label: string;
  hint: string;
}

export interface DimensionConfig {
  id: UnitDimension;
  label: string;
  shortLabel: string;
  baseUnitName: string;
  units: readonly UnitOption[];
  defaultUnit: UnitCode;
  displayBases: readonly DisplayBaseOption[];
  defaultDisplayBase: number;
  amountLabel: string;
  packLabel: string;
}

export const DIMENSIONS: Record<UnitDimension, DimensionConfig> = {
  weight: {
    id: "weight",
    label: "무게 (g·kg)",
    shortLabel: "무게",
    baseUnitName: "g",
    units: [
      { code: "g", label: "g", toBase: 1 },
      { code: "kg", label: "kg", toBase: 1000 },
    ],
    defaultUnit: "g",
    displayBases: [
      { baseAmount: 100, label: "100g", hint: "식품·세제·사료 표준" },
      { baseAmount: 10, label: "10g", hint: "커피·조미료 표준" },
      { baseAmount: 1000, label: "1kg", hint: "쌀·과일·대용량" },
    ],
    defaultDisplayBase: 100,
    amountLabel: "1개당 무게",
    packLabel: "묶음 수량",
  },
  volume: {
    id: "volume",
    label: "부피 (ml·L)",
    shortLabel: "부피",
    baseUnitName: "ml",
    units: [
      { code: "ml", label: "ml", toBase: 1 },
      { code: "L", label: "L", toBase: 1000 },
    ],
    defaultUnit: "ml",
    displayBases: [
      { baseAmount: 100, label: "100ml", hint: "생수·음료·액체세제 표준" },
      { baseAmount: 10, label: "10ml", hint: "화장품·소용량" },
      { baseAmount: 1000, label: "1L", hint: "대용량 음료·세제" },
    ],
    defaultDisplayBase: 100,
    amountLabel: "1개당 용량",
    packLabel: "묶음 수량",
  },
  length: {
    id: "length",
    label: "길이 (m·cm)",
    shortLabel: "길이",
    baseUnitName: "m",
    units: [
      { code: "m", label: "m", toBase: 1 },
      { code: "cm", label: "cm", toBase: 0.01 },
    ],
    defaultUnit: "m",
    displayBases: [
      { baseAmount: 10, label: "10m", hint: "롤 화장지 표준" },
      { baseAmount: 1, label: "1m", hint: "키친타올·호일 표준" },
    ],
    defaultDisplayBase: 10,
    amountLabel: "1롤당 길이",
    packLabel: "롤 수",
  },
  count: {
    id: "count",
    label: "개수·매수",
    shortLabel: "개수·매수",
    baseUnitName: "개",
    units: [
      { code: "sheet", label: "매", toBase: 1 },
      { code: "ea", label: "개", toBase: 1 },
    ],
    defaultUnit: "sheet",
    displayBases: [
      { baseAmount: 1, label: "1개·매", hint: "물티슈·기저귀·달걀 표준" },
      { baseAmount: 10, label: "10개·매", hint: "미용티슈 표준" },
      { baseAmount: 100, label: "100개·매", hint: "대용량 비교" },
    ],
    defaultDisplayBase: 1,
    amountLabel: "1팩당 매수·개수",
    packLabel: "팩·묶음 수",
  },
};

export const DIMENSION_LIST: readonly DimensionConfig[] = [
  DIMENSIONS.weight,
  DIMENSIONS.volume,
  DIMENSIONS.length,
  DIMENSIONS.count,
];

export interface UnitPricePresetItem {
  name: string;
  price: number;
  shipping: number;
  discount: number;
  amount: string;
  unit: UnitCode;
  packCount: string;
}

export interface UnitPricePreset {
  id: string;
  label: string;
  dimension: UnitDimension;
  displayBase: number;
  useExtras: boolean;
  items: readonly UnitPricePresetItem[];
}

/** 자주 비교하는 장보기 예시 프리셋 (쿠팡 등 특정 판매처 가격 아님, 일반적 장보기 사례) */
export const SHOPPING_PRESETS: readonly UnitPricePreset[] = [
  {
    id: "water",
    label: "생수 500ml vs 2L",
    dimension: "volume",
    displayBase: 100,
    useExtras: false,
    items: [
      { name: "생수 500ml × 20병", price: 6_800, shipping: 0, discount: 0, amount: "500", unit: "ml", packCount: "20" },
      { name: "생수 2L × 6병", price: 5_400, shipping: 0, discount: 0, amount: "2", unit: "L", packCount: "6" },
    ],
  },
  {
    id: "toilet-paper",
    label: "화장지 27m×30 vs 30m×24",
    dimension: "length",
    displayBase: 10,
    useExtras: false,
    items: [
      { name: "30롤 (롤당 27m)", price: 16_900, shipping: 0, discount: 0, amount: "27", unit: "m", packCount: "30" },
      { name: "24롤 (롤당 30m)", price: 13_900, shipping: 0, discount: 0, amount: "30", unit: "m", packCount: "24" },
    ],
  },
  {
    id: "detergent",
    label: "액체세제 1.8L vs 3L",
    dimension: "volume",
    displayBase: 100,
    useExtras: true,
    items: [
      { name: "리필 1.8L × 2개", price: 12_900, shipping: 3_000, discount: 0, amount: "1.8", unit: "L", packCount: "2" },
      { name: "대용량 3L × 2개", price: 22_900, shipping: 0, discount: 1_000, amount: "3", unit: "L", packCount: "2" },
    ],
  },
  {
    id: "wipes",
    label: "물티슈 70매 vs 100매",
    dimension: "count",
    displayBase: 1,
    useExtras: false,
    items: [
      { name: "캡형 70매 × 10팩", price: 10_900, shipping: 0, discount: 0, amount: "70", unit: "sheet", packCount: "10" },
      { name: "캡형 100매 × 10팩", price: 13_900, shipping: 0, discount: 0, amount: "100", unit: "sheet", packCount: "10" },
    ],
  },
  {
    id: "shipping-flip",
    label: "배송비 포함 역전 사례",
    dimension: "weight",
    displayBase: 100,
    useExtras: true,
    items: [
      { name: "소용량 500g (유료배송)", price: 5_000, shipping: 3_000, discount: 0, amount: "500", unit: "g", packCount: "1" },
      { name: "대용량 1kg (무료배송)", price: 11_000, shipping: 0, discount: 0, amount: "1", unit: "kg", packCount: "1" },
    ],
  },
];

/** 산업통상자원부 고시 「가격표시제 실시요령」 [별표 2] 주요 품목 공식 표시단위 */
export const STATUTORY_UNIT_TABLE = [
  { group: "생수 · 우유 · 음료", unit: "100ml", examples: "생수, 흰우유, 탄산음료, 주스" },
  { group: "액체 세제 · 유연제", unit: "100ml", examples: "액체 세탁세제, 주방세제, 섬유유연제, 샴푸" },
  { group: "가공식품 · 가루세제 · 사료", unit: "100g", examples: "즉석밥, 라면, 만두, 가루세제, 반려동물 사료" },
  { group: "커피 (원두 · 인스턴트)", unit: "10g", examples: "볶은 원두, 인스턴트·믹스커피 (액상 제외)" },
  { group: "롤 화장지", unit: "10m", examples: "두루마리 화장지 (롤당 길이 × 총 롤 수)" },
  { group: "키친타올 · 호일", unit: "1m", examples: "롤 키친타올, 알루미늄 호일 (매형 예외 허용)" },
  { group: "물티슈 · 기저귀 · 생리대", unit: "1매 · 1개", examples: "물티슈(1매), 종이기저귀·생리대(1개)" },
  { group: "미용티슈 (상자)", unit: "10매", examples: "각티슈, 뽑아쓰는 미용티슈" },
] as const;

export const UNIT_PRICE_META = {
  lastVerified: "2026-12-31",
  lawSummary: "가격표시제 실시요령 제8조·별표 2 (온라인 의무화 2026.4 시행)",
  sources: [
    {
      name: "산업통상자원부 고시 「가격표시제 실시요령」 제8조·별표 2 (국가법령정보센터)",
      url: "https://www.law.go.kr/행정규칙/가격표시제실시요령",
    },
    {
      name: "산업통상자원부 — 온라인쇼핑몰 단위가격 표시 의무화 및 품목 확대(114개)",
      url: "https://www.motie.go.kr",
    },
  ],
};
