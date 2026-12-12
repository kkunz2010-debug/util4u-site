/**
 * 연말정산 2026년 귀속 (2026.1.1~12.31 소득, 2027년 1~2월 정산) 기준값
 *
 * 근거: 국가법령정보센터 원문 (2026-12-13 확인)
 * - 소득세법: 제47조(근로소득공제) 제50·51조(인적공제) 제52조(특별소득공제) 제55조(세율)
 *   제59조(근로소득세액공제) 제59조의2(자녀) 제59조의3(연금계좌) 제59조의4(특별세액공제)
 *   부칙 <제21548호, 2026.4.21> 제2조: 자녀세액공제 나이 2026년 9세 이상, 2017년생은 제외
 * - 조세특례제한법: 제58조(고향사랑) 제87조(주택청약) 제92조(혼인) 제95조의2(월세)
 *   제126조의2(신용카드) 제132조의2(종합한도 2,500만 원)
 *
 * 2027년 귀속부터 바뀌는 값은 여기 섞지 말고 연도별 상수를 새로 만든다.
 */

export const YEAR_END_YEAR = 2026;

/** 누진 구간: 초과 금액에 rate 를 곱하고 base 를 더한다 */
export interface TaxStep {
  over: number;
  base: number;
  rate: number;
}

export const EARNED_DEDUCTION: TaxStep[] = [
  { over: 0, base: 0, rate: 0.7 },
  { over: 5_000_000, base: 3_500_000, rate: 0.4 },
  { over: 15_000_000, base: 7_500_000, rate: 0.15 },
  { over: 45_000_000, base: 12_000_000, rate: 0.05 },
  { over: 100_000_000, base: 14_750_000, rate: 0.02 },
];
export const EARNED_DEDUCTION_MAX = 20_000_000;

export const INCOME_TAX_STEPS: TaxStep[] = [
  { over: 0, base: 0, rate: 0.06 },
  { over: 14_000_000, base: 840_000, rate: 0.15 },
  { over: 50_000_000, base: 6_240_000, rate: 0.24 },
  { over: 88_000_000, base: 15_360_000, rate: 0.35 },
  { over: 150_000_000, base: 37_060_000, rate: 0.38 },
  { over: 300_000_000, base: 94_060_000, rate: 0.4 },
  { over: 500_000_000, base: 174_060_000, rate: 0.42 },
  { over: 1_000_000_000, base: 384_060_000, rate: 0.45 },
];

export const PERSONAL = {
  basic: 1_500_000,
  senior: 1_000_000,
  disabled: 2_000_000,
  singleParent: 1_000_000,
  woman: 500_000,
  /** 부녀자공제: 종합소득금액 상한 */
  womanIncomeMax: 30_000_000,
} as const;

export const CARD = {
  thresholdRatio: 0.25,
  /** 이 금액 이하면 한도가 크고 문화체육 추가 공제 대상 */
  incomeLine: 70_000_000,
  rate: { credit: 0.15, debit: 0.3, culture: 0.3, market: 0.4, transit: 0.4 },
  /** 자녀등 0명 / 1명 / 2명 이상 기본한도 */
  limitLow: [3_000_000, 3_500_000, 4_000_000],
  limitHigh: [2_500_000, 2_750_000, 3_000_000],
  extraLow: 3_000_000,
  extraHigh: 2_000_000,
} as const;

export const RENT = {
  incomeMax: 80_000_000,
  incomeLine: 55_000_000,
  rateLow: 0.17,
  rateHigh: 0.15,
  yearlyMax: 10_000_000,
} as const;

export const HOUSING = {
  rate: 0.4,
  /** 주택청약종합저축 납입 인정 한도와 총급여 요건 */
  subscriptionMax: 3_000_000,
  subscriptionIncomeMax: 70_000_000,
  /** 전세대출 원리금 + 청약저축 공제액 합계 한도 */
  rentLoanMax: 4_000_000,
} as const;

/** 장기주택저당차입금 이자 공제 한도 */
export const MORTGAGE_LIMITS = [
  { value: "20000000", label: "15년 이상 · 고정금리 + 비거치식" },
  { value: "18000000", label: "15년 이상 · 고정금리 또는 비거치식" },
  { value: "8000000", label: "15년 이상 · 그 밖" },
  { value: "6000000", label: "10년 이상 · 고정금리 또는 비거치식" },
] as const;

/** 조세특례제한법 제132조의2 소득공제 종합한도 */
export const DEDUCTION_TOTAL_MAX = 25_000_000;

export const PENSION_ACCOUNT = {
  savingsMax: 6_000_000,
  totalMax: 9_000_000,
  incomeLine: 55_000_000,
  rateLow: 0.15,
  rateHigh: 0.12,
} as const;

export const SPECIAL_CREDIT = {
  insuranceMax: 1_000_000,
  insuranceRate: 0.12,
  medicalThreshold: 0.03,
  medicalRate: 0.15,
  medicalOtherMax: 7_000_000,
  infertilityRate: 0.3,
  educationRate: 0.15,
  donationRate: 0.15,
  donationHighLine: 10_000_000,
  donationHighRate: 0.3,
  standard: 130_000,
  wedding: 500_000,
  /** 2026년에 태어난 첫째 / 둘째 / 셋째 이상 */
  birth: [0, 300_000, 500_000, 700_000],
} as const;

export const YEAR_END_META = {
  lastVerified: "2026-12-13",
  sources: {
    incomeTaxLaw: { name: "소득세법 제47조·제50조~제52조·제55조·제59조~제59조의4 (국가법령정보센터)", url: "https://www.law.go.kr/법령/소득세법" },
    childAge: { name: "소득세법 부칙 제21548호(2026.4.21) 제2조 — 자녀세액공제 나이 기준", url: "https://www.law.go.kr/법령/소득세법" },
    cardLaw: { name: "조세특례제한법 제126조의2 — 신용카드 등 사용금액 소득공제", url: "https://www.law.go.kr/법령/조세특례제한법/제126조의2" },
    cardDecree: { name: "조세특례제한법 시행령 제121조의2 — 공제에서 빠지는 사용액", url: "https://www.law.go.kr/법령/조세특례제한법시행령/제121조의2" },
    rentLaw: { name: "조세특례제한법 제95조의2 — 월세액 세액공제", url: "https://www.law.go.kr/법령/조세특례제한법/제95조의2" },
    rentDecree: { name: "조세특례제한법 시행령 제95조 — 대상 주택과 월세액 계산", url: "https://www.law.go.kr/법령/조세특례제한법시행령/제95조" },
    specialLaw: { name: "조세특례제한법 제58조·제87조·제92조·제132조의2", url: "https://www.law.go.kr/법령/조세특례제한법" },
    news2027: { name: "세법 개정안 국회 본회의 통과 보도 (이투데이) — 월세 한도 1,400만 원", url: "https://www.etoday.co.kr/news/view/2656105" },
  },
};
