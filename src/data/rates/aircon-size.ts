/**
 * 에어컨·제습기·공기청정기 적정 평형 및 용량 산정 기준 데이터
 *
 * 공식 근거 (2026-12-31 검증)
 * 1. 에어컨 (전기냉방기)
 *    - 한국산업표준 KS C 9306 (에어컨디셔너) & 산업통상자원부 고시 「효율관리기자재 운용규정」
 *    - 표준 단위면적당 냉방부하: 123 W/㎡ (1평 = 400/121 ㎡ 기준 약 406.6 W/평)
 *    - 국내 제조사(삼성·LG) 권장 기준: 아파트 거실 스탠드형은 집 전체 공급면적의 약 1/2(50%),
 *      단독주택·구축 빌라는 열손실을 고려해 약 60% 수준, 개별 침실·원룸은 실면적 100% 적용.
 * 2. 제습기 (전기 제습기)
 *    - 한국산업표준 KS C 9317 (전기 제습기, 27℃·상대습도 60% 기준 24시간 정격제습능력 L/day)
 *    - 한국공기청정협회(KACA) 단체표준 SPS-KACA0020-6631 (실내용 제습기 HD 인증, 서울 기준):
 *      · 아파트(공동주택): 0.232 L/㎡·일 (1평당 약 0.767 L/day)
 *      · 단독주택·구축 빌라: 0.308 L/㎡·일 (1평당 약 1.02 L/day)
 * 3. 공기청정기
 *    - 산업통상자원부 고시 「효율관리기자재 운용규정」 (표준사용면적 200㎡ 이하)
 *    - 한국산업표준 KS C 9314 & 한국공기청정협회 단체표준 SPS-KACA002-0132 (CA 인증)
 *    - 표준사용면적은 최대풍량 시험 기준이므로, 실제 주거 환경(자동·중약풍 운전, 문 여닫힘)에서는
 *      사용 공간 실면적의 1.3배(일반 가정) ~ 1.5배(반려동물·요리 잦음·저소음 운전) 여유 용량 권장.
 */

export type SpaceMode = "wholeHome" | "singleRoom";
export type AreaBasis = "supply" | "exclusive";
export type AreaUnit = "pyeong" | "sqm";
export type HousingType = "apartment" | "house" | "officetel";

/** KS C 9306 표준 단위면적당 냉방부하 (W/㎡) */
export const KS_COOLING_WATTS_PER_SQM = 123;

/** 주거 형태별 계수 */
export interface HousingFactor {
  id: HousingType;
  label: string;
  shortLabel: string;
  /** 공급면적 대비 전용면적 추정 비율 (전용률) */
  exclusiveRatio: number;
  /** 집 전체 공급면적 기준 거실 냉방면적 비율 (에어컨) */
  airconSupplyRatio: number;
  /** 개별 방 실면적 입력 시 주거 형태에 따른 냉방 부하 보정 */
  airconRoomFactor: number;
  /** 1㎡당 1일 필요 제습량 (L/㎡·day, KACA 서울 기준) */
  dehumidifierLitersPerSqm: number;
  /** 집 전체 공급면적 기준 거실 공기청정기 적용 면적 비율 */
  purifierLivingSupplyRatio: number;
}

export const HOUSING_FACTORS: Record<HousingType, HousingFactor> = {
  apartment: {
    id: "apartment",
    label: "아파트 · 신축 빌라",
    shortLabel: "아파트",
    exclusiveRatio: 0.75,
    airconSupplyRatio: 0.5,
    airconRoomFactor: 1.0,
    dehumidifierLitersPerSqm: 0.232,
    purifierLivingSupplyRatio: 0.5,
  },
  house: {
    id: "house",
    label: "단독주택 · 구축 빌라",
    shortLabel: "단독·구축",
    exclusiveRatio: 0.8,
    airconSupplyRatio: 0.6,
    airconRoomFactor: 1.15,
    dehumidifierLitersPerSqm: 0.308,
    purifierLivingSupplyRatio: 0.55,
  },
  officetel: {
    id: "officetel",
    label: "오피스텔 · 원룸",
    shortLabel: "오피스텔",
    exclusiveRatio: 0.55,
    airconSupplyRatio: 0.55,
    airconRoomFactor: 1.1,
    dehumidifierLitersPerSqm: 0.25,
    purifierLivingSupplyRatio: 0.55,
  },
};

export const HOUSING_LIST: readonly HousingFactor[] = [
  HOUSING_FACTORS.apartment,
  HOUSING_FACTORS.house,
  HOUSING_FACTORS.officetel,
];

/** 환경 보정 계수 */
export const ENV_ADJUSTMENTS = {
  /** 서향·남서향·통창 채광: 에어컨 냉방부하 +10% */
  sunlightAirconBonus: 0.1,
  /** 최상층·옥탑·복층·높은 천장(2.7m+): 에어컨 냉방부하 +15% */
  highCeilingAirconBonus: 0.15,
  /** 실내 빨래 건조·1층/반지하·결로·해안 다습 지역: 제습량 +20% */
  dampDehumidifierBonus: 0.2,
  /** 공기청정기 표준 여유 배수 (일반 가정, KACA 권장) */
  purifierBaseMultiplier: 1.3,
  /** 공기청정기 강화 여유 배수 (반려동물·요리 잦음·저소음 운전) */
  purifierBoostMultiplier: 1.5,
} as const;

