/**
 * 종합소득세 (2026년 귀속·2027년 5월 신고 및 2027년 귀속 원천징수 비교) 기준값
 *
 * 근거: 국가법령정보센터·국세청 원문 (2026-12-28 확인)
 * - 소득세법 제50·51조(인적공제), 제51조의3(연금보험료공제), 제55조(세율)
 * - 소득세법 제56조의2(기장세액공제 20%, 한도 100만 원)
 * - 소득세법 제59조의2(자녀세액공제 25만·55만·+40만), 제59조의3(연금계좌 4,500만 이하 15%·초과 12%)
 * - 소득세법 제59조의4 제9항(표준세액공제: 성실신고확인대상 외 사업자 7만 원, 근로소득자 13만 원)
 * - 소득세법 시행령 제143조(단순경비율 직전연도 수입금액 기준: 인적용역 3,600만 원 미만 등)
 * - 조세특례제한법 제86조의3(노란우산공제: 4천만 이하 600만·6천만 이하 500만·1억 이하 400만·1억 초과 200만)
 * - 조세특례제한법 제104조의8(전자신고 세액공제 2만 원)
 * - 소득세법 개정(2026-12-02 본회의 통과): 인적용역 원천징수 2026년 3.3% → 2027년 2.2%
 */

import { INCOME_TAX_STEPS, PENSION_ACCOUNT, PERSONAL } from "./year-end-tax";
import { LOCAL_TAX_RATIO } from "./withholding";

export { INCOME_TAX_STEPS, LOCAL_TAX_RATIO, PERSONAL };

/** 종합소득세 8단계 과세표준 구간 표시용 (소득세법 제55조) */
export const GLOBAL_TAX_BRACKETS = [
  { label: "1,400만 원 이하", over: 0, upTo: 14_000_000, rate: 0.06, progressiveDeduction: 0 },
  { label: "1,400만 원 초과 ~ 5,000만 원 이하", over: 14_000_000, upTo: 50_000_000, rate: 0.15, progressiveDeduction: 1_260_000 },
  { label: "5,000만 원 초과 ~ 8,800만 원 이하", over: 50_000_000, upTo: 88_000_000, rate: 0.24, progressiveDeduction: 5_760_000 },
  { label: "8,800만 원 초과 ~ 1억 5,000만 원 이하", over: 88_000_000, upTo: 150_000_000, rate: 0.35, progressiveDeduction: 15_440_000 },
  { label: "1억 5,000만 원 초과 ~ 3억 원 이하", over: 150_000_000, upTo: 300_000_000, rate: 0.38, progressiveDeduction: 19_940_000 },
  { label: "3억 원 초과 ~ 5억 원 이하", over: 300_000_000, upTo: 500_000_000, rate: 0.4, progressiveDeduction: 25_940_000 },
  { label: "5억 원 초과 ~ 10억 원 이하", over: 500_000_000, upTo: 1_000_000_000, rate: 0.42, progressiveDeduction: 35_940_000 },
  { label: "10억 원 초과", over: 1_000_000_000, upTo: Infinity, rate: 0.45, progressiveDeduction: 65_940_000 },
] as const;

/** 노란우산공제(소기업·소상공인 공제부금) 소득공제 한도 (조세특례제한법 제86조의3, 2025년 상향 현행) */
export const YELLOW_UMBRELLA_CAPS = [
  { maxIncome: 40_000_000, cap: 6_000_000 },
  { maxIncome: 60_000_000, cap: 5_000_000 },
  { maxIncome: 100_000_000, cap: 4_000_000 },
  { maxIncome: Infinity, cap: 2_000_000 },
] as const;

/** 종합소득세 연금계좌 세액공제 기준 (소득세법 제59조의3: 종합소득금액 4,500만 원 기준) */
export const GLOBAL_PENSION_CREDIT = {
  savingsMax: PENSION_ACCOUNT.savingsMax,
  totalMax: PENSION_ACCOUNT.totalMax,
  /** 종합소득금액 4,500만 원 이하 15%, 초과 12% */
  incomeLine: 45_000_000,
  rateLow: PENSION_ACCOUNT.rateLow,
  rateHigh: PENSION_ACCOUNT.rateHigh,
} as const;

/** 종합소득세 주요 세액공제 상수 */
export const GLOBAL_TAX_CREDITS = {
  /** 표준세액공제 — 사업소득만 있는 일반 사업자 (소득세법 제59조의4 제9항) */
  standardBusiness: 70_000,
  /** 표준세액공제 — 근로소득이 있는 거주자 */
  standardWage: 130_000,
  /** 전자신고 세액공제 — 홈택스 직접 전자신고 (조세특례제한법 제104조의8) */
  eFiling: 20_000,
  /** 기장세액공제 — 간편장부대상자가 복식부기 기장 시 산출세액의 20%, 한도 100만 원 (소득세법 제56조의2) */
  bookkeepingRate: 0.2,
  bookkeepingMax: 1_000_000,
} as const;

/** 인적용역 단순경비율 4,000만 원 기본율·초과율 분기점 */
export const SIMPLE_EXPENSE_SPLIT = 40_000_000;

export interface SimpleExpensePreset {
  code: string;
  label: string;
  /** 4,000만 원 이하 기본율 */
  baseRate: number;
  /** 4,000만 원 초과분 초과율 */
  excessRate: number;
}

/** 주요 프리랜서·인적용역 업종코드 대표 단순경비율 (국세청 고시 기준 참고) */
export const SIMPLE_EXPENSE_PRESETS: SimpleExpensePreset[] = [
  { code: "940909", label: "기타 자영업 · 일반 프리랜서 (940909)", baseRate: 0.641, excessRate: 0.497 },
  { code: "940926", label: "IT · 소프트웨어 프리랜서 (940926)", baseRate: 0.644, excessRate: 0.502 },
  { code: "940903", label: "학원강사 · 과외교습자 (940903)", baseRate: 0.617, excessRate: 0.464 },
  { code: "940100", label: "작가 · 저술가 · 번역가 (940100)", baseRate: 0.587, excessRate: 0.422 },
];

export const GLOBAL_INCOME_TAX_META = {
  lastVerified: "2026-12-28",
  sources: [
    {
      name: "소득세법 제55조(세율)·제50~51조(인적공제)·제56조의2(기장세액공제)·제59조의2~4 (국가법령정보센터)",
      url: "https://www.law.go.kr/법령/소득세법",
    },
    {
      name: "조세특례제한법 제86조의3(노란우산공제)·제104조의8(전자신고 세액공제) (국가법령정보센터)",
      url: "https://www.law.go.kr/법령/조세특례제한법",
    },
    {
      name: "국세청 — 종합소득세 세율·신고 안내",
      url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2227&cntntsId=7667",
    },
    {
      name: "국세청 홈택스 — 기준·단순경비율 조회",
      url: "https://www.hometax.go.kr",
    },
  ],
};
