/**
 * 근로장려금(EITC) · 자녀장려금(CTC) 소득·재산 기준 및 산정식 상수
 *
 * 근거 (2026-12-26 검증)
 * - 근로장려금 신청자격·산정: 조세특례제한법 제100조의3, 제100조의5, 제100조의7 및 시행령 별표 11
 * - 자녀장려금 신청자격·산정: 조세특례제한법 제100조의28, 제100조의29
 *
 * 1) 근로장려금 기준 연도별 비교
 * - 2026년 귀속 (2027년 3월 하반기 반기신청 · 2027년 5월 정기신청 적용)
 *   · 단독가구: 총소득 2,200만 원 미만 / 최대 165만 원 (점증 ~400만 · 평탄 400~900만 · 점감 900~2,200만)
 *   · 홑벌이가구: 총소득 3,200만 원 미만 / 최대 285만 원 (점증 ~700만 · 평탄 700~1,400만 · 점감 1,400~3,200만)
 *   · 맞벌이가구: 총소득 4,400만 원 미만 / 최대 330만 원 (점증 ~800만 · 평탄 800~1,700만 · 점감 1,700~4,400만)
 * - 2027년 귀속 (2026-12-02 국회 본회의 통과 조세특례제한법 개정, 2027-01-01 개시 과세기간분부터 적용)
 *   · 단독가구: 총소득 2,600만 원 미만 / 최대 180만 원 (점증 ~400만 · 평탄 400~900만 · 점감 900~2,600만)
 *   · 홑벌이가구: 총소득 3,700만 원 미만 / 최대 310만 원 (점증 ~700만 · 평탄 700~1,400만 · 점감 1,400~3,700만)
 *   · 맞벌이가구: 총소득 5,200만 원 미만 / 최대 360만 원 (점증 ~800만 · 평탄 800~1,800만 · 점감 1,800~5,200만)
 *
 * 2) 자녀장려금 (2026·2027년 귀속 공통 유지)
 * - 만 18세 미만 부양자녀(중증장애인은 연령 무관) 1명당 최소 50만 원 ~ 최대 100만 원
 * - 부부 합산 연간 총소득 7,000만 원 미만 (단독가구 제외)
 *   · 홑벌이가구: 2,100만 원 미만 100만 원 / 2,100만~7,000만 원 미만 점감 (기울기 50/4,900)
 *   · 맞벌이가구: 2,500만 원 미만 100만 원 / 2,500만~7,000만 원 미만 점감 (기울기 50/4,500)
 * - 연말정산·종합소득세에서 받은 자녀세액공제액은 자녀장려금에서 중복 차감 (법 제100조의29 제2항)
 *
 * 3) 재산 요건 및 감액 (2026·2027년 공통 유지)
 * - 가구원 합산 재산 합계액 2억 4,000만 원 미만 (부채 미차감)
 * - 1억 7,000만 원 이상 ~ 2억 4,000만 원 미만: 산정액의 50% 감액 (법 제100조의5 제4항)
 *   (2026년 세법개정 과정에서 일부 거론된 2억 8,000만 원 상향안은 최종 본회의 통과안에 미반영)
 * - 기한 후 신청(6월~11월): 결정액의 5% 감액 (법 제100조의6 제7항)
 * - 최소 지급 기준: 근로장려금 1만 5,000원 미만 부지급, 점증 구간 10만 원 미만 시 10만 원, 점감 구간 3만 원 미만 시 3만 원 (법 제100조의5·제100조의7)
 */

export type CreditYear = 2026 | 2027;
export type HouseholdType = "single" | "singleEarner" | "dualEarner";

export interface EitcBracket {
  /** 연간 총소득 기준금액 (미만) */
  incomeLimit: number;
  /** 최대 지급액 (원) */
  maxAmount: number;
  /** 점증 구간 상한 = 평탄 구간 시작 (원) */
  plateauStart: number;
  /** 평탄 구간 상한 = 점감 구간 시작 (원) */
  plateauEnd: number;
}

export interface CtcBracket {
  /** 연간 총소득 기준금액 (미만) */
  incomeLimit: number;
  /** 자녀 1인당 최대 지급액 (원) */
  maxPerChild: number;
  /** 자녀 1인당 최소 지급액 (원) */
  minPerChild: number;
  /** 최대 지급액 평탄 구간 상한 (원) */
  plateauEnd: number;
}

