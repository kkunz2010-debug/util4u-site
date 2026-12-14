import { CAR_AGE, CAR_CC_RATES, CAR_EDU_RATE, CAR_FLAT, PREPAY_RATE } from "@/data/rates/car-tax";
import { floor10 } from "@/lib/format";

export type CarKind = "car" | "electric" | "van" | "truck";

export interface CarTaxInput {
  kind: CarKind;
  /** 배기량 (승용차만) */
  cc: number;
  /** 최대적재량 kg (화물차만) */
  loadKg: number;
  taxYear: number;
  /** 차령기산일이 속하는 연도와 반기 (보통 최초 신규등록일) */
  regYear: number;
  regHalf: 1 | 2;
}

export interface HalfTax {
  /** 차령 (등록한 해 = 1) */
  age: number;
  /** 차령 경감률 0~0.5 */
  cut: number;
  tax: number;
  edu: number;
  total: number;
}

/** 차령 (지방세법 시행령 제122조 제2항). 하반기에 등록한 차는 1기분이 한 살 적다 */
export function carAge(taxYear: number, regYear: number, regHalf: 1 | 2, term: 1 | 2): number {
  return Math.max(0, taxYear - regYear + (regHalf === 2 && term === 1 ? 0 : 1));
}

/** 차령 경감률 (지방세법 제127조 제1항 제2호) */
export function ageCut(age: number): number {
  return age < CAR_AGE.start ? 0 : Math.round((Math.min(age, CAR_AGE.max) - 2) * CAR_AGE.perYear * 100) / 100;
}

/** 경감 전 연세액 */
export function baseCarTax(i: Pick<CarTaxInput, "kind" | "cc" | "loadKg">): number {
  if (i.kind === "electric") return CAR_FLAT.electric;
  if (i.kind === "van") return CAR_FLAT.van;
  if (i.kind === "truck") return (CAR_FLAT.truck.find((t) => i.loadKg <= t.max) ?? CAR_FLAT.truck[CAR_FLAT.truck.length - 1]).tax;
  return i.cc * CAR_CC_RATES.find((r) => i.cc <= r.max)!.perCc;
}

export type PrepayMonth = 1 | 3 | 6 | 9;

export interface Prepay {
  month: PrepayMonth;
  /** 자동차세 공제액 */
  discount: number;
  /** 지방교육세까지 줄어드는 금액 */
  saved: number;
  /** 할인 뒤 1년 총액 */
  yearTotal: number;
}

const daysInYear = (y: number) => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365);
/** 납부기한 다음 날 ~ 12월 31일 */
const DAYS_LEFT = { 1: 334, 3: 275, 9: 92 } as const;

export function carTax(i: CarTaxInput) {
  const base = baseCarTax(i);
  // 지방교육세는 비영업용 승용차(전기차 포함)에만 붙는다 (지방세법 제150조 제7호)
  const eduRate = i.kind === "car" || i.kind === "electric" ? CAR_EDU_RATE : 0;
  const half = (term: 1 | 2): HalfTax => {
    const age = carAge(i.taxYear, i.regYear, i.regHalf, term);
    const cut = i.kind === "car" ? ageCut(age) : 0;
    const tax = floor10((base / 2) * (1 - cut));
    const edu = floor10(tax * eduRate);
    return { age, cut, tax, edu, total: tax + edu };
  };
  const first = half(1);
  const second = half(2);
  const tax = first.tax + second.tax;
  const total = first.total + second.total;

  const discountOf = (m: PrepayMonth) => {
    if (m === 6) return second.tax * PREPAY_RATE;
    if (m === 9) return second.tax * (DAYS_LEFT[9] / 184) * PREPAY_RATE;
    return tax * (DAYS_LEFT[m] / daysInYear(i.taxYear)) * PREPAY_RATE;
  };
  const prepay = ([1, 3, 6, 9] as const).map((month): Prepay => {
    const discount = floor10(discountOf(month));
    const saved = discount + floor10(discount * eduRate);
    return { month, discount, saved, yearTotal: total - saved };
  });
  return { base, first, second, tax, edu: first.edu + second.edu, total, prepay };
}
