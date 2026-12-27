/**
 * 기준 중위소득 및 주요 복지사업 선정기준 비율 상수
 *
 * 근거 (2026-12-27 검증)
 * - 2026년 기준 중위소득: 보건복지부고시 제2025-135호 (2026년 1월 1일 시행)
 *   · 1인 2,564,238원 / 2인 4,199,292원 / 3인 5,359,036원 / 4인 6,494,738원
 *   · 5인 7,556,719원 / 6인 8,555,952원 / 7인 9,515,150원
 *   · 8인 이상: 7인 가구 기준 + (7인 - 6인 = 959,198원) × (가구원 수 - 7)
 * - 2027년 기준 중위소득: 보건복지부고시 제2026-157호 (2026년 7월 29일 전부개정, 2027년 1월 1일 시행)
 *   · 전년 대비 +6.70% 인상 (2015년 제도 도입 이후 최대 인상폭)
 *   · 1인 2,736,042원 / 2인 4,480,645원 / 3인 5,718,091원 / 4인 6,929,885원
 *   · 5인 8,063,019원 / 6인 9,129,201원 / 7인 10,152,665원
 *   · 8인 이상: 7인 가구 기준 + (7인 - 6인 = 1,023,464원) × (가구원 수 - 7)
 * - 국민기초생활보장 급여별 선정기준 비율 (2026·2027년 공통)
 *   · 생계급여 32% / 의료급여 40% / 주거급여 48% / 교육급여 50% (원 단위 반올림)
 * - 한부모가족 아동양육비 지원 기준: 2026년 65% 이하 → 2027년 66% 이하 확대 (성평등가족부)
 * - 직장가입자 건강보험료 본인부담 요율 (참고 역산용): 2026·2027년 3.595% (전체 7.19%의 절반, 장기요양보험료 제외)
 */

export type MedianIncomeYear = 2026 | 2027;

export interface MedianIncomeYearTable {
  /** 고시 번호 및 시행일 요약 */
  notice: string;
  /** 전년 대비 인상률 (%) */
  increaseRatePct: number;
  /** 1인~7인 가구 기준 중위소득 100% (월, 원) */
  baseBySize: readonly [number, number, number, number, number, number, number];
  /** 8인 이상 가구 1인 증가당 가산액 (7인 - 6인, 원) */
  extraPerPerson: number;
}

export const MEDIAN_INCOME_TABLE: Record<MedianIncomeYear, MedianIncomeYearTable> = {
  2026: {
    notice: "보건복지부고시 제2025-135호 (2026.01.01 시행)",
    increaseRatePct: 6.51,
    baseBySize: [
      2_564_238, // 1인
      4_199_292, // 2인
      5_359_036, // 3인
      6_494_738, // 4인
      7_556_719, // 5인
      8_555_952, // 6인
      9_515_150, // 7인
    ],
    extraPerPerson: 959_198, // 9,515,150 - 8,555,952
  },
  2027: {
    notice: "보건복지부고시 제2026-157호 (2027.01.01 시행)",
    increaseRatePct: 6.7,
    baseBySize: [
      2_736_042, // 1인
      4_480_645, // 2인
      5_718_091, // 3인
      6_929_885, // 4인
      8_063_019, // 5인
      9_129_201, // 6인
      10_152_665, // 7인
    ],
    extraPerPerson: 1_023_464, // 10,152,665 - 9,129,201
  },
};

export interface WelfareProgramSpec {
  id: string;
  name: string;
  /** 기준 중위소득 대비 상한 비율 (%) */
  ratioPct: number;
  /** 국민기초생활보장 4대 급여 여부 */
  isBasicLivelihood: boolean;
  /** 제도 한 줄 설명 */
  summary: string;
}

