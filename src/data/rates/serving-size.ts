/**
 * 고기·쌀 인분 및 쌀 포대 소비기간 산정 기준 데이터
 *
 * 공식 근거 (2027-01-01 검증)
 * 1. 쌀·밥 1인분 기준
 *    - 식품의약품안전처 고시 「식품등의 표시기준」 [표 3] 1회 섭취참고량: 즉석밥(쌀밥) 210g
 *    - 보건복지부·한국영양학회 「2025 한국인 영양소 섭취기준(KDRI)」 곡류 1회 분량: 생쌀 90g → 밥 210g
 *    - 농촌진흥청 국립식량과학원·농사로 계량 기준:
 *      · 180ml 종이컵(또는 전기밥솥 계량컵 1합) 깎아 담은 생쌀 1컵 ≈ 150g (1인분 90g ≈ 0.6컵)
 *      · 물 비율(생쌀 무게 대비): 전기밥솥 백미(불리지 않음) 1.2배, 불린 쌀·압력밥솥 1.05배,
 *        잡곡·현미밥 1.3배, 죽 5.5배
 * 2. 가구당 쌀 소비량 기준
 *    - 국가데이터처(통계청) 「양곡소비량조사」 (2025 양곡연도, 2026년 1월 발표):
 *      · 가구부문 1인당 연간 쌀 소비량 53.9kg (1일 평균 147.7g)
 * 3. 정육 중량 단위 및 고기 인분 기준
 *    - 산업통상자원부 「계량에 관한 법률」 및 「축산물 위생관리법」 (식육 표시기준):
 *      · 상거래 법정계량단위는 g·kg이며 100g당 가격 표시 의무 (관습적 정육 1근 = 600g은 비법정단위)
 *    - 축산물품질평가원 유통·조리 실전 기준 및 영양 1회 분량(단백질찬 60g) 구분:
 *      · 구이·수육·갈비찜·불고기·샤브샤브 등 요리 형태별 성인 1인 실전 구매 중량과
 *        조리 수율(구이·수육 수분 감량, 갈비 뼈·지방 손질 가식부 비율)을 함께 반영.
 */

export type MeatCategoryId =
  | "porkBelly"
  | "beefGrill"
  | "galbi"
  | "suyuk"
  | "bulgogi"
  | "shabu";

export type AppetiteLevel = "light" | "normal" | "hearty";

export type RicePortionId = "small" | "standard" | "large";

export type RiceCookModeId = "whiteElectric" | "whitePressure" | "multigrain" | "porridge";

/** 정육 관습 1근 (g, 법정계량단위 환산 참고용) */
export const GEUN_GRAMS = 600;

/** 180ml 종이컵·전기밥솥 계량컵(1합) 깎아 담은 생쌀 무게 (g) */
export const RICE_CUP_GRAMS = 150;

/** 일반 종이컵 1컵 부피 (ml) */
export const PAPER_CUP_ML = 180;

/** 식약처 1회 섭취참고량 · 시중 즉석밥 1개 기준 무게 (g) */
export const INSTANT_RICE_GRAMS = 210;

/** 통계청(국가데이터처) 2025 양곡연도 가구부문 1인당 하루 평균 쌀 소비량 (g) */
export const KOSTAT_DAILY_RICE_GRAMS = 147.7;

/** 어린이·소식 인원의 성인 대비 섭취 비율 */
export const CHILD_MEAT_RATIO = 0.55;
export const CHILD_RICE_RATIO = 0.6;

/** 밥·찌개·면 등 곁들임 메뉴가 푸짐할 때 고기 소비량 보정 계수 (-15%) */
export const SIDE_DISH_DISCOUNT = 0.85;

/** 도정 쌀 권장 신선 소비 기간 (일, 약 2개월) */
export const RICE_FRESH_DAYS = 60;

