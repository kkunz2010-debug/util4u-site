/**
 * 4대보험 요율 — 각 항목은 from(시행일, 포함)부터 적용. 날짜로 골라 쓴다.
 *
 * 근거 (2026-12-11 확인)
 * - 국민연금: 2026년 9.5%, 2027년 1월 10% (연금개혁 단계 인상, 매년 0.5%p → 2033년 13%)
 *   기준소득월액 상·하한: 2026.1~6월 637만/40만, 2026.7~2027.6월 659만/41만 (매년 7월 조정)
 * - 건강보험: 2026·2027년 7.19% (2027년 동결, 2026-09-08 건강보험정책심의위원회)
 *   직장가입자 본인부담 상한 월 4,591,740원 / 보험료 하한(전체) 월 20,160원 (2026년 고시)
 * - 장기요양: 소득 대비 2026년 0.9448%, 2027년 0.9994% (2026-10-30 장기요양위원회)
 *   장기요양보험료 = 건강보험료 × (장기요양보험료율 ÷ 건강보험료율)
 * - 고용보험(실업급여): 근로자 0.9%. 2027년 1.0%로 올리는 정부 개편안이 있으나 법령 확정 전.
 * - 고용안정·직업능력개발(사업주만): 규모별 0.25~0.85%
 * - 산재보험(사업주만): 업종별. 2026년 평균 1.47%
 *
 * 2027년 건강보험 상·하한액, 산재 업종별 요율은 아직 고시 전이라 2026년 값을 쓴다.
 */

export interface PensionPeriod {
  from: string;
  /** 전체 요율 (근로자·사업주 절반씩) */
  rate: number;
  baseMin: number;
  baseMax: number;
}

export const PENSION: PensionPeriod[] = [
  { from: "2026-01-01", rate: 0.095, baseMin: 400_000, baseMax: 6_370_000 },
  { from: "2026-07-01", rate: 0.095, baseMin: 410_000, baseMax: 6_590_000 },
  { from: "2027-01-01", rate: 0.1, baseMin: 410_000, baseMax: 6_590_000 },
];

export interface HealthPeriod {
  from: string;
  /** 건강보험 전체 요율 */
  rate: number;
  /** 소득 대비 장기요양보험료율 (전체) */
  ltcRate: number;
  /** 직장가입자 본인부담 월 상한 */
  employeeMax: number;
  /** 월 보험료 하한 (전체) */
  totalMin: number;
}

export const HEALTH: HealthPeriod[] = [
  { from: "2026-01-01", rate: 0.0719, ltcRate: 0.009448, employeeMax: 4_591_740, totalMin: 20_160 },
  { from: "2027-01-01", rate: 0.0719, ltcRate: 0.009994, employeeMax: 4_591_740, totalMin: 20_160 },
];

export interface EmploymentPeriod {
  from: string;
  /** 실업급여 보험료율 — 근로자 부담분 (사업주도 같은 비율) */
  unemploymentEach: number;
}

export const EMPLOYMENT: EmploymentPeriod[] = [{ from: "2026-01-01", unemploymentEach: 0.009 }];

/** 고용안정·직업능력개발사업 보험료율 (사업주만 부담) */
export const EMPLOYMENT_STABILITY = [
  { key: "under150", label: "150명 미만", rate: 0.0025 },
  { key: "priority", label: "150명 이상 우선지원대상기업", rate: 0.0045 },
  { key: "under1000", label: "150명 이상 1,000명 미만", rate: 0.0065 },
  { key: "large", label: "1,000명 이상·국가·지자체", rate: 0.0085 },
] as const;

/** 산재보험 평균 요율 (업종마다 다름, 사업주만 부담) */
export const ACCIDENT_AVERAGE_RATE = 0.0147;

/** 날짜(YYYY-MM-DD)에 적용되는 항목 */
export function periodAt<T extends { from: string }>(list: T[], date: string): T {
  let found = list[0];
  for (const p of list) if (p.from <= date) found = p;
  return found;
}

export const SOCIAL_INSURANCE_META = {
  lastVerified: "2026-12-11",
  sources: [
    { name: "국민연금공단 — 보험료 계산", url: "https://www.nps.or.kr" },
    { name: "국민건강보험공단 — 보험료율·상하한", url: "https://www.nhis.or.kr" },
    { name: "근로복지공단 — 고용·산재보험료", url: "https://www.comwel.or.kr" },
    { name: "2027년 장기요양보험료율 0.9994% 결정 보도 (2026-10-30)", url: "http://www.khanews.com/news/articleView.html?idxno=252013" },
    { name: "2027년 국민연금 보험료율 10% 인상 안내", url: "https://www.make2t.kr/2026/11/2027-national-pension-payroll-calculation.html" },
  ],
};
