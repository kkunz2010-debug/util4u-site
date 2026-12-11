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
    description: "연봉·월급 실수령액, 시급·주휴수당, 퇴직금, 실업급여, 4대보험까지 일하는 사람을 위한 급여 계산기." },
  { slug: "tax", icon: "receipt", name: "세금", 
    description: "프리랜서 3.3%·2.2% 원천징수, 연말정산, 종합소득세, 부가세, 양도세 등 세금 계산기." },
  { slug: "home", icon: "house", name: "부동산·주거", 
    description: "주택담보대출, 전세대출, DSR·LTV, 청약 가점, 중개수수료, 취득세, 전월세 전환 계산기." },
  { slug: "money", icon: "wallet", name: "금융·대출", 
    description: "예적금 이자, 대출 상환, 중도상환수수료, 카드 할부, 환율, 목표 저축 계산기." },
  { slug: "benefit", icon: "landmark", name: "정부지원·복지", 
    description: "근로장려금, 부모급여, 기초연금, 국민연금, 청년 적금 등 정부 지원금 계산과 자격 확인." },
  { slug: "car", icon: "car", name: "자동차", 
    description: "자동차세, 취득·등록비, 할부, 유류비·전기차 충전비 계산기." },
  { slug: "date", icon: "calendar", name: "날짜·시간", 
    description: "D-day, 만 나이, 영업일, 전역일, 음력 변환, 근속연수 등 날짜 계산기와 시계·타이머." },
  { slug: "life", icon: "pulse", name: "건강·생활", 
    description: "BMI, 기초대사량, 임신 주수, 수면, 단위 변환 등 건강·생활 계산기." },
  { slug: "tools", icon: "wrench", name: "도구·변환", 
    description: "이미지 변환·압축, QR 코드, 글자 수 세기, 견적서 등 설치 없이 쓰는 웹 도구." },
  { slug: "fun", icon: "dice", name: "재미", 
    description: "심리테스트, 재미로 보는 MBTI, 궁합, 운세, 퀴즈와 미니 게임." },
];

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