export interface MeatTypeSpec {
  id: MeatCategoryId;
  label: string;
  shortLabel: string;
  /** 성인 1인 보통 기준 생고기 구매량 (g) */
  basePerAdultG: number;
  /** 조리·손질 후 가식부 예상 비율 (0~1) */
  cookedYieldRatio: number;
  /** 조리 감량·가식부 설명 */
  yieldNote: string;
  /** 시중 정육 대표 소포장 1팩 무게 (g) */
  packSizeG: number;
  /** 100g당 참고 단가 플레이스홀더 (원) */
  samplePrice100g: number;
  tip: string;
}

export const MEAT_TYPES: Record<MeatCategoryId, MeatTypeSpec> = {
  porkBelly: {
    id: "porkBelly",
    label: "삼겹살 · 목살 구이",
    shortLabel: "삼겹·목살",
    basePerAdultG: 250,
    cookedYieldRatio: 0.72,
    yieldNote: "구울 때 기름·수분 약 28% 감량",
    packSizeG: 500,
    samplePrice100g: 2_600,
    tip: "집에서 구워 먹을 때는 성인 1인당 250g(캠핑·야외는 300g 이상)이 넉넉합니다. 삼겹살은 기름이 많이 빠지므로 목살과 반반 섞어 사면 체감 양이 더 든든해요.",
  },
  beefGrill: {
    id: "beefGrill",
    label: "소고기 구이 (등심 · 살치 · 부채살)",
    shortLabel: "소고기 구이",
    basePerAdultG: 200,
    cookedYieldRatio: 0.78,
    yieldNote: "구울 때 육즙·수분 약 22% 감량",
    packSizeG: 300,
    samplePrice100g: 11_000,
    tip: "소고기 구이는 마블링과 포만감이 높아 돼지고기보다 1인당 50g 정도 적게 잡습니다. 등심·꽃등심처럼 기름진 부위는 180~200g, 안심·채끝처럼 담백한 부위는 200~250g을 기준으로 하세요.",
  },
  galbi: {
    id: "galbi",
    label: "갈비 · 갈비찜 (뼈 · 양념 포함)",
    shortLabel: "갈비·갈비찜",
    basePerAdultG: 350,
    cookedYieldRatio: 0.65,
    yieldNote: "뼈·지방 손질 후 가식부 약 65%",
    packSizeG: 1000,
    samplePrice100g: 4_500,
    tip: "뼈가 붙은 소갈비·돼지갈비·LA갈비는 뼈와 손질 지방이 전체 무게의 30~35%를 차지합니다. 명절 손님상이나 갈비찜은 생갈비 기준 성인 1인당 350~400g을 잡아야 부족하지 않아요.",
  },
  suyuk: {
    id: "suyuk",
    label: "수육 · 보쌈 (통삼겹 · 앞다리 · 목살)",
    shortLabel: "수육·보쌈",
    basePerAdultG: 300,
    cookedYieldRatio: 0.72,
    yieldNote: "삶을 때 수분·지방 약 28% 수축",
    packSizeG: 600,
    samplePrice100g: 2_200,
    tip: "수육은 삶는 과정에서 무게가 약 25~30% 줄어듭니다. 생고기 1.2kg(2근)을 삶아야 완성 무게가 약 860g이 되어 성인 4명이 넉넉하게 먹을 수 있습니다.",
  },
  bulgogi: {
    id: "bulgogi",
    label: "불고기 · 제육볶음 (채소 곁들임)",
    shortLabel: "불고기·제육",
    basePerAdultG: 200,
    cookedYieldRatio: 0.85,
    yieldNote: "양념·채소와 함께 조리해 감량 적음",
    packSizeG: 500,
    samplePrice100g: 3_200,
    tip: "불고기와 제육볶음은 양파·대파·버섯·당면과 밥을 곁들여 먹으므로 성인 1인당 생고기 200g(4인 800g)이면 충분합니다. 반찬으로 가볍게 낼 때는 150g 기준으로 줄여도 돼요.",
  },
  shabu: {
    id: "shabu",
    label: "샤브샤브 · 전골 (얇은 소고기 · 대패)",
    shortLabel: "샤브·전골",
    basePerAdultG: 150,
    cookedYieldRatio: 0.88,
    yieldNote: "짧게 데쳐 조리 감량 약 12%",
    packSizeG: 300,
    samplePrice100g: 4_800,
    tip: "샤브샤브는 채소·버섯·칼국수·죽까지 이어지므로 성인 1인당 150g이 표준입니다. 고기 위주로 즐기는 모임이라면 식사량을 '넉넉히'로 올려 1인당 190~200g으로 준비하세요.",
  },
};