/** 가구 유형 표시 라벨 */
export const HOUSEHOLD_OPTIONS: { value: HouseholdType; label: string; desc: string }[] = [
  { value: "single", label: "단독 가구", desc: "배우자 · 부양자녀 · 70세 이상 직계존속이 모두 없는 가구" },
  { value: "singleEarner", label: "홑벌이 가구", desc: "배우자 총급여액 등 300만 원 미만이거나, 부양자녀·70세 이상 직계존속이 있는 가구" },
  { value: "dualEarner", label: "맞벌이 가구", desc: "신청인과 배우자 각각의 총급여액 등이 300만 원 이상인 가구" },
];

/** 맞벌이 가구 인정 기준: 부부 각자 최소 총급여액 등 (원) */
export const DUAL_EARNER_EACH_MIN = 3_000_000;
/** 맞벌이 가구 합산 최소 총급여액 등 (각 300만 원 × 2 = 600만 원) */
export const DUAL_EARNER_COMBINED_MIN = DUAL_EARNER_EACH_MIN * 2;

/** 연도·가구 유형별 근로장려금 산정 구간 (조세특례제한법 제100조의5) */
export const EITC_RULES: Record<CreditYear, Record<HouseholdType, EitcBracket>> = {
  2026: {
    single: {
      incomeLimit: 22_000_000,
      maxAmount: 1_650_000,
      plateauStart: 4_000_000,
      plateauEnd: 9_000_000,
    },
    singleEarner: {
      incomeLimit: 32_000_000,
      maxAmount: 2_850_000,
      plateauStart: 7_000_000,
      plateauEnd: 14_000_000,
    },
    dualEarner: {
      incomeLimit: 44_000_000,
      maxAmount: 3_300_000,
      plateauStart: 8_000_000,
      plateauEnd: 17_000_000,
    },
  },
  2027: {
    single: {
      incomeLimit: 26_000_000,
      maxAmount: 1_800_000,
      plateauStart: 4_000_000,
      plateauEnd: 9_000_000,
    },
    singleEarner: {
      incomeLimit: 37_000_000,
      maxAmount: 3_100_000,
      plateauStart: 7_000_000,
      plateauEnd: 14_000_000,
    },
    dualEarner: {
      incomeLimit: 52_000_000,
      maxAmount: 3_600_000,
      plateauStart: 8_000_000,
      plateauEnd: 18_000_000,
    },
  },
};

/** 자녀장려금 산정 구간 (조세특례제한법 제100조의29, 2026·2027년 귀속 공통) */
export const CTC_RULES: Record<Exclude<HouseholdType, "single">, CtcBracket> = {
  singleEarner: {
    incomeLimit: 70_000_000,
    maxPerChild: 1_000_000,
    minPerChild: 500_000,
    plateauEnd: 21_000_000,
  },
  dualEarner: {
    incomeLimit: 70_000_000,
    maxPerChild: 1_000_000,
    minPerChild: 500_000,
    plateauEnd: 25_000_000,
  },
};

/** 재산 요건 및 감액 기준 (2026·2027년 귀속 공통) */
export const ASSET_LIMITS = {
  /** 50% 감액 시작 기준 (이상) */
  reductionStart: 170_000_000,
  /** 수급 상한 기준 (미만) */
  maxLimit: 240_000_000,
  /** 감액 구간 지급 비율 (50%) */
  reductionMultiplier: 0.5,
} as const;

/** 기한 후 신청 감액 비율 (5% 감액 → 95% 지급) */
export const LATE_APPLICATION_MULTIPLIER = 0.95;

/** 근로장려금 최소 지급 및 소액 처리 기준 (조세특례제한법 제100조의5·제100조의7) */
export const EITC_MIN_RULES = {
  /** 미만 시 미지급 (0원) */
  cutoff: 15_000,
  /** 점증 구간 최소 지급액 */
  increasingFloor: 100_000,
  /** 점감 구간 최소 지급액 */
  decreasingFloor: 30_000,
} as const;

export const EARNED_INCOME_CREDIT_META = {
  lastVerified: "2026-12-26",
  sources: [
    { name: "조세특례제한법 제100조의3·제100조의5·제100조의7 근로장려금 (국가법령정보센터)", url: "https://www.law.go.kr/법령/조세특례제한법" },
    { name: "조세특례제한법 제100조의28·제100조의29 자녀장려금 (국가법령정보센터)", url: "https://www.law.go.kr/법령/조세특례제한법" },
    { name: "국세청 — 근로·자녀장려금 제도 안내 및 산정표", url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2450&cntntsId=7781" },
    { name: "국세청 홈택스 — 근로·자녀장려금 모의계산", url: "https://www.hometax.go.kr" },
  ],
};
