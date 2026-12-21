import { AREA_LIMIT_M2, EDU_RATE_HEAVY, HEAVY_RATE, SPECIAL_RATE_BASE, TIER_HIGH, TIER_LOW } from "@/data/rates/acquisition-tax";

export interface AcquisitionTaxInput {
  price: number;
  /** 취득 후 보유하게 되는 주택 수(이번 집 포함) */
  houses: number;
  /** 조정대상지역 안의 주택을 사는가 */
  adjusted: boolean;
  /** 일시적 2주택(처분 기한 안에 종전 주택을 팔 예정) */
  temporary: boolean;
  /** 전용면적(㎡) */
  area: number;
}

export interface AcquisitionTaxResult {
  /** 취득세율(소수, 중과 시 8%·12%) */
  rate: number;
  heavy: boolean;
  acquisition: number;
  education: number;
  special: number;
  total: number;
  /** 취득가액 대비 실질 부담률 */
  effectiveRate: number;
}

/** 지방세는 10원 미만 절사 */
const cut10 = (n: number) => Math.floor(n / 10 + 1e-6) * 10; // 부동소수점 오차 보정

/** 주택 유상취득 기본세율: 6억 이하 1%, 9억 초과 3%, 사이는 (취득가액×2/3억 − 3)% */
export function baseRate(price: number): number {
  if (price <= TIER_LOW) return 0.01;
  if (price > TIER_HIGH) return 0.03;
  return (price * 2) / 300_000_000 / 100 - 0.03;
}

export function acquisitionTax(i: AcquisitionTaxInput): AcquisitionTaxResult {
  const heavyRate = heavyRateOf(i);
  const heavy = heavyRate !== null;
  const rate = heavyRate ?? baseRate(i.price);
  const acquisition = cut10(i.price * rate);
  const education = cut10(i.price * (heavy ? EDU_RATE_HEAVY : rate / 10));
  const over85 = i.area > AREA_LIMIT_M2;
  const specialRate = !over85 ? 0 : heavy ? (rate - 0.02) / 10 : SPECIAL_RATE_BASE;
  const special = cut10(i.price * specialRate);
  const total = acquisition + education + special;
  return { rate, heavy, acquisition, education, special, total, effectiveRate: i.price > 0 ? total / i.price : 0 };
}

function heavyRateOf(i: AcquisitionTaxInput): number | null {
  if (i.houses <= 1) return null;
  if (i.houses === 2 && i.temporary) return null;
  // 조정대상지역: 2주택 8%, 3주택 이상 12% / 그 밖: 3주택 8%, 4주택 이상 12%
  const step = i.houses - (i.adjusted ? 1 : 2);
  return step <= 0 ? null : step === 1 ? HEAVY_RATE.two : HEAVY_RATE.threeUp;
}
