/**
 * 주택용 전력(저압·고압) 요금표 및 대표 가전제품 소비전력 기준 데이터
 *
 * 공식 근거 (2027-01-02 검증)
 * 1. 한국전력공사 「전기공급약관」 주택용 전력(저압·고압) 요금표 (2027년 1분기 동결 반영)
 *    - 주택용 저압 (단독주택·빌라·다세대 등)
 *      · 1단계: 기본요금 910원 / 전력량요금 120.0원/kWh
 *      · 2단계: 기본요금 1,600원 / 전력량요금 214.6원/kWh
 *      · 3단계: 기본요금 7,300원 / 전력량요금 307.3원/kWh
 *      · 슈퍼유저(하계 7~8월·동계 12~2월 1,000kWh 초과분): 736.2원/kWh
 *    - 주택용 고압 (구내 변압기 수전 아파트 단지 등)
 *      · 1단계: 기본요금 730원 / 전력량요금 105.0원/kWh
 *      · 2단계: 기본요금 1,260원 / 전력량요금 174.0원/kWh
 *      · 3단계: 기본요금 6,060원 / 전력량요금 242.3원/kWh
 *      · 슈퍼유저(하계 7~8월·동계 12~2월 1,000kWh 초과분): 601.3원/kWh
 *    - 계절별 누진 구간
 *      · 기타계절(3~6월, 9~11월): 1단계 ~200kWh / 2단계 201~400kWh / 3단계 400kWh 초과
 *      · 동계(12~2월): 1단계 ~200kWh / 2단계 201~400kWh / 3단계 401~1,000kWh / 슈퍼유저 1,000kWh 초과
 *      · 하계(7~8월 누진구간 완화): 1단계 ~300kWh / 2단계 301~450kWh / 3단계 451~1,000kWh / 슈퍼유저 1,000kWh 초과
 * 2. 기후환경요금 및 연료비조정단가 (한국전력공사 공고)
 *    - 기후환경요금: 9.0원/kWh (RPS·ETS·석탄발전 감축 비용 반영)
 *    - 연료비조정단가: +5.0원/kWh (2027년 1분기 상한 +5원 동결 적용)
 * 3. 세금 및 부담금 (「부가가치세법」 · 「전기사업법 시행령」 제36조 · 「국고금 관리법」 제47조)
 *    - 부가가치세: 할인 후 전기요금계의 10% (원 미만 사사오입)
 *    - 전력산업기반기금: 할인 후 전기요금계의 2.7% (2025년 7월 1일 2차 인하 반영, 10원 미만 절사)
 *    - 최종 청구금액: 합계액에서 10원 미만 절사 (TV수신료 2,500원 분리 징수 별도)
 * 4. 복지할인 제도 (한국전력공사 주택용 복지할인 기준)
 *    - 대가족(5인+)·다자녀(3자녀+)·출산가구(3년 미만): 전기요금계의 30% (월 한도 16,000원)
 *    - 기초생활수급자(생계·의료): 월 최대 16,000원 (하계 20,000원)
 *    - 기초생활수급자(주거·교육): 월 최대 10,000원 (하계 12,000원)
 *    - 차상위계층: 월 최대 8,000원 (하계 10,000원)
 */

export type VoltageType = "low" | "high";

export type ElectricitySeason = "other" | "summer" | "winter";

export type WelfareDiscountId =
  | "none"
  | "largeFamily"
  | "basicLivingMedical"
  | "basicLivingHousing"
  | "nearPoor";

export interface TariffRates {
  label: string;
  shortLabel: string;
  hint: string;
  baseFees: readonly [number, number, number];
  energyRates: readonly [number, number, number];
  superUserRate: number;
}

export const KEPCO_TARIFFS: Record<VoltageType, TariffRates> = {
  low: {
    label: "주택용 저압 (단독·빌라·다세대)",
    shortLabel: "주택용 저압",
    hint: "단독주택, 빌라, 다세대, 원룸, 일부 소규모 아파트",
    baseFees: [910, 1_600, 7_300],
    energyRates: [120.0, 214.6, 307.3],
    superUserRate: 736.2,
  },
  high: {
    label: "주택용 고압 (아파트 단지)",
    shortLabel: "주택용 고압",
    hint: "구내 변압기를 자체 관리하는 일반 아파트·오피스텔 단지",
    baseFees: [730, 1_260, 6_060],
    energyRates: [105.0, 174.0, 242.3],
    superUserRate: 601.3,
  },
};

