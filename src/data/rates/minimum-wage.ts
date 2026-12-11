/**
 * 최저임금 (시간급)
 * - 2026년 10,320원
 * - 2027년 10,700원 (2026-07-14 최저임금위원회 의결, 3.7% 인상, 월 209시간 기준 2,236,300원)
 */
export const MINIMUM_WAGE: Record<number, number> = {
  2026: 10_320,
  2027: 10_700,
};

/** 주 40시간 + 주휴 8시간 기준 월 소정근로시간 */
export const MONTHLY_HOURS_40 = 209;

export function minimumWageFor(year: number): number {
  const years = Object.keys(MINIMUM_WAGE).map(Number).sort();
  const y = years.filter((v) => v <= year).at(-1) ?? years[0];
  return MINIMUM_WAGE[y];
}

export const MINIMUM_WAGE_META = {
  lastVerified: "2026-12-11",
  sources: [
    { name: "최저임금위원회", url: "https://www.minimumwage.go.kr" },
    { name: "2027년 최저임금 시급 10,700원 확정 보도 (2026-07-15)", url: "https://v.daum.net/v/20260715085108633" },
  ],
};