export const MEAT_TYPE_LIST: readonly MeatTypeSpec[] = [
  MEAT_TYPES.porkBelly,
  MEAT_TYPES.beefGrill,
  MEAT_TYPES.galbi,
  MEAT_TYPES.suyuk,
  MEAT_TYPES.bulgogi,
  MEAT_TYPES.shabu,
];

export const APPETITE_OPTIONS: readonly {
  id: AppetiteLevel;
  label: string;
  multiplier: number;
  hint: string;
}[] = [
  { id: "light", label: "가볍게 (×0.8)", multiplier: 0.8, hint: "식사 반찬 · 소식 모임" },
  { id: "normal", label: "보통 (×1.0)", multiplier: 1.0, hint: "가정식 · 일반 모임 표준" },
  { id: "hearty", label: "넉넉히·캠핑 (×1.25)", multiplier: 1.25, hint: "캠핑 · 대식가 · 여유 구매" },
];

export interface MeatPreset {
  label: string;
  meatType: MeatCategoryId;
  adults: number;
  children: number;
  appetite: AppetiteLevel;
  withRichSides: boolean;
}

export const MEAT_PRESETS: readonly MeatPreset[] = [
  { label: "4인 가족 삼겹살", meatType: "porkBelly", adults: 2, children: 2, appetite: "normal", withRichSides: false },
  { label: "캠핑 4인 바비큐", meatType: "porkBelly", adults: 4, children: 0, appetite: "hearty", withRichSides: false },
  { label: "명절 갈비찜 (8명)", meatType: "galbi", adults: 6, children: 2, appetite: "normal", withRichSides: true },
  { label: "집들이 수육 (6명)", meatType: "suyuk", adults: 6, children: 0, appetite: "normal", withRichSides: true },
  { label: "소고기 4인 저녁", meatType: "beefGrill", adults: 4, children: 0, appetite: "normal", withRichSides: false },
];

export interface RicePortionSpec {
  id: RicePortionId;
  label: string;
  /** 성인 1인 생쌀 무게 (g) */
  rawGrams: number;
  hint: string;
}

export const RICE_PORTIONS: Record<RicePortionId, RicePortionSpec> = {
  small: { id: "small", label: "적게 (75g)", rawGrams: 75, hint: "가벼운 한 공기 · 완성 밥 약 175g" },
  standard: { id: "standard", label: "표준 1공기 (90g)", rawGrams: 90, hint: "식약처·즉석밥 기준 · 완성 밥 약 210g" },
  large: { id: "large", label: "넉넉히 (115g)", rawGrams: 115, hint: "곱빼기 한 공기 · 완성 밥 약 270g" },
};

export const RICE_PORTION_LIST: readonly RicePortionSpec[] = [
  RICE_PORTIONS.small,
  RICE_PORTIONS.standard,
  RICE_PORTIONS.large,
];

export interface RiceCookModeSpec {
  id: RiceCookModeId;
  label: string;
  shortLabel: string;
  /** 생쌀 무게 대비 권장 물 비율 (g→ml) */
  waterWeightRatio: number;
  /** 생쌀 무게 대비 완성 밥 무게 배수 */
  cookedWeightRatio: number;
  tip: string;
}

