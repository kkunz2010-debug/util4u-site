import {
  CARD,
  DEDUCTION_TOTAL_MAX,
  EARNED_DEDUCTION,
  EARNED_DEDUCTION_MAX,
  HOUSING,
  INCOME_TAX_STEPS,
  PENSION_ACCOUNT,
  PERSONAL,
  RENT,
  SPECIAL_CREDIT,
  type TaxStep,
} from "@/data/rates/year-end-tax";
import { floor1, floor10 } from "@/lib/format";
import { employeeInsurance, incomeTaxByTable } from "./salary";

const pos = (n: number) => Math.max(0, n);

function step(list: TaxStep[], amount: number): number {
  const a = pos(amount);
  let s = list[0];
  for (const x of list) if (a > x.over) s = x;
  return floor1(s.base + (a - s.over) * s.rate);
}

/** 근로소득공제 (소득세법 제47조) */
export function earnedIncomeDeduction(gross: number): number {
  return Math.min(pos(gross), EARNED_DEDUCTION_MAX, step(EARNED_DEDUCTION, gross));
}

/** 종합소득 산출세액 (소득세법 제55조) */
export function incomeTax(base: number): number {
  return step(INCOME_TAX_STEPS, base);
}

/** 과세표준에 적용되는 가장 높은 세율 */
export function marginalRate(base: number): number {
  let r = INCOME_TAX_STEPS[0].rate;
  for (const s of INCOME_TAX_STEPS) if (base > s.over) r = s.rate;
  return r;
}

/** 근로소득세액공제 (소득세법 제59조) */
export function earnedIncomeCredit(tax: number, gross: number): number {
  const raw = tax <= 1_300_000 ? tax * 0.55 : 715_000 + (tax - 1_300_000) * 0.3;
  let cap: number;
  if (gross <= 33_000_000) cap = 740_000;
  else if (gross <= 70_000_000) cap = Math.max(660_000, 740_000 - (gross - 33_000_000) * 0.008);
  else if (gross <= 120_000_000) cap = Math.max(500_000, 660_000 - (gross - 70_000_000) / 2);
  else cap = Math.max(200_000, 500_000 - (gross - 120_000_000) / 2);
  return floor1(Math.min(raw, cap));
}

/** 자녀세액공제 (소득세법 제59조의2 제1항) */
export function childCredit(n: number): number {
  if (n <= 0) return 0;
  if (n === 1) return 250_000;
  return 550_000 + (n - 2) * 400_000;
}

/* ───────── 신용카드 등 사용금액 소득공제 ───────── */

export interface CardInput {
  gross: number;
  credit: number;
  /** 체크카드·현금영수증 */
  debit: number;
  market: number;
  transit: number;
  /** 도서·공연·영화·체육시설. 총급여 7천만 원 초과면 쓰지 않는다 (결제수단 칸에 넣어야 함) */
  culture: number;
  /** 20세 이하 기본공제 자녀·손자녀 수 */
  children: number;
}

export interface CardResult {
  total: number;
  threshold: number;
  /** 한도 적용 전 공제 가능액 */
  raw: number;
  limit: number;
  basic: number;
  extra: number;
  deduction: number;
}

export function cardDeduction(i: CardInput): CardResult {
  const low = i.gross <= CARD.incomeLine;
  const culture = low ? i.culture : 0;
  const total = i.credit + i.debit + i.market + i.transit + culture;
  const threshold = i.gross * CARD.thresholdRatio;
  const limit = (low ? CARD.limitLow : CARD.limitHigh)[Math.min(2, pos(i.children))];
  if (total <= threshold) return { total, threshold, raw: 0, limit, basic: 0, extra: 0, deduction: 0 };

  const r = CARD.rate;
  // 최저사용금액(25%)은 신용카드 → 체크·현금·문화 → 전통시장·대중교통 순으로 채운다 (제2항 제6호)
  const fromCredit = Math.min(threshold, i.credit);
  const fromDebit = Math.min(threshold - fromCredit, i.debit + culture);
  const fromBonus = threshold - fromCredit - fromDebit;
  const bonus = (i.market + i.transit) * r.market + culture * r.culture;
  const raw = floor1(i.credit * r.credit + i.debit * r.debit + bonus - fromCredit * r.credit - fromDebit * r.debit - fromBonus * r.market);

  const basic = Math.min(raw, limit);
  const extra = floor1(Math.min(raw - basic, bonus, low ? CARD.extraLow : CARD.extraHigh));
  return { total, threshold, raw, limit, basic, extra, deduction: basic + extra };
}

