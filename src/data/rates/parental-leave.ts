/**
 * 육아휴직 급여 지급률·상하한·특례 기준
 *
 * 근거 (2026-12-29 검증)
 * - 일반 육아휴직 급여 (고용보험법 시행령 제95조, 2025-01-01 개정 · 2026~2027년 동일 적용):
 *   · 1~3개월: 월 통상임금의 100%, 상한 250만 원, 하한 70만 원
 *   · 4~6개월: 월 통상임금의 100%, 상한 200만 원, 하한 70만 원
 *   · 7개월~종료일(최대 18개월): 월 통상임금의 80%, 상한 160만 원, 하한 70만 원
 *   · 사후지급금(25% 복직 후 지급) 폐지 → 휴직 기간 중 매월 전액 지급
 * - 한부모 근로자 특례 (고용보험법 시행령 제95조의2):
 *   · 1~3개월: 월 통상임금의 100%, 상한 300만 원, 하한 70만 원
 *   · 4~6개월: 월 통상임금의 100%, 상한 200만 원, 하한 70만 원
 *   · 7개월~종료일(최대 18개월): 월 통상임금의 80%, 상한 160만 원, 하한 70만 원
 * - 6+6 부모육아휴직제 특례 (고용보험법 시행령 제95조의3, 생후 18개월 이내 자녀 부모 모두 사용):
 *   · 부모 공통 사용기간(최대 6개월) 동안 부모 각자 월 통상임금의 100%, 하한 70만 원
 *   · 월별 상한액: 1개월 250만 · 2개월 250만 · 3개월 300만 · 4개월 350만 · 5개월 400만 · 6개월 450만 원
 *   · 공통 사용기간 초과 월은 일반 육아휴직 급여 기준 적용
 * - 육아휴직 기간 및 분할 (남녀고용평등법 제19조 · 제19조의4, 2025-02-23 시행):
 *   · 대상 자녀: 만 8세 이하 또는 초등학교 2학년 이하
 *   · 기본 1년(12개월), 연장 요건(부모 각 3개월 이상 사용 · 한부모 · 장애아동 부모) 충족 시 최대 1년 6개월(18개월)
 *   · 분할 사용: 총 3회 분할(최대 4번 나누어 사용 가능)
 * - 수급 요건 및 비과세:
 *   · 육아휴직 개시일 전 고용보험 피보험단위기간 통산 180일 이상 (고용보험법 제70조)
 *   · 전액 비과세 소득 (소득세법 제12조 제3호 마목)
 */

export type ParentalLeaveMode = "general" | "parents66" | "singleParent";

export interface MonthlyBenefitRule {
  /** 지급률 (1.0 = 100%, 0.8 = 80%) */
  rate: number;
  /** 월 상한액 (원) */
  cap: number;
  /** 월 하한액 (원) */
  floor: number;
  /** 화면 표시용 구간 라벨 */
  label: string;
}

/** 전 구간 공통 월 하한액 (고용보험법 시행령 제95조 제1항) */
export const PARENTAL_LEAVE_FLOOR = 700_000;

/** 기본 최대 육아휴직 개월 수 (1년) */
export const BASE_MAX_MONTHS = 12;

/** 연장 요건 충족 시 최대 육아휴직 개월 수 (1년 6개월) */
export const EXTENDED_MAX_MONTHS = 18;

/** 부모 맞돌봄 1년 6개월 연장을 위한 부모 각자 최소 사용 개월 수 */
export const EXTENSION_MIN_EACH_MONTHS = 3;

/** 6+6 부모육아휴직제 최대 특례 개월 수 */
export const PARENTS_66_MAX_MONTHS = 6;

/** 1개월 미만 잔여일수 일할 계산 기준 일수 */
export const PRORATE_DAYS_PER_MONTH = 30;

/** 6+6 부모육아휴직제 1~6개월차 월별 상한액 (원, 고용보험법 시행령 제95조의3) */
export const PARENTS_66_CAPS = [
  2_500_000, // 1개월차
  2_500_000, // 2개월차
  3_000_000, // 3개월차
  3_500_000, // 4개월차
  4_000_000, // 5개월차
  4_500_000, // 6개월차
] as const;

/** 일반 육아휴직 구간별 기준 (고용보험법 시행령 제95조) */
export const GENERAL_TIERS = {
  months1to3: { rate: 1.0, cap: 2_500_000, floor: PARENTAL_LEAVE_FLOOR, label: "일반 1~3개월" },
  months4to6: { rate: 1.0, cap: 2_000_000, floor: PARENTAL_LEAVE_FLOOR, label: "일반 4~6개월" },
  months7plus: { rate: 0.8, cap: 1_600_000, floor: PARENTAL_LEAVE_FLOOR, label: "일반 7개월~" },
} as const satisfies Record<string, MonthlyBenefitRule>;

/** 한부모 근로자 특례 1~3개월 기준 (고용보험법 시행령 제95조의2) */
export const SINGLE_PARENT_FIRST3: MonthlyBenefitRule = {
  rate: 1.0,
  cap: 3_000_000,
  floor: PARENTAL_LEAVE_FLOOR,
  label: "한부모 1~3개월",
};

/** 요약표 출력용 제도 비교 데이터 */
export const PARENTAL_LEAVE_SUMMARY_TABLE = [
  { period: "1~2개월", general: "100% (상한 250만)", parents66: "100% (상한 250만)", singleParent: "100% (상한 300만)" },
  { period: "3개월", general: "100% (상한 250만)", parents66: "100% (상한 300만)", singleParent: "100% (상한 300만)" },
  { period: "4개월", general: "100% (상한 200만)", parents66: "100% (상한 350만)", singleParent: "100% (상한 200만)" },
  { period: "5개월", general: "100% (상한 200만)", parents66: "100% (상한 400만)", singleParent: "100% (상한 200만)" },
  { period: "6개월", general: "100% (상한 200만)", parents66: "100% (상한 450만)", singleParent: "100% (상한 200만)" },
  { period: "7~18개월", general: "80% (상한 160만)", parents66: "80% (상한 160만)", singleParent: "80% (상한 160만)" },
] as const;

export const PARENTAL_LEAVE_META = {
  lastVerified: "2026-12-29",
  sources: [
    { name: "고용보험법 제70조 육아휴직 급여 (국가법령정보센터)", url: "https://www.law.go.kr/법령/고용보험법/제70조" },
    {
      name: "고용보험법 시행령 제95조·제95조의2·제95조의3 (국가법령정보센터)",
      url: "https://www.law.go.kr/법령/고용보험법시행령/제95조",
    },
    {
      name: "남녀고용평등법 제19조·제19조의4 육아휴직 기간·분할 (국가법령정보센터)",
      url: "https://www.law.go.kr/법령/남녀고용평등과일ㆍ가정양립지원에관한법률/제19조",
    },
    { name: "고용24 — 육아휴직 급여 안내 및 모의계산", url: "https://www.work24.go.kr" },
    { name: "소득세법 제12조 제3호 마목 비과세 소득 (국가법령정보센터)", url: "https://www.law.go.kr/법령/소득세법" },
  ],
};
