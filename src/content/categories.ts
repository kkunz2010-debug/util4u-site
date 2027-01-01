import type { IconName } from "@/components/Icon";

/**
 * 대분류 — 기획서 v2 4장 "사용자 목적 기준 10개 대분류"
 * slug는 URL 첫 세그먼트가 된다: /{slug}/{계산기}/
 */
export interface Category {
  slug: string;
  name: string;
  icon: IconName;
  /** 카테고리 페이지 설명 (메타 디스크립션 겸용) */
  description: string;
}

export const CATEGORIES: Category[] = [
  { slug: "work", icon: "briefcase", name: "급여·근로", 
    description: "연봉·월급 실수령액, 4대보험, 시급·주휴수당, 퇴직금, 연차까지 일하는 사람을 위한 급여 계산기." },
  { slug: "tax", icon: "receipt", name: "세금", 
    description: "종합소득세, 연말정산 환급금, 부양가족 자격, 신용카드·월세 공제, 프리랜서 3.3%·2.2% 원천징수, 부가세를 바로 계산하는 세금 계산기." },
  { slug: "home", icon: "house", name: "부동산·주거", 
    description: "청약 가점, 주택 취득세, 전월세 전환율, 매매·전세·월세 중개보수(복비), 제곱미터·평 변환 등 집을 구할 때 쓰는 계산기." },
  { slug: "money", icon: "wallet", name: "금융·대출", 
    description: "상환 방식별 대출 이자와 예금·적금의 세후 만기 수령액을 계산하는 금융 계산기." },
  { slug: "benefit", icon: "landmark", name: "정부지원·복지", 
    description: "근로·자녀장려금, 기준 중위소득 등 가구 소득과 재산 기준에 따라 정부 지원금 예상액과 복지 수급 자격을 확인하는 계산기." },
  { slug: "car", icon: "car", name: "자동차", 
    description: "배기량과 등록 연도로 1년 자동차세를 구하고, 1월에 한꺼번에 낼 때 줄어드는 금액까지 확인하는 자동차 계산기." },
  { slug: "date", icon: "calendar", name: "날짜·시간", 
    description: "공휴일·대체공휴일 제외 영업일, D-day와 며칠째, 100일·1000일 기념일, 만 나이와 다음 생일까지 계산하는 날짜 계산기." },
  { slug: "life", icon: "pulse", name: "건강·생활", 
    description: "키와 몸무게로 BMI와 정상 체중 범위를 확인하는 건강 계산기." },
  { slug: "living", icon: "shoppingBag", name: "살림·쇼핑", 
    description: "단위가격 비교, 에어컨·제습기·공기청정기 적정 평형, 고기·쌀 인분, 가전 전기요금 계산 등 장보기와 살림에 바로 쓰는 계산기." },
  { slug: "tools", icon: "wrench", name: "도구·변환", 
    description: "이미지 용량 줄이기, QR코드 만들기, 퍼센트 계산, 글자 수·바이트 세기 등 설치 없이 브라우저에서 바로 쓰는 도구." },
  { slug: "fun", icon: "dice", name: "재미", 
    description: "심리테스트, 재미로 보는 MBTI, 궁합, 운세, 퀴즈와 미니 게임." },
];

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
