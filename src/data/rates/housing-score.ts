/**
 * 민영주택 일반공급 청약가점제 기준표 (총 84점 만점)
 *
 * 근거: 국가법령정보센터 · 한국부동산원 청약홈 (2026-12-28 확인)
 * - 주택공급에 관한 규칙 [별표 1] 가점제 적용기준
 *   1. 무주택기간: 0점(만 30세 미만 미혼 또는 유주택자), 1년 미만 2점 ~ 15년 이상 32점 (1년마다 2점)
 *   2. 부양가족수: 본인 제외 0명 5점 ~ 6명 이상 35점 (1명당 5점)
 *   3. 입주자저축 가입기간: 미가입 0점, 6개월 미만 1점, 6개월~1년 미만 2점, 1년~2년 미만 3점 ~ 15년 이상 17점
 * - 주택공급에 관한 규칙 개정 (2024.03.25 시행, 국토교통부령 제1323호):
 *   배우자 청약통장 가입기간의 50% 합산 인정 (최대 3점, 본인+배우자 합계 17점 한도)
 * - 주택공급에 관한 규칙 제10조 제6항 및 부칙 (2024.01.01 시행):
 *   미성년자 가입기간 인정 최대 5년(60개월) 확대 (단, 2023.12.31 이전 미성년 가입기간은 최대 2년 인정)
 */

export const HOUSING_SCORE_MAX = {
  homeless: 32,
  dependents: 35,
  account: 17,
  spouseBonus: 3,
  total: 84,
} as const;

export interface ScoreBand {
  /** 선택값 키 (간편 선택 모드용) */
  id: number;
  /** 구간 표시 라벨 */
  label: string;
  /** 최소 개월 수 (포함, 미해당은 -1) */
  minMonths: number;
  /** 배점 */
  points: number;
}

/** 무주택기간 점수표 (최고 32점) */
export const HOMELESS_PERIOD_BANDS: readonly ScoreBand[] = [
  { id: 0, label: "만 30세 미만 미혼 · 유주택자 (해당 없음)", minMonths: -1, points: 0 },
  { id: 1, label: "1년 미만", minMonths: 0, points: 2 },
  { id: 2, label: "1년 이상 ~ 2년 미만", minMonths: 12, points: 4 },
  { id: 3, label: "2년 이상 ~ 3년 미만", minMonths: 24, points: 6 },
  { id: 4, label: "3년 이상 ~ 4년 미만", minMonths: 36, points: 8 },
  { id: 5, label: "4년 이상 ~ 5년 미만", minMonths: 48, points: 10 },
  { id: 6, label: "5년 이상 ~ 6년 미만", minMonths: 60, points: 12 },
  { id: 7, label: "6년 이상 ~ 7년 미만", minMonths: 72, points: 14 },
  { id: 8, label: "7년 이상 ~ 8년 미만", minMonths: 84, points: 16 },
  { id: 9, label: "8년 이상 ~ 9년 미만", minMonths: 96, points: 18 },
  { id: 10, label: "9년 이상 ~ 10년 미만", minMonths: 108, points: 20 },
  { id: 11, label: "10년 이상 ~ 11년 미만", minMonths: 120, points: 22 },
  { id: 12, label: "11년 이상 ~ 12년 미만", minMonths: 132, points: 24 },
  { id: 13, label: "12년 이상 ~ 13년 미만", minMonths: 144, points: 26 },
  { id: 14, label: "13년 이상 ~ 14년 미만", minMonths: 156, points: 28 },
  { id: 15, label: "14년 이상 ~ 15년 미만", minMonths: 168, points: 30 },
  { id: 16, label: "15년 이상 (만점)", minMonths: 180, points: 32 },
] as const;

/** 부양가족 수 점수표 (본인 제외, 최고 35점) */
export const DEPENDENT_BANDS = [
  { count: 0, label: "0명 (본인만)", points: 5 },
  { count: 1, label: "1명", points: 10 },
  { count: 2, label: "2명", points: 15 },
  { count: 3, label: "3명", points: 20 },
  { count: 4, label: "4명", points: 25 },
  { count: 5, label: "5명", points: 30 },
  { count: 6, label: "6명 이상 (만점)", points: 35 },
] as const;

