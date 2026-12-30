/**
 * 계산기 메타 목록 (서버·클라이언트 공용, 가벼운 데이터만).
 * 새 계산기 추가 절차:
 *   1) src/calculators/<slug>/meta.ts + Calculator.tsx 작성
 *   2) 여기 CALCULATORS 배열에 meta 추가
 *   3) components.tsx 에 컴포넌트 등록
 *   4) 계산 로직은 src/lib/calc/ 에 두고 테스트 작성
 */
import { meta as dday } from "./dday/meta";
import { meta as freelancerTax } from "./freelancer-tax/meta";
import { meta as koreanAge } from "./korean-age/meta";
import { meta as salary } from "./salary/meta";
import { meta as insurance } from "./insurance/meta";
import { meta as hourlyWage } from "./hourly-wage/meta";
import { meta as severance } from "./severance/meta";
import { meta as annualLeave } from "./annual-leave/meta";
import { meta as vat } from "./vat/meta";
import { meta as loan } from "./loan/meta";
import { meta as savings } from "./savings/meta";
import { meta as brokerage } from "./brokerage/meta";
import { meta as area } from "./area/meta";
import { meta as bmi } from "./bmi/meta";
import { meta as percent } from "./percent/meta";
import { meta as charCount } from "./char-count/meta";
import { meta as yearEndTax } from "./year-end-tax/meta";
import { meta as cardDeduction } from "./card-deduction/meta";
import { meta as rentCredit } from "./rent-credit/meta";
import { meta as carTax } from "./car-tax/meta";
import { meta as dependentCheck } from "./dependent-check/meta";
import { meta as annualLeavePay } from "./annual-leave-pay/meta";
import { meta as ordinaryWage } from "./ordinary-wage/meta";
import { meta as businessDays } from "./business-days/meta";
import { meta as holidays } from "./holidays/meta";
import { meta as earlyRepayment } from "./early-repayment/meta";
import { meta as loanLimit } from "./loan-limit/meta";
import { meta as acquisitionTax } from "./acquisition-tax/meta";
import { meta as rentConversion } from "./rent-conversion/meta";
import { meta as fuelCost } from "./fuel-cost/meta";
import { meta as qrCode } from "./qr-code/meta";
import { meta as imageCompress } from "./image-compress/meta";
import { meta as unemployment } from "./unemployment/meta";
import { meta as earnedIncomeCredit } from "./earned-income-credit/meta";
import { meta as medianIncome } from "./median-income/meta";
import { meta as globalIncomeTax } from "./global-income-tax/meta";
import { meta as housingScore } from "./housing-score/meta";
import { meta as parentalLeave } from "./parental-leave/meta";
import { CATEGORIES } from "@/content/categories";
import type { CalculatorMeta } from "./types";

export const CALCULATORS: CalculatorMeta[] = [
  holidays, businessDays, ordinaryWage, annualLeavePay,
  carTax, fuelCost, dependentCheck,
  yearEndTax, cardDeduction, rentCredit,
  salary, insurance, hourlyWage, severance, annualLeave, unemployment, parentalLeave,
  freelancerTax, globalIncomeTax, vat,
  loan, loanLimit, earlyRepayment, savings,
  earnedIncomeCredit, medianIncome,
  brokerage, acquisitionTax, rentConversion, housingScore, area,
  dday, koreanAge, bmi,
  percent, charCount, qrCode, imageCompress,
];

/** 계산기가 하나라도 있는 분야만. 빈 분야는 메뉴·홈·주소 어디에도 만들지 않는다 */
export const ACTIVE_CATEGORIES = CATEGORIES.filter((c) => CALCULATORS.some((x) => x.category === c.slug));

export function getCalculator(category: string, slug: string): CalculatorMeta | undefined {
  return CALCULATORS.find((c) => c.category === category && c.slug === slug);
}

export function getCalculatorBySlug(slug: string): CalculatorMeta | undefined {
  return CALCULATORS.find((c) => c.slug === slug);
}

export function calculatorsIn(category: string): CalculatorMeta[] {
  return CALCULATORS.filter((c) => c.category === category);
}

/**
 * 계산기가 이 수보다 적은 분야 페이지는 내용이 얇아 Google이 안의 계산기 페이지와
 * 중복으로 보기 쉽다(서치콘솔 "Google에서 사용자와 다른 표준을 선택함").
 * 그런 분야 페이지는 noindex,follow 로 두고 사이트맵에서 뺀다. 계산기가 늘면 자동으로 다시 색인된다.
 */
export const MIN_INDEXED_CATEGORY_SIZE = 3;

export function isThinCategory(category: string): boolean {
  return calculatorsIn(category).length < MIN_INDEXED_CATEGORY_SIZE;
}

export function calcPath(c: Pick<CalculatorMeta, "category" | "slug">): string {
  return `/${c.category}/${c.slug}/`;
}
