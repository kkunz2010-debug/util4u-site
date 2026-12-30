import { describe, expect, it } from "vitest";
import { fuelCost } from "./fuel-cost";

describe("유류비·충전비", () => {
  it("휘발유 월 1,000km, 12km/L, 1,834원 → 152,833원", () => {
    const r = fuelCost({ monthlyKm: 1000, efficiency: 12, unitPrice: 1834 });
    expect(r.monthly).toBe(152_833);
    expect(r.yearly).toBe(1_833_996);
    expect(r.perKm).toBe(153);
  });
  it("전기차 월 1,000km, 5km/kWh, 300원 → 60,000원", () => {
    expect(fuelCost({ monthlyKm: 1000, efficiency: 5, unitPrice: 300 }).monthly).toBe(60_000);
  });
  it("0 입력은 0", () => {
    expect(fuelCost({ monthlyKm: 1000, efficiency: 0, unitPrice: 300 }).monthly).toBe(0);
  });
});