/** 청약통장 가입기간 점수표 (최고 17점) */
export const ACCOUNT_PERIOD_BANDS: readonly ScoreBand[] = [
  { id: 0, label: "미가입", minMonths: -1, points: 0 },
  { id: 1, label: "6개월 미만", minMonths: 0, points: 1 },
  { id: 2, label: "6개월 이상 ~ 1년 미만", minMonths: 6, points: 2 },
  { id: 3, label: "1년 이상 ~ 2년 미만", minMonths: 12, points: 3 },
  { id: 4, label: "2년 이상 ~ 3년 미만", minMonths: 24, points: 4 },
  { id: 5, label: "3년 이상 ~ 4년 미만", minMonths: 36, points: 5 },
  { id: 6, label: "4년 이상 ~ 5년 미만", minMonths: 48, points: 6 },
  { id: 7, label: "5년 이상 ~ 6년 미만", minMonths: 60, points: 7 },
  { id: 8, label: "6년 이상 ~ 7년 미만", minMonths: 72, points: 8 },
  { id: 9, label: "7년 이상 ~ 8년 미만", minMonths: 84, points: 9 },
  { id: 10, label: "8년 이상 ~ 9년 미만", minMonths: 96, points: 10 },
  { id: 11, label: "9년 이상 ~ 10년 미만", minMonths: 108, points: 11 },
  { id: 12, label: "10년 이상 ~ 11년 미만", minMonths: 120, points: 12 },
  { id: 13, label: "11년 이상 ~ 12년 미만", minMonths: 132, points: 13 },
  { id: 14, label: "12년 이상 ~ 13년 미만", minMonths: 144, points: 14 },
  { id: 15, label: "13년 이상 ~ 14년 미만", minMonths: 156, points: 15 },
  { id: 16, label: "14년 이상 ~ 15년 미만", minMonths: 168, points: 16 },
  { id: 17, label: "15년 이상 (만점)", minMonths: 180, points: 17 },
] as const;

export type SpouseAccountBand = "none" | "under1y" | "1to2y" | "2yPlus";

/** 배우자 청약통장 가입기간 합산 점수표 (민영주택 일반공급 가점제, 50% 환산, 최대 3점) */
export const SPOUSE_ACCOUNT_BANDS: readonly {
  value: SpouseAccountBand;
  label: string;
  shortLabel: string;
  halfEquivalent: string;
  points: number;
}[] = [
  { value: "none", label: "미가입 · 미혼", shortLabel: "없음 (0점)", halfEquivalent: "해당 없음", points: 0 },
  { value: "under1y", label: "1년 미만", shortLabel: "1년 미만 (+1점)", halfEquivalent: "6개월 미만", points: 1 },
  { value: "1to2y", label: "1년 이상 ~ 2년 미만", shortLabel: "1~2년 (+2점)", halfEquivalent: "6개월~1년 미만", points: 2 },
  { value: "2yPlus", label: "2년 이상 (최대)", shortLabel: "2년 이상 (+3점)", halfEquivalent: "1년 이상 (최대 3점)", points: 3 },
] as const;

/** 미성년자 청약통장 가입기간 인정 기준 (주택공급에 관한 규칙 제10조 제6항·부칙) */
export const MINOR_ACCOUNT_RULE = {
  /** 성년 도래 만 나이 */
  adultAge: 19,
  /** 2023-12-31 이전 미성년 가입 인정 상한 (개월) */
  pre2024MaxMonths: 24,
  /** 2024-01-01 이후 합산 전체 미성년 가입 인정 상한 (개월) */
  totalMaxMonths: 60,
  /** 개정 시행일 */
  cutoffDate: { y: 2024, m: 1, d: 1 } as const,
} as const;

export const HOUSING_SCORE_META = {
  lastVerified: "2026-12-28",
  sources: [
    {
      name: "주택공급에 관한 규칙 [별표 1] 가점제 적용기준 · 제10조 (국가법령정보센터)",
      url: "https://www.law.go.kr/법령/주택공급에관한규칙",
    },
    {
      name: "한국부동산원 청약홈 — 청약가점 계산기 · 제도 안내",
      url: "https://www.applyhome.co.kr/",
    },
    {
      name: "찾기쉬운 생활법령정보 — 민영주택 청약 가점제",
      url: "https://easylaw.go.kr/",
    },
  ],
};
