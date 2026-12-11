import {
  LOCAL_TAX_RATIO,
  WITHHOLDING_EXCEPTION_RATE,
  WITHHOLDING_PERIODS,
} from "@/data/rates/withholding";
import { floor10 } from "@/lib/format";

export interface WithholdingResult {
  /** 세전 지급(계약) 금액 */
  gross: number;
  incomeTax: number;
  localTax: number;
  totalTax: number;
  /** 실수령액 */
  net: number;
  incomeTaxRate: number;
  /** 표시용 총 세율 (예: 0.033) */
  totalRate: number;
}

/** 지급일(YYYY-MM-DD)에 적용되는 소득세율 */
export function incomeTaxRateFor(payDate: string, isException = false): number {
  if (isException) return WITHHOLDING_EXCEPTION_RATE;
  let rate = WITHHOLDING_PERIODS[0].incomeTaxRate;
  for (const p of WITHHOLDING_PERIODS) {
    if (payDate >= p.from) rate = p.incomeTaxRate;
  }
  return rate;
}

/**
 * 계약(세전) 금액 → 원천징수액·실수령액
 * 소득세·지방소득세 각각 10원 미만 절사.
 */
export function fromGross(gross: number, incomeTaxRate: number): WithholdingResult {
  const g = Math.max(0, Math.floor(gross));
  const incomeTax = floor10(g * incomeTaxRate);
  const localTax = floor10(incomeTax * LOCAL_TAX_RATIO);
  const totalTax = incomeTax + localTax;
  return {
    gross: g,
    incomeTax,
    localTax,
    totalTax,
    net: g - totalTax,
    incomeTaxRate,
    totalRate: Math.round(incomeTaxRate * (1 + LOCAL_TAX_RATIO) * 10000) / 10000,
  };
}

/**
 * 받은 금액(실수령액) → 세전 금액 역산.
 * 절사 때문에 정확히 일치하는 세전 금액이 여러 개거나 없을 수 있어,
 * 실수령액이 목표 이상이 되는 가장 작은 세전 금액을 찾는다.
 */
export function fromNet(net: number, incomeTaxRate: number): WithholdingResult {
  const target = Math.max(0, Math.floor(net));
  if (target === 0) return fromGross(0, incomeTaxRate);
  const totalRate = incomeTaxRate * (1 + LOCAL_TAX_RATIO);
  // 단순 나눗셈 결과가 정확히 맞으면 그 금액을 쓴다 (사람이 기대하는 값, 예: 967,000 → 1,000,000)
  const natural = Math.round(target / (1 - totalRate));
  if (fromGross(natural, incomeTaxRate).net === target) return fromGross(natural, incomeTaxRate);
  let g = Math.floor(target / (1 - totalRate));
  // 근사치 주변에서 보정
  while (g > 0 && fromGross(g - 1, incomeTaxRate).net >= target) g--;
  while (fromGross(g, incomeTaxRate).net < target) g++;
  return fromGross(g, incomeTaxRate);
}