export interface SeasonSpec {
  id: ElectricitySeason;
  label: string;
  shortLabel: string;
  tier1Max: number;
  tier2Max: number;
  /** 슈퍼유저(1,000kWh 초과) 할증 적용 기준. 기타계절은 null */
  superUserThreshold: number | null;
  hint: string;
}

export const SEASON_SPECS: Record<ElectricitySeason, SeasonSpec> = {
  other: {
    id: "other",
    label: "기타계절 (3~6월 · 9~11월)",
    shortLabel: "기타계절",
    tier1Max: 200,
    tier2Max: 400,
    superUserThreshold: null,
    hint: "1단계 ~200kWh · 2단계 ~400kWh · 3단계 400kWh 초과",
  },
  summer: {
    id: "summer",
    label: "하계 (7~8월 누진 완화)",
    shortLabel: "하계 (7~8월)",
    tier1Max: 300,
    tier2Max: 450,
    superUserThreshold: 1_000,
    hint: "1단계 ~300kWh · 2단계 ~450kWh · 1,000kWh 초과 슈퍼유저",
  },
  winter: {
    id: "winter",
    label: "동계 (12~2월)",
    shortLabel: "동계 (12~2월)",
    tier1Max: 200,
    tier2Max: 400,
    superUserThreshold: 1_000,
    hint: "1단계 ~200kWh · 2단계 ~400kWh · 1,000kWh 초과 슈퍼유저",
  },
};

export const SEASON_LIST: readonly SeasonSpec[] = [
  SEASON_SPECS.other,
  SEASON_SPECS.summer,
  SEASON_SPECS.winter,
];

/** 기후환경요금 (원/kWh) */
export const CLIMATE_ENV_RATE = 9.0;

/** 연료비조정단가 (원/kWh, 2027년 1분기 +5.0원 동결) */
export const FUEL_ADJUSTMENT_RATE = 5.0;

/** 부가가치세율 (10%) */
export const VAT_RATE = 0.1;

/** 전력산업기반기금 요율 (2.7%, 2025년 7월 인하 이후 현행) */
export const ELECTRIC_FUND_RATE = 0.027;

export interface WelfareDiscountSpec {
  id: WelfareDiscountId;
  label: string;
  shortLabel: string;
  /** 정률 할인 비율 (0이면 정액 한도만 적용) */
  rate: number;
  maxOther: number;
  maxSummer: number;
  hint: string;
}

export const WELFARE_DISCOUNTS: Record<WelfareDiscountId, WelfareDiscountSpec> = {
  none: {
    id: "none",
    label: "할인 없음 (일반 가구)",
    shortLabel: "할인 없음",
    rate: 0,
    maxOther: 0,
    maxSummer: 0,
    hint: "일반 주택용 전기요금 적용",
  },
  largeFamily: {
    id: "largeFamily",
    label: "대가족(5인+) · 다자녀(3+) · 출산가구",
    shortLabel: "대가족·다자녀·출산",
    rate: 0.3,
    maxOther: 16_000,
    maxSummer: 16_000,
    hint: "전기요금계의 30% 감면 (월 최대 16,000원 한도)",
  },
  basicLivingMedical: {
    id: "basicLivingMedical",
    label: "기초생활수급자 (생계·의료급여)",
    shortLabel: "생계·의료 수급",
    rate: 1,
    maxOther: 16_000,
    maxSummer: 20_000,
    hint: "월 최대 16,000원 감면 (하계 20,000원)",
  },
  basicLivingHousing: {
    id: "basicLivingHousing",
    label: "기초생활수급자 (주거·교육급여)",
    shortLabel: "주거·교육 수급",
    rate: 1,
    maxOther: 10_000,
    maxSummer: 12_000,
    hint: "월 최대 10,000원 감면 (하계 12,000원)",
  },
  nearPoor: {
    id: "nearPoor",
    label: "차상위계층",
    shortLabel: "차상위계층",
    rate: 1,
    maxOther: 8_000,
    maxSummer: 10_000,
    hint: "월 최대 8,000원 감면 (하계 10,000원)",
  },
};

export const WELFARE_DISCOUNT_LIST: readonly WelfareDiscountSpec[] = [
  WELFARE_DISCOUNTS.none,
  WELFARE_DISCOUNTS.largeFamily,
  WELFARE_DISCOUNTS.basicLivingMedical,
  WELFARE_DISCOUNTS.basicLivingHousing,
  WELFARE_DISCOUNTS.nearPoor,
];

export interface AppliancePreset {
  id: string;
  label: string;
  shortLabel: string;
  watts: number;
  hoursPerDay: number;
  daysPerMonth: number;
  recommendedSeason?: ElectricitySeason;
  note: string;
}