/** 기본한도를 채우려면 체크카드·현금으로 얼마를 더 써야 하나 (만 원 단위 올림, 이미 채웠으면 0) */
export function debitToLimit(i: CardInput): number {
  const filled = (add: number) => {
    const r = cardDeduction({ ...i, debit: i.debit + add });
    return r.raw >= r.limit;
  };
  if (filled(0)) return 0;
  let lo = 0;
  let hi = 1_000_000_000_000;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (filled(mid)) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi / 10_000) * 10_000;
}

/* ───────── 월세 세액공제 ───────── */

export interface RentResult {
  eligible: boolean;
  rate: number;
  /** 공제 대상으로 인정되는 월세 */
  base: number;
  credit: number;
}

/** @param used 배우자가 먼저 공제받은 월세 (부부 합계 한도에서 뺀다) */
export function rentCredit(gross: number, yearlyRent: number, used = 0): RentResult {
  const eligible = gross > 0 && gross <= RENT.incomeMax;
  const rate = !eligible ? 0 : gross <= RENT.incomeLine ? RENT.rateLow : RENT.rateHigh;
  const base = eligible ? Math.min(pos(yearlyRent), pos(RENT.yearlyMax - used)) : 0;
  return { eligible, rate, base, credit: floor1(base * rate) };
}

/* ───────── 특별세액공제 ───────── */

/** 의료비: other=그 밖의 가족, own=본인·65세 이상·6세 이하·장애인, infertility=난임시술 */
export function medicalCredit(gross: number, other: number, own: number, infertility: number): number {
  const s = SPECIAL_CREDIT;
  const t = gross * s.medicalThreshold;
  const a = Math.min(s.medicalOtherMax, pos(other - t));
  const b = pos(own - pos(t - other));
  const c = pos(infertility - pos(t - other - own));
  return floor1((a + b) * s.medicalRate + c * s.infertilityRate);
}

/** 고향사랑기부금 (조세특례제한법 제58조) */
export function hometownCredit(amount: number): number {
  const a = Math.min(pos(amount), 20_000_000);
  return floor1((Math.min(a, 100_000) * 100) / 110 + Math.min(pos(a - 100_000), 100_000) * 0.4 + pos(a - 200_000) * 0.15);
}

export function donationCredit(amount: number): number {
  const s = SPECIAL_CREDIT;
  return floor1(Math.min(amount, s.donationHighLine) * s.donationRate + pos(amount - s.donationHighLine) * s.donationHighRate);
}

export function pensionAccountCredit(gross: number, savings: number, irp: number): number {
  const p = PENSION_ACCOUNT;
  const base = Math.min(p.totalMax, Math.min(p.savingsMax, savings) + irp);
  return floor1(base * (gross <= p.incomeLine ? p.rateLow : p.rateHigh));
}

/* ───────── 연말정산 전체 ───────── */

