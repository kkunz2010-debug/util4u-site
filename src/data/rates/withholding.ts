/**
 * 인적용역 사업소득(프리랜서) 원천징수 세율 — 지급일 기준으로 적용.
 *
 * 근거
 * - 2026-12-31 지급분까지: 소득세 3% + 지방소득세(소득세의 10%) 0.3% = 3.3%
 * - 2027-01-01 지급분부터: 소득세 2% + 지방소득세 0.2% = 2.2%
 *   (소득세법 개정안 2026-12-02 국회 본회의 통과. 용역 수행일이 아니라 "지급일" 기준)
 * - 예외: 연말정산 대상 사업소득(보험모집인·방문판매원·음료품배달원 등)은 3% 유지로 보도됨
 *
 * 개정 시 이 파일만 고치면 계산기·가이드·데이터 페이지가 함께 갱신된다.
 * lastVerified: 마지막으로 공식 자료/보도를 확인한 날짜
 */

export interface WithholdingPeriod {
  /** 이 날짜(포함)부터 지급분에 적용, YYYY-MM-DD */
  from: string;
  /** 소득세율 (예: 0.03) */
  incomeTaxRate: number;
  label: string;
}

export const WITHHOLDING_PERIODS: WithholdingPeriod[] = [
  { from: "0000-01-01", incomeTaxRate: 0.03, label: "3.3% (2026년 12월 31일 지급분까지)" },
  { from: "2027-01-01", incomeTaxRate: 0.02, label: "2.2% (2027년 1월 1일 지급분부터)" },
];

/** 연말정산 대상 사업소득 등 인하 제외 대상에 적용 */
export const WITHHOLDING_EXCEPTION_RATE = 0.03;

/** 지방소득세 = 소득세의 10% */
export const LOCAL_TAX_RATIO = 0.1;

export const WITHHOLDING_META = {
  lastVerified: "2026-12-11",
  sources: [
    {
      name: "국세청 — 원천징수 안내",
      url: "https://www.nts.go.kr",
    },
    {
      name: "소득세법 개정안 국회 본회의 통과 보도 (2026-12-02, 인적용역 원천징수세율 3%→2%)",
      url: "https://www.vegannews.co.kr/news/article.html?no=416971",
    },
  ],
};