/**
 * 대표 가전제품 소비전력 프리셋
 * 인버터 에어컨·냉장고처럼 연속 최대 출력이 아닌 제품은 실사용 평균 소비전력을 기본값으로 안내.
 */
export const APPLIANCE_PRESETS: readonly AppliancePreset[] = [
  {
    id: "stand-ac",
    label: "스탠드 에어컨 (인버터 평균)",
    shortLabel: "스탠드 에어컨",
    watts: 900,
    hoursPerDay: 8,
    daysPerMonth: 30,
    recommendedSeason: "summer",
    note: "17~18평형 정격 소비전력은 약 1,800~2,200W이지만, 인버터형은 희망 온도 도달 후 출력을 낮춰 평균 800~1,000W 수준으로 운전합니다.",
  },
  {
    id: "wall-ac",
    label: "벽걸이 에어컨 (인버터 평균)",
    shortLabel: "벽걸이 에어컨",
    watts: 450,
    hoursPerDay: 8,
    daysPerMonth: 30,
    recommendedSeason: "summer",
    note: "6~7평형 정격 650~850W 기준 인버터 평균 가동 전력입니다. 취침 시 제습·절전 모드를 쓰면 300W 안팎까지 줄어들어요.",
  },
  {
    id: "dehumidifier",
    label: "제습기 (16~20L 컴프레서)",
    shortLabel: "제습기",
    watts: 300,
    hoursPerDay: 6,
    daysPerMonth: 30,
    recommendedSeason: "summer",
    note: "16~20L급 에너지 1등급 컴프레서 제습기 평균 소비전력(260~350W) 기준입니다.",
  },
  {
    id: "dryer",
    label: "의류 건조기 (히트펌프)",
    shortLabel: "건조기",
    watts: 1_100,
    hoursPerDay: 1.5,
    daysPerMonth: 15,
    note: "히트펌프(인버터) 건조기 1회 표준 코스(약 1.5시간) 기준 약 1.2~1.6kWh를 사용합니다. 구형 히터식은 2,000W 이상으로 높아요.",
  },
  {
    id: "heater",
    label: "전기히터 · 온풍기",
    shortLabel: "전기히터·온풍기",
    watts: 1_500,
    hoursPerDay: 4,
    daysPerMonth: 30,
    recommendedSeason: "winter",
    note: "전열기기는 1,000~2,000W 고전력을 연속 소비해 하루 4시간만 켜도 월 180kWh가 추가되므로 누진 구간 상승에 특히 주의하세요.",
  },
  {
    id: "electric-mat",
    label: "전기장판 · 카본매트 (2인용)",
    shortLabel: "전기장판·매트",
    watts: 150,
    hoursPerDay: 8,
    daysPerMonth: 30,
    recommendedSeason: "winter",
    note: "더블 기준 정격 200~300W이지만 온도 유지 구간에서 전원이 자동 단속되므로 취침 평균 약 120~160W 수준으로 계산합니다.",
  },
  {
    id: "air-purifier",
    label: "공기청정기 (자동·중풍)",
    shortLabel: "공기청정기",
    watts: 35,
    hoursPerDay: 24,
    daysPerMonth: 30,
    note: "중형 공기청정기 정격 40~60W 기준 평소 자동 운전 평균 전력입니다. 24시간 내내 켜 두어도 월 25kWh 안팎으로 부담이 적어요.",
  },
  {
    id: "dishwasher",
    label: "식기세척기 (12인용 표준)",
    shortLabel: "식기세척기",
    watts: 1_100,
    hoursPerDay: 1,
    daysPerMonth: 30,
    note: "물 가열 구간에서 순간 1,800W까지 올라가지만 표준 1회(약 1.5~2시간) 총 소비전력량은 약 1.0~1.2kWh 수준입니다.",
  },
  {
    id: "induction",
    label: "인덕션 (1~2구 중강불)",
    shortLabel: "인덕션",
    watts: 1_800,
    hoursPerDay: 1,
    daysPerMonth: 30,
    note: "순간 소비전력은 2,000~3,400W로 높지만 실제 가열 시간이 짧아 하루 1시간 조리 기준 월 50~60kWh 내외입니다.",
  },
  {
    id: "gaming-pc",
    label: "데스크톱 PC · 모니터",
    shortLabel: "PC·모니터",
    watts: 350,
    hoursPerDay: 5,
    daysPerMonth: 30,
    note: "일반 사무용 PC+모니터는 120~180W, 고사양 게이밍 PC는 350~550W 범위로 조정해 계산하세요.",
  },
  {
    id: "fridge",
    label: "양문형 냉장고 (평균 환산)",
    shortLabel: "냉장고",
    watts: 50,
    hoursPerDay: 24,
    daysPerMonth: 30,
    note: "800L급 1등급 냉장고의 라벨 표기 월간 소비전력량은 약 35~45kWh(연속 평균 약 50~60W)입니다.",
  },
  {
    id: "bidet",
    label: "비데 (온수·변좌 보온)",
    shortLabel: "비데",
    watts: 55,
    hoursPerDay: 24,
    daysPerMonth: 30,
    note: "순간 사용 시 600~1,200W이지만 하루 평균 대기·보온 포함 월 30~45kWh(평균 40~60W) 수준이며, 절전 모드로 30% 이상 줄일 수 있습니다.",
  },
];