export interface YearEndInput {
  /** 총급여 = 연봉 − 비과세 */
  gross: number;
  spouse: boolean;
  /** 20세 이하 자녀 */
  kids: number;
  /** 그중 자녀세액공제 대상(2026년 귀속: 2016년 이전 출생) */
  creditKids: number;
  /** 60세 이상 부모 등 그 밖의 부양가족 */
  otherDependents: number;
  seniors: number;
  disabled: number;
  single: "none" | "parent" | "woman";
  /** 올해 태어난 자녀: 0 없음, 1 첫째, 2 둘째, 3 셋째 이상 */
  birth: number;
  wedding: boolean;
  card: Omit<CardInput, "gross" | "children">;
  /** 전세대출 원리금 상환액 */
  rentLoan: number;
  mortgageInterest: number;
  mortgageLimit: number;
  subscription: number;
  insurance: number;
  medicalOther: number;
  medicalOwn: number;
  infertility: number;
  /** 1인당 한도를 적용한 교육비 */
  education: number;
  donation: number;
  hometown: number;
  pensionSavings: number;
  irp: number;
  rent: number;
  /** 매달 뗀 소득세 합계(지방소득세 제외). null 이면 간이세액표로 추정 */
  paidTax: number | null;
}

export const EMPTY_YEAR_END: YearEndInput = {
  gross: 0, spouse: false, kids: 0, creditKids: 0, otherDependents: 0, seniors: 0, disabled: 0, single: "none", birth: 0, wedding: false,
  card: { credit: 0, debit: 0, market: 0, transit: 0, culture: 0 },
  rentLoan: 0, mortgageInterest: 0, mortgageLimit: 20_000_000, subscription: 0,
  insurance: 0, medicalOther: 0, medicalOwn: 0, infertility: 0, education: 0, donation: 0, hometown: 0,
  pensionSavings: 0, irp: 0, rent: 0, paidTax: null,
};

export interface YearEndLine {
  label: string;
  amount: number;
}

export interface YearEndResult {
  earnedDeduction: number;
  income: number;
  incomeDeductions: YearEndLine[];
  taxBase: number;
  computedTax: number;
  credits: YearEndLine[];
  /** 결정세액 (소득세) */
  finalTax: number;
  paidTax: number;
  paidEstimated: boolean;
  /** 양수면 환급, 음수면 추가 납부 (지방소득세 포함) */
  refundIncome: number;
  refundLocal: number;
  refund: number;
  usedStandard: boolean;
  card: CardResult;
  marginalRate: number;
}

/** 2026년 근로자 부담 보험료 1년치 추정 (국민연금 상·하한이 7월에 바뀌므로 반년씩) */
export function yearlyInsurance(gross: number): { pension: number; others: number } {
  const m = gross / 12;
  const a = employeeInsurance(m, "2026-01-01");
  const b = employeeInsurance(m, "2026-07-01");
  return { pension: (a.pension + b.pension) * 6, others: (a.health + a.ltc + a.employment + b.health + b.ltc + b.employment) * 6 };
}

