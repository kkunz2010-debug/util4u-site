export interface FuelCostInput {
  /** 월 주행거리(km) */
  monthlyKm: number;
  /** 연비: 내연기관 km/L, 전기차 km/kWh */
  efficiency: number;
  /** 단가: 원/L 또는 원/kWh */
  unitPrice: number;
}

export interface FuelCostResult {
  monthly: number;
  yearly: number;
  perKm: number;
  /** 월 소비량 (L 또는 kWh) */
  monthlyUnits: number;
}

export function fuelCost({ monthlyKm, efficiency, unitPrice }: FuelCostInput): FuelCostResult {
  if (monthlyKm <= 0 || efficiency <= 0 || unitPrice <= 0) return { monthly: 0, yearly: 0, perKm: 0, monthlyUnits: 0 };
  const monthlyUnits = monthlyKm / efficiency;
  const monthly = Math.round(monthlyUnits * unitPrice);
  return { monthly, yearly: monthly * 12, perKm: Math.round(unitPrice / efficiency), monthlyUnits };
}