/** 시중 에어컨 대표 규격 (KS C 9306 123W/㎡ 기준 정격 냉방면적·냉방능력) */
export interface AirconTier {
  pyeong: number;
  sqm: number;
  watts: number;
  type: "벽걸이·창문형" | "벽걸이·스탠드형" | "스탠드형";
}

export const AIRCON_TIERS: readonly AirconTier[] = [
  { pyeong: 6, sqm: 18.7, watts: 2300, type: "벽걸이·창문형" },
  { pyeong: 7, sqm: 22.8, watts: 2800, type: "벽걸이·창문형" },
  { pyeong: 8, sqm: 26.4, watts: 3200, type: "벽걸이·창문형" },
  { pyeong: 10, sqm: 32.5, watts: 4000, type: "벽걸이·창문형" },
  { pyeong: 13, sqm: 42.9, watts: 5200, type: "벽걸이·스탠드형" },
  { pyeong: 15, sqm: 48.8, watts: 6000, type: "스탠드형" },
  { pyeong: 16, sqm: 52.8, watts: 6500, type: "스탠드형" },
  { pyeong: 17, sqm: 56.9, watts: 7000, type: "스탠드형" },
  { pyeong: 18, sqm: 58.5, watts: 7200, type: "스탠드형" },
  { pyeong: 19, sqm: 62.6, watts: 7700, type: "스탠드형" },
  { pyeong: 20, sqm: 65.9, watts: 8100, type: "스탠드형" },
  { pyeong: 23, sqm: 75.5, watts: 9200, type: "스탠드형" },
  { pyeong: 25, sqm: 81.8, watts: 10000, type: "스탠드형" },
  { pyeong: 30, sqm: 99.0, watts: 12200, type: "스탠드형" },
];

/** 시중 제습기 대표 정격제습능력 규격 (L/day) */
export const DEHUMIDIFIER_TIERS: readonly number[] = [6, 8, 10, 12, 14, 16, 18, 20, 23, 25, 30];

/** 시중 공기청정기 대표 표준사용면적 규격 (CA 인증 기준) */
export interface PurifierTier {
  pyeong: number;
  sqm: number;
}

export const PURIFIER_TIERS: readonly PurifierTier[] = [
  { pyeong: 6, sqm: 20 },
  { pyeong: 10, sqm: 33 },
  { pyeong: 12, sqm: 40 },
  { pyeong: 15, sqm: 50 },
  { pyeong: 18, sqm: 60 },
  { pyeong: 20, sqm: 66 },
  { pyeong: 25, sqm: 83 },
  { pyeong: 30, sqm: 100 },
  { pyeong: 35, sqm: 115 },
];

export interface AreaPreset {
  label: string;
  value: string;
  unit: AreaUnit;
  basis: AreaBasis;
  housing?: HousingType;
}

export const WHOLE_HOME_PRESETS: readonly AreaPreset[] = [
  { label: "18평 (소형)", value: "18", unit: "pyeong", basis: "supply", housing: "apartment" },
  { label: "24평 (전용 59㎡)", value: "24", unit: "pyeong", basis: "supply", housing: "apartment" },
  { label: "30평 (전용 74㎡)", value: "30", unit: "pyeong", basis: "supply", housing: "apartment" },
  { label: "34평 (전용 84㎡)", value: "34", unit: "pyeong", basis: "supply", housing: "apartment" },
  { label: "42평 (전용 102㎡)", value: "42", unit: "pyeong", basis: "supply", housing: "apartment" },
];

export const EXCLUSIVE_HOME_PRESETS: readonly AreaPreset[] = [
  { label: "전용 49㎡", value: "49", unit: "sqm", basis: "exclusive", housing: "apartment" },
  { label: "전용 59㎡ (24평형)", value: "59", unit: "sqm", basis: "exclusive", housing: "apartment" },
  { label: "전용 74㎡ (30평형)", value: "74", unit: "sqm", basis: "exclusive", housing: "apartment" },
  { label: "전용 84㎡ (34평형)", value: "84", unit: "sqm", basis: "exclusive", housing: "apartment" },
  { label: "전용 102㎡ (42평형)", value: "102", unit: "sqm", basis: "exclusive", housing: "apartment" },
];

export const SINGLE_ROOM_PRESETS: readonly AreaPreset[] = [
  { label: "작은방 4평", value: "4", unit: "pyeong", basis: "exclusive" },
  { label: "안방 6평", value: "6", unit: "pyeong", basis: "exclusive" },
  { label: "원룸 8평", value: "8", unit: "pyeong", basis: "exclusive", housing: "officetel" },
  { label: "투룸·거실 12평", value: "12", unit: "pyeong", basis: "exclusive" },
];

export const AIRCON_SIZE_META = {
  lastVerified: "2026-12-31",
  lawSummary: "KS C 9306 · KS C 9317 · KACA CA/HD 단체표준 기준",
  sources: [
    {
      name: "산업통상자원부 고시 「효율관리기자재 운용규정」 (전기냉방기·공기청정기·제습기)",
      url: "https://www.law.go.kr/행정규칙/효율관리기자재운용규정",
    },
    {
      name: "한국에너지공단 효율관리제도 — 전기냉방기·제습기·공기청정기 등급 기준",
      url: "https://eep.energy.or.kr",
    },
    {
      name: "한국공기청정협회(KACA) — CA 인증(SPS-KACA002-0132) · 제습기 HD 인증 기준",
      url: "https://www.kaca.or.kr",
    },
    {
      name: "국가기술표준원 e나라표준인증 — KS C 9306(에어컨) · KS C 9317(제습기)",
      url: "https://www.standard.go.kr",
    },
  ],
};
