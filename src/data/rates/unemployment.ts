import { MINIMUM_WAGE, MINIMUM_WAGE_META } from "./minimum-wage";

/**
 * 구직급여(실업급여) 요율·상하한·소정급여일수 기준
 *
 * 근거 (2026-12-25 검증)
 * - 급여율: 급여기초임금일액의 60% (고용보험법 제46조 제1항)
 * - 상한액: 급여기초임금일액 상한 113,500원 → 1일 구직급여 상한 68,100원 (고용보험법 시행령 제68조 제1항, 2026-01-01 시행)
 * - 하한액: 이직일 당시 최저임금 시간급 × 80% × 1일 소정근로시간 (고용보험법 제46조 제2항)
 *   · 1일 소정근로시간이 8시간을 초과하면 8시간으로 계산
 *   · 2023-12-01 개정으로 3시간 이하 4시간 간주 규정 폐지 → 실제 소정근로시간 비례 적용
 *   · 2026년 (최저임금 10,320원): 8시간 기준 1일 66,048원 (시간당 8,256원)
 *   · 2027년 (최저임금 10,700원): 8시간 기준 1일 68,480원 (시간당 8,560원)
 * - 2027년 상·하한액 역전 및 개정 추진:
 *   2027년 8시간 하한액(68,480원)이 현행 시행령 상한액(68,100원)을 초과하므로,
 *   법 제46조 제2항에 따라 하한액(68,480원)이 우선 적용된다.
 *   고용노동부는 상한액을 하한액에 연동하는 시행령 개정(공고 제2026-446호, 2026-09-22 입법예고)을
 *   추진 중이며, 최종 공포·시행 시 2027년 상한액을 갱신한다.
 * - 소정급여일수: 고용보험법 제50조 및 별표 1 (이직일 현재 만 50세 미만 / 만 50세 이상 및 장애인)
 * - 대기기간: 실업신고일부터 7일 (고용보험법 제49조), 1차 실업인정 8일분·이후 28일(4주) 단위 지급
 * - 비과세: 소득세법 제12조 제3호 마목
 */

export type UnemploymentYear = 2026 | 2027;
export type AgeGroup = "under50" | "50plusOrDisabled";
export type TenureBand = "under1" | "1to3" | "3to5" | "5to10" | "10plus";

/** 구직급여 지급률 (급여기초임금일액의 60%) */
export const BENEFIT_RATE = 0.6;

/** 최저구직급여일액(하한액) 최저임금 연동 비율 (80%) */
export const LOWER_MIN_WAGE_RATE = 0.8;

/** 하한액 산정 시 1일 소정근로시간 상한 (8시간) */
export const MAX_LOWER_DAILY_HOURS = 8;

/** 1차 실업인정 지급일수 (대기기간 7일 제외 8일분) */
export const FIRST_CERT_DAYS = 8;

/** 2차 이후 기본 실업인정 주기 (4주 = 28일) */
export const STANDARD_CERT_CYCLE_DAYS = 28;

export interface UnemploymentYearRule {
  year: UnemploymentYear;
  /** 시간당 최저임금 (원) */
  minWage: number;
  /** 급여기초임금일액 상한액 (고용보험법 시행령 제68조 제1항) */
  upperBaseWage: number;
  /** 1일 구직급여 상한액 (upperBaseWage × 60%) */
  upperDaily: number;
  /** 1일 8시간 기준 구직급여 하한액 (minWage × 80% × 8) */
  lowerDaily8h: number;
  /** 상한액 연동 시행령 개정 공포 대기 여부 */
  upperPendingRevision: boolean;
}

export const UNEMPLOYMENT_RULES: Record<UnemploymentYear, UnemploymentYearRule> = {
  2026: {
    year: 2026,
    minWage: MINIMUM_WAGE[2026],
    upperBaseWage: 113_500,
    upperDaily: 68_100,
    lowerDaily8h: Math.floor(MINIMUM_WAGE[2026] * LOWER_MIN_WAGE_RATE * MAX_LOWER_DAILY_HOURS),
    upperPendingRevision: false,
  },
  2027: {
    year: 2027,
    minWage: MINIMUM_WAGE[2027],
    upperBaseWage: 113_500,
    upperDaily: 68_100,
    lowerDaily8h: Math.floor(MINIMUM_WAGE[2027] * LOWER_MIN_WAGE_RATE * MAX_LOWER_DAILY_HOURS),
    upperPendingRevision: true,
  },
};

export const TENURE_BANDS: { key: TenureBand; label: string; short: string }[] = [
  { key: "under1", label: "1년 미만", short: "1년 미만" },
  { key: "1to3", label: "1년 이상 ~ 3년 미만", short: "1~3년" },
  { key: "3to5", label: "3년 이상 ~ 5년 미만", short: "3~5년" },
  { key: "5to10", label: "5년 이상 ~ 10년 미만", short: "5~10년" },
  { key: "10plus", label: "10년 이상", short: "10년 이상" },
];

/** 고용보험법 별표 1 — 구직급여 소정급여일수표 */
export const BENEFIT_DAYS_TABLE: Record<AgeGroup, Record<TenureBand, number>> = {
  under50: {
    under1: 120,
    "1to3": 150,
    "3to5": 180,
    "5to10": 210,
    "10plus": 240,
  },
  "50plusOrDisabled": {
    under1: 120,
    "1to3": 180,
    "3to5": 210,
    "5to10": 240,
    "10plus": 270,
  },
};

export const UNEMPLOYMENT_META = {
  lastVerified: "2026-12-25",
  sources: [
    { name: "고용보험법 제45조·제46조·제50조·별표 1 (국가법령정보센터)", url: "https://www.law.go.kr/법령/고용보험법" },
    { name: "고용보험법 시행령 제68조 급여기초 임금일액의 상한액 (국가법령정보센터)", url: "https://www.law.go.kr/법령/고용보험법시행령/제68조" },
    { name: "고용24 — 실업급여 모의계산 및 안내", url: "https://www.work24.go.kr" },
    { name: "소득세법 제12조 제3호 마목 비과세 소득 (국가법령정보센터)", url: "https://www.law.go.kr/법령/소득세법" },
    ...MINIMUM_WAGE_META.sources,
  ],
};