/** 연도별 주요 복지·지원사업 기준 중위소득 비율 */
export function welfareProgramsFor(year: MedianIncomeYear): WelfareProgramSpec[] {
  const singleParentRatio = year === 2027 ? 66 : 65;
  return [
    {
      id: "livelihood",
      name: "생계급여",
      ratioPct: 32,
      isBasicLivelihood: true,
      summary: "선정기준에서 소득인정액을 뺀 차액을 매월 현금 지급",
    },
    {
      id: "medical",
      name: "의료급여",
      ratioPct: 40,
      isBasicLivelihood: true,
      summary: "질병·부상 등 진료비·약제비 본인부담 경감 (부양의무자 기준 적용)",
    },
    {
      id: "housing",
      name: "주거급여",
      ratioPct: 48,
      isBasicLivelihood: true,
      summary: "임차가구 월세(기준임대료 한도) · 자가가구 주택 수선비 지원",
    },
    {
      id: "education",
      name: "교육급여 · 차상위계층",
      ratioPct: 50,
      isBasicLivelihood: true,
      summary: "초·중·고 교육활동지원비 및 차상위계층 각종 감면 기준",
    },
    {
      id: "single-parent",
      name: "한부모가족 지원",
      ratioPct: singleParentRatio,
      isBasicLivelihood: false,
      summary: year === 2027 ? "2027년 66%로 확대, 아동양육비 등 지원" : "2026년 65% 이하, 아동양육비 등 지원",
    },
    {
      id: "emergency",
      name: "긴급복지지원",
      ratioPct: 75,
      isBasicLivelihood: false,
      summary: "실직·질병·휴폐업 등 위기사유 발생 시 생계·의료비 긴급 지원",
    },
    {
      id: "standard-100",
      name: "기준 중위소득 100%",
      ratioPct: 100,
      isBasicLivelihood: false,
      summary: "재난적 의료비 · 청년내일저축계좌(일반) 등 중앙·지자체 기준선",
    },
    {
      id: "voucher-120",
      name: "지자체 바우처·청년지원 (120%)",
      ratioPct: 120,
      isBasicLivelihood: false,
      summary: "지역사회서비스투자사업·지자체 청년 주거·취업 지원 주요 상한",
    },
    {
      id: "maternal-150",
      name: "산모·신생아 건강관리 (150%)",
      ratioPct: 150,
      isBasicLivelihood: false,
      summary: "출산 가정 산후도우미 정부지원 표준 기준선 (지자체 예외 별도)",
    },
    {
      id: "childcare-200",
      name: "아이돌봄·청년자산형성 (200%)",
      ratioPct: 200,
      isBasicLivelihood: false,
      summary: "아이돌봄서비스 차등 정부지원 및 국가·지자체 중산층 지원 상한",
    },
  ];
}

/** 비율별 빠른 조회 프리셋 (%) */
export const COMMON_RATIOS = [32, 40, 48, 50, 60, 66, 75, 100, 120, 150, 180, 200] as const;

/** 직장가입자 건강보험료 본인부담 요율 (전체 7.19% ÷ 2 = 3.595%, 장기요양 제외, 2026·2027년 동일) */
export const WORKPLACE_NHIS_EMPLOYEE_RATE = 0.03595;

export const MEDIAN_INCOME_META = {
  lastVerified: "2026-12-27",
  sources: [
    {
      name: "보건복지부고시 제2026-157호 — 2027년 기준 중위소득 및 급여별 선정기준 (국가법령정보센터)",
      url: "https://www.law.go.kr/행정규칙/기준중위소득,생계급여ㆍ의료급여의수급자선정기준및최저보장수준",
    },
    {
      name: "보건복지부 — 2027년 기준 중위소득 및 기초생활보장 급여별 선정기준 안내",
      url: "https://www.mohw.go.kr",
    },
    {
      name: "복지로 — 복지서비스 모의계산 (국민기초생활보장·한부모가족 등)",
      url: "https://www.bokjiro.go.kr",
    },
    {
      name: "국민기초생활 보장법 제2조·제6조의2 (국가법령정보센터)",
      url: "https://www.law.go.kr/법령/국민기초생활보장법",
    },
  ],
};
