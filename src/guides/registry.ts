/**
 * 가이드 목록 (앞쪽 6개가 홈에 보임).
 * 새 가이드: src/guides/<slug>.tsx 작성 → 여기 추가. 메뉴·검색·사이트맵·계산기 페이지에 자동 연결된다.
 */
import { guide as acquisitionTaxTable } from "./acquisition-tax-table";
import { guide as airconSizeGuide } from "./aircon-size-guide";
import { guide as annualLeave } from "./annual-leave-timeline";
import { guide as brokerage } from "./brokerage-fee-table";
import { guide as carTaxTable } from "./car-tax-table";
import { guide as dualIncome } from "./dual-income-child-deduction";
import { guide as earnedIncomeCreditTable } from "./earned-income-credit-table";
import { guide as freelancerIncomeTax } from "./freelancer-income-tax";
import { guide as freelancer } from "./freelancer-withholding-2027";
import { guide as fuelVsEv } from "./fuel-vs-ev";
import { guide as holidayMeatGuide } from "./holiday-meat-guide";
import { guide as leavePlanner } from "./leave-planner-2027";
import { guide as loanLimitBySalary } from "./loan-limit-by-salary";
import { guide as loan } from "./loan-repayment-compare";
import { guide as minimumWage } from "./minimum-wage-2027";
import { guide as parentalLeaveTable } from "./parental-leave-table";
import { guide as salaryTable } from "./salary-table-2027";
import { guide as savings } from "./savings-real-interest";
import { guide as severance } from "./severance-examples";
import { guide as insurance } from "./social-insurance-2027";
import type { Guide } from "./types";
import { guide as unemploymentTable } from "./unemployment-table";
import { guide as holidayPay } from "./weekly-holiday-pay";

export const GUIDES: Guide[] = [leavePlanner, carTaxTable, dualIncome, salaryTable, freelancer, insurance, severance, holidayPay, annualLeave, minimumWage, loan, savings, brokerage, loanLimitBySalary, acquisitionTaxTable, fuelVsEv, unemploymentTable, earnedIncomeCreditTable, freelancerIncomeTax, parentalLeaveTable, airconSizeGuide, holidayMeatGuide];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

export function guidePath(g: Pick<Guide, "slug">): string {
  return `/guide/${g.slug}/`;
}

export function guidesFor(calculator: string): Guide[] {
  return GUIDES.filter((g) => g.calculators.includes(calculator));
}