export const RICE_COOK_MODES: Record<RiceCookModeId, RiceCookModeSpec> = {
  whiteElectric: {
    id: "whiteElectric",
    label: "백미 (전기밥솥 · 불리지 않음)",
    shortLabel: "전기밥솥 백미",
    waterWeightRatio: 1.2,
    cookedWeightRatio: 2.333,
    tip: "농촌진흥청 표준 기준은 생쌀 무게의 1.2배입니다. 햅쌀은 수분이 많아 물을 약 10% 줄이고, 도정한 지 오래된 묵은쌀은 10% 넉넉하게 잡으세요.",
  },
  whitePressure: {
    id: "whitePressure",
    label: "백미 (30분 불린 쌀 · 압력밥솥)",
    shortLabel: "불린 쌀·압력솥",
    waterWeightRatio: 1.05,
    cookedWeightRatio: 2.333,
    tip: "쌀을 30분 이상 불렸거나 압력밥솥·IH 압력 취사에서는 수증기 손실이 적으므로 쌀 무게의 1.0~1.05배(부피 1:1) 수준으로 물을 맞추면 고슬고슬하게 지어집니다.",
  },
  multigrain: {
    id: "multigrain",
    label: "잡곡 · 현미밥 (30분+ 불림)",
    shortLabel: "잡곡·현미밥",
    waterWeightRatio: 1.3,
    cookedWeightRatio: 2.4,
    tip: "현미·보리·콩은 백미보다 물을 더 흡수합니다. 최소 30분~1시간 불린 뒤 백미보다 물을 10~15% 더 넣고 잡곡 취사 모드를 사용하세요.",
  },
  porridge: {
    id: "porridge",
    label: "흰죽 · 영양죽 (냄비·죽 모드)",
    shortLabel: "죽",
    waterWeightRatio: 5.5,
    cookedWeightRatio: 6.0,
    tip: "죽은 생쌀 무게의 5~6배 물을 잡아 약불에서 천천히 저어 끓입니다. 묽은 미음 형태를 원하면 물을 6~7배까지 늘리세요.",
  },
};

export const RICE_COOK_MODE_LIST: readonly RiceCookModeSpec[] = [
  RICE_COOK_MODES.whiteElectric,
  RICE_COOK_MODES.whitePressure,
  RICE_COOK_MODES.multigrain,
  RICE_COOK_MODES.porridge,
];

export const RICE_PRESETS: readonly {
  label: string;
  adults: number;
  children: number;
  portion: RicePortionId;
  cookMode: RiceCookModeId;
}[] = [
  { label: "자취 1인분", adults: 1, children: 0, portion: "standard", cookMode: "whiteElectric" },
  { label: "부부 2인분", adults: 2, children: 0, portion: "standard", cookMode: "whiteElectric" },
  { label: "4인 가족", adults: 2, children: 2, portion: "standard", cookMode: "whiteElectric" },
  { label: "명절 손님 8인분", adults: 6, children: 2, portion: "standard", cookMode: "whiteElectric" },
  { label: "잡곡 4인분", adults: 4, children: 0, portion: "standard", cookMode: "multigrain" },
];

export const RICE_BAG_PRESETS: readonly number[] = [4, 10, 20];

export const SERVING_SIZE_META = {
  lastVerified: "2027-01-01",
  lawSummary: "식약처 1회 섭취참고량 · 농촌진흥청 계량기준 · 통계청 양곡소비량조사 기준",
  sources: [
    {
      name: "식품의약품안전처 고시 「식품등의 표시기준」 [표 3] 1회 섭취참고량 (즉석밥 210g)",
      url: "https://www.law.go.kr/행정규칙/식품등의표시기준",
    },
    {
      name: "보건복지부·한국영양학회 「2025 한국인 영양소 섭취기준(KDRI)」 (곡류·육류 1회 분량)",
      url: "https://www.kns.or.kr",
    },
    {
      name: "농촌진흥청 농사로 — 쌀 계량·물 비율 및 밥 짓기 표준",
      url: "https://www.nongsaro.go.kr",
    },
    {
      name: "통계청(국가데이터처) 「양곡소비량조사」 (1인당 연간 쌀 소비량 53.9kg · 일 147.7g)",
      url: "https://kostat.go.kr",
    },
    {
      name: "산업통상자원부 「계량에 관한 법률」 및 「축산물 위생관리법」 (법정계량단위 g·kg 표시 기준)",
      url: "https://www.law.go.kr/법령/계량에관한법률",
    },
  ],
};
