import type { IconName } from "@/components/Icon";
export interface Source {
  name: string;
  url: string;
}

export interface Faq {
  q: string;
  a: string;
}

/** 계산기 한 개의 메타·본문 콘텐츠. 화면 로직(컴포넌트)과 분리해 둔다. */
export interface CalculatorMeta {
  /** URL 두 번째 세그먼트 */
  slug: string;
  /** categories.ts 의 slug */
  category: string;
  /** 메뉴·카드에 쓰는 짧은 이름 */
  name: string;
  icon: IconName;
  /** H1 */
  h1: string;
  /** <title> (사이트명은 자동으로 붙음) */
  title: string;
  /** 메타 디스크립션 (120~160자 권장) */
  description: string;
  /** H1 아래 한 줄 소개 */
  lead: string;
  /** 검색어 동의어 (사이트 내 검색용) */
  keywords: string[];
  /** 기준일 배지 (예: "2027년 1월 개정 반영") */
  basis?: string;
  /** "어떻게 계산하나요?" — 단계별 설명 */
  howTo: { title: string; body: string }[];
  /** 본문 추가 설명 문단 */
  notes?: string[];
  faq: Faq[];
  sources: Source[];
  /** 관련 계산기 slug (같은 카테고리가 아니어도 됨) */
  related: string[];
  /** 마지막으로 내용·요율을 검증한 날짜 */
  updatedAt: string;
  isNew?: boolean;
}
