import type { ComponentType } from "react";
import type { Source } from "@/calculators/types";

/** 직접 계산한 자료를 담은 읽을거리. 본문 숫자는 src/lib/calc 로직으로 뽑는다 (손으로 적지 않기) */
export interface Guide {
  slug: string;
  /** categories.ts 의 slug */
  category: string;
  /** 목록·메뉴용 짧은 제목 */
  short: string;
  h1: string;
  title: string;
  description: string;
  lead: string;
  keywords: string[];
  /** 계산에 쓴 가정 */
  assumptions: string;
  /** 핵심 요약 */
  summary: string[];
  /** 본문에서 다루는 계산기 slug */
  calculators: string[];
  sources: Source[];
  publishedAt: string;
  updatedAt: string;
  Body: ComponentType;
}