export function yearEndTax(i: YearEndInput): YearEndResult {
  const gross = pos(i.gross);
  const earnedDeduction = earnedIncomeDeduction(gross);
  const income = gross - earnedDeduction;
  const ins = yearlyInsurance(gross);

  const people = 1 + (i.spouse ? 1 : 0) + i.kids + i.otherDependents;
  const single =
    i.single === "parent" && !i.spouse && i.kids > 0 ? PERSONAL.singleParent
    : i.single === "woman" && income <= PERSONAL.womanIncomeMax ? PERSONAL.woman
    : 0;
  const personal = people * PERSONAL.basic + i.seniors * PERSONAL.senior + i.disabled * PERSONAL.disabled + single;

  const subscription = gross <= HOUSING.subscriptionIncomeMax ? floor1(Math.min(i.subscription, HOUSING.subscriptionMax) * HOUSING.rate) : 0;
  const card = cardDeduction({ ...i.card, gross, children: i.kids });
  const earnedCredit = (tax: number) => earnedIncomeCredit(tax, gross);

  const commonCredits: YearEndLine[] = [
    { label: "자녀세액공제", amount: childCredit(Math.min(i.creditKids, i.kids)) },
    { label: "출산·입양 공제", amount: SPECIAL_CREDIT.birth[i.birth] ?? 0 },
    { label: "혼인 공제", amount: i.wedding ? SPECIAL_CREDIT.wedding : 0 },
    { label: "연금저축·IRP", amount: pensionAccountCredit(gross, i.pensionSavings, i.irp) },
    { label: "고향사랑기부금", amount: hometownCredit(i.hometown) },
  ];

  /** standard=true: 보험료·의료비·교육비·기부금·주택자금·월세를 신청하지 않고 13만 원을 받는 경우 */
  const run = (standard: boolean) => {
    // 전세대출 원리금 + 청약 400만 원, 주택담보대출 이자까지 합치면 상환 조건별 한도
    let housing = subscription;
    if (!standard) {
      housing = Math.min(HOUSING.rentLoanMax, floor1(i.rentLoan * HOUSING.rate) + subscription);
      if (i.mortgageInterest > 0) housing = Math.min(Math.max(i.mortgageLimit, HOUSING.rentLoanMax), housing + i.mortgageInterest);
    }
    const capped = Math.min(DEDUCTION_TOTAL_MAX, housing + card.deduction);
    const incomeDeductions: YearEndLine[] = [
      { label: `인적공제 (${people}명)`, amount: personal },
      { label: "국민연금 보험료", amount: ins.pension },
      { label: "건강·장기요양·고용보험료", amount: standard ? 0 : ins.others },
      { label: "주택자금·청약저축", amount: capped - Math.min(capped, card.deduction) },
      { label: "신용카드 등", amount: Math.min(capped, card.deduction) },
    ];
    const taxBase = pos(income - incomeDeductions.reduce((s, x) => s + x.amount, 0));
    const computedTax = incomeTax(taxBase);
    const credits: YearEndLine[] = [
      { label: "근로소득세액공제", amount: earnedCredit(computedTax) },
      ...commonCredits,
      ...(standard
        ? [{ label: "표준세액공제", amount: SPECIAL_CREDIT.standard }]
        : [
            { label: "보장성 보험료", amount: floor1(Math.min(i.insurance, SPECIAL_CREDIT.insuranceMax) * SPECIAL_CREDIT.insuranceRate) },
            { label: "의료비", amount: medicalCredit(gross, i.medicalOther, i.medicalOwn, i.infertility) },
            { label: "교육비", amount: floor1(i.education * SPECIAL_CREDIT.educationRate) },
            // 일반기부금 한도: 근로소득금액의 30%
            { label: "기부금", amount: donationCredit(Math.min(i.donation, income * 0.3)) },
            { label: "월세", amount: rentCredit(gross, i.rent).credit },
          ]),
    ];
    const finalTax = pos(computedTax - credits.reduce((s, x) => s + x.amount, 0));
    return { incomeDeductions, taxBase, computedTax, credits, finalTax };
  };

  const itemized = run(false);
  const standard = run(true);
  const usedStandard = standard.finalTax < itemized.finalTax;
  const best = usedStandard ? standard : itemized;

  const paidEstimated = i.paidTax === null;
  const paidTax = i.paidTax ?? incomeTaxByTable(gross / 12, people, Math.min(i.creditKids, i.kids)) * 12;
  const refundIncome = toTen(paidTax - best.finalTax);
  const refundLocal = toTen(paidTax * 0.1 - best.finalTax * 0.1);

  return {
    earnedDeduction,
    income,
    ...best,
    incomeDeductions: best.incomeDeductions.filter((x) => x.amount > 0),
    credits: best.credits.filter((x) => x.amount > 0),
    paidTax,
    paidEstimated,
    refundIncome,
    refundLocal,
    refund: refundIncome + refundLocal,
    usedStandard,
    card,
    marginalRate: best.taxBase > 0 ? marginalRate(best.taxBase) : 0,
  };
}

/** 10원 미만 버림 (환급·추가 납부 모두 0 쪽으로) */
function toTen(n: number): number {
  const v = floor10(Math.abs(n));
  return n < 0 && v > 0 ? -v : v;
}