export interface MultiBundlePreset {
  label: string;
  season: ElectricitySeason;
  baseKwh: number;
  items: readonly {
    name: string;
    watts: number;
    hoursPerDay: number;
    daysPerMonth: number;
    count: number;
  }[];
}

export const MULTI_BUNDLE_PRESETS: readonly MultiBundlePreset[] = [
  {
    label: "여름 냉방 세트",
    season: "summer",
    baseKwh: 220,
    items: [
      { name: "스탠드 에어컨 (인버터)", watts: 900, hoursPerDay: 8, daysPerMonth: 30, count: 1 },
      { name: "제습기 (16L)", watts: 300, hoursPerDay: 4, daysPerMonth: 20, count: 1 },
      { name: "서큘레이터 · 선풍기", watts: 40, hoursPerDay: 10, daysPerMonth: 30, count: 2 },
    ],
  },
  {
    label: "겨울 난방 세트",
    season: "winter",
    baseKwh: 250,
    items: [
      { name: "전기히터 · 온풍기", watts: 1_500, hoursPerDay: 3, daysPerMonth: 30, count: 1 },
      { name: "전기장판 · 카본매트", watts: 150, hoursPerDay: 8, daysPerMonth: 30, count: 2 },
      { name: "가열식 가습기", watts: 350, hoursPerDay: 8, daysPerMonth: 30, count: 1 },
    ],
  },
  {
    label: "1인 자취방 기본",
    season: "other",
    baseKwh: 0,
    items: [
      { name: "냉장고 (소형~중형)", watts: 40, hoursPerDay: 24, daysPerMonth: 30, count: 1 },
      { name: "데스크톱 PC · 모니터", watts: 250, hoursPerDay: 5, daysPerMonth: 30, count: 1 },
      { name: "공기청정기", watts: 30, hoursPerDay: 24, daysPerMonth: 30, count: 1 },
      { name: "인덕션 · 전자레인지", watts: 1_500, hoursPerDay: 0.7, daysPerMonth: 30, count: 1 },
      { name: "조명 · 공유기 · 충전기", watts: 50, hoursPerDay: 12, daysPerMonth: 30, count: 1 },
    ],
  },
];

export const BASE_KWH_CHIPS: readonly { label: string; kwh: number }[] = [
  { label: "0kWh (단독)", kwh: 0 },
  { label: "150kWh (1인)", kwh: 150 },
  { label: "250kWh (2인)", kwh: 250 },
  { label: "300kWh (표준)", kwh: 300 },
  { label: "400kWh (4인)", kwh: 400 },
  { label: "500kWh (다사용)", kwh: 500 },
];

export const BILL_KWH_CHIPS: readonly number[] = [150, 250, 300, 400, 500, 700, 1_100];

export const APPLIANCE_ELECTRICITY_META = {
  lastVerified: "2027-01-02",
  lawSummary: "한국전력공사 2027년 1분기 주택용 전기요금표 · 연료비조정단가 +5원 · 전력산업기반기금 2.7% 기준",
  sources: [
    {
      name: "한국전력공사 한전ON — 주택용 전력(저압·고압) 전기요금표 및 요금계산",
      url: "https://online.kepco.co.kr",
    },
    {
      name: "한국전력공사 — 2027년 1분기 연료비조정단가(+5.0원/kWh) 및 기후환경요금(9.0원/kWh) 공고",
      url: "https://home.kepco.co.kr",
    },
    {
      name: "산업통상자원부 「전기사업법 시행령」 제36조 (전력산업기반기금 부담금 요율 2.7%)",
      url: "https://www.law.go.kr/법령/전기사업법시행령",
    },
    {
      name: "한국전력공사 — 주택용 전기요금 복지할인(대가족·다자녀·출산·기초수급·차상위) 안내",
      url: "https://online.kepco.co.kr",
    },
  ],
};
