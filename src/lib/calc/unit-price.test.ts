import { describe, expect, it } from "vitest";
import { compareUnitPrices, formatTotalQty, formatUnitPrice } from "./unit-price";

describe("unit-price compareUnitPrices", () => {
  it("compares mixed weight units (g vs kg) per 100g with statutory rounding", () => {
    const res = compareUnitPrices({
      dimension: "weight",
      displayBase: 100,
      items: [
        { id: "a", name: "소포장 350g", price: 4_900, amount: 350, unit: "g", packCount: 1 },
        { id: "b", name: "대용량 1.2kg", price: 14_400, amount: 1.2, unit: "kg", packCount: 1 },
      ],
    });

    expect(res.validCount).toBe(2);
    expect(res.displayUnitLabel).toBe("100g");
    expect(res.bestIds).toEqual(["b"]);
    expect(res.items[0].unitPriceRounded).toBe(1400); // 4900 / 350 * 100 = 1400
    expect(res.items[1].unitPriceRounded).toBe(1200); // 14400 / 1200 * 100 = 1200
    expect(res.items[0].rank).toBe(2);
    expect(res.items[1].rank).toBe(1);
    expect(res.items[0].diffPerUnit).toBeCloseTo(200, 4);
    expect(res.items[0].diffPct).toBeCloseTo((200 / 1200) * 100, 4);
    expect(res.items[0].extraCostForOwnQty).toBe(700); // 200원/100g * 3.5 = 700원
  });

  it("compares bottled water in mixed volume units (500ml×20 vs 2L×6) per 100ml", () => {
    const res = compareUnitPrices({
      dimension: "volume",
      displayBase: 100,
      items: [
        { id: "a", name: "500ml×20", price: 6_800, amount: 500, unit: "ml", packCount: 20 },
        { id: "b", name: "2L×6", price: 5_400, amount: 2, unit: "L", packCount: 6 },
      ],
    });

    expect(res.items[0].totalBaseQty).toBe(10_000);
    expect(res.items[1].totalBaseQty).toBe(12_000);
    expect(res.items[0].unitPriceExact).toBeCloseTo(68, 4);
    expect(res.items[1].unitPriceExact).toBeCloseTo(45, 4);
    expect(res.bestIds).toEqual(["b"]);
    expect(res.savingPctVsWorst).toBeCloseTo(((68 - 45) / 68) * 100, 3);
  });

  it("compares toilet paper by official 10m standard (27m×30 vs 30m×24)", () => {
    const res = compareUnitPrices({
      dimension: "length",
      displayBase: 10,
      items: [
        { id: "a", name: "30롤(27m)", price: 16_900, amount: 27, unit: "m", packCount: 30 },
        { id: "b", name: "24롤(30m)", price: 13_900, amount: 30, unit: "m", packCount: 24 },
      ],
    });

    // 16900 / 810 * 10 = 208.64... → 209원, 13900 / 720 * 10 = 193.05... → 193원
    expect(res.displayUnitLabel).toBe("10m");
    expect(res.items[0].totalBaseQty).toBe(810);
    expect(res.items[1].totalBaseQty).toBe(720);
    expect(res.items[0].unitPriceRounded).toBe(209);
    expect(res.items[1].unitPriceRounded).toBe(193);
    expect(res.bestIds).toEqual(["b"]);
  });

  it("detects shipping/discount reversal (shippingFlipped)", () => {
    const res = compareUnitPrices({
      dimension: "weight",
      displayBase: 100,
      items: [
        { id: "a", name: "500g 유료배송", price: 5_000, shipping: 3_000, amount: 500, unit: "g", packCount: 1 },
        { id: "b", name: "1kg 무료배송", price: 11_000, shipping: 0, amount: 1, unit: "kg", packCount: 1 },
      ],
    });

    // 순수 상품가는 A(1,000원/100g) < B(1,100원/100g)이지만, 배송비 포함 시 A(1,600원) > B(1,100원)
    expect(res.shippingFlipped).toBe(true);
    expect(res.items[0].priceOnlyUnitExact).toBe(1000);
    expect(res.items[0].unitPriceExact).toBe(1600);
    expect(res.items[1].unitPriceExact).toBe(1100);
    expect(res.bestIds).toEqual(["b"]);
  });

  it("applies coupon discount and clamps effectivePrice to at least 0", () => {
    const res = compareUnitPrices({
      dimension: "count",
      displayBase: 1,
      items: [
        { id: "a", name: "물티슈 A", price: 10_900, discount: 2_000, shipping: 0, amount: 70, unit: "sheet", packCount: 10 },
        { id: "b", name: "물티슈 B", price: 13_900, discount: 0, shipping: 0, amount: 100, unit: "sheet", packCount: 10 },
      ],
    });

    expect(res.displayUnitLabel).toBe("1매");
    // A: 8900 / 700 = 12.714원, B: 13900 / 1000 = 13.9원
    expect(res.items[0].effectivePrice).toBe(8_900);
    expect(res.items[0].unitPriceExact).toBeCloseTo(12.7143, 3);
    expect(res.items[1].unitPriceExact).toBeCloseTo(13.9, 3);
    expect(res.bestIds).toEqual(["a"]);
    expect(res.shippingFlipped).toBe(true); // 할인 전엔 B(13.9) < A(15.57)
  });

  it("handles exact ties across multiple products", () => {
    const res = compareUnitPrices({
      dimension: "length",
      displayBase: 1,
      items: [
        { id: "a", name: "A", price: 10_000, shipping: 2_500, amount: 25, unit: "m", packCount: 30 }, // 12500/750 = 16.6667
        { id: "b", name: "B", price: 12_000, shipping: 0, amount: 30, unit: "m", packCount: 24 }, // 12000/720 = 16.6667
      ],
    });

    expect(res.allTied).toBe(true);
    expect(res.bestIds).toEqual(["a", "b"]);
    expect(res.items[0].rank).toBe(1);
    expect(res.items[1].rank).toBe(1);
    expect(res.savingPctVsWorst).toBe(0);
  });

  it("handles 4 products and invalid/empty inputs safely", () => {
    const res = compareUnitPrices({
      dimension: "weight",
      displayBase: 10,
      items: [
        { id: "a", name: "", price: 15_000, amount: 500, unit: "g", packCount: 1 }, // 300원/10g
        { id: "b", name: "원두 B", price: 24_000, amount: 1, unit: "kg", packCount: 1 }, // 240원/10g
        { id: "c", name: "원두 C", price: 0, amount: 500, unit: "g", packCount: 1 }, // invalid
        { id: "d", name: "원두 D", price: 9_000, amount: 200, unit: "g", packCount: 1 }, // 450원/10g
      ],
    });

    expect(res.validCount).toBe(3);
    expect(res.items[0].name).toBe("상품 A");
    expect(res.items[2].valid).toBe(false);
    expect(res.items[2].rank).toBe(0);
    expect(res.items[1].rank).toBe(1);
    expect(res.items[0].rank).toBe(2);
    expect(res.items[3].rank).toBe(3);
  });

  it("formats total quantities and small unit prices cleanly", () => {
    expect(formatTotalQty(10_000, "volume")).toBe("10,000ml (10L)");
    expect(formatTotalQty(500, "weight")).toBe("500g");
    expect(formatTotalQty(1500, "weight")).toBe("1,500g (1.5kg)");
    expect(formatTotalQty(810, "length")).toBe("810m");
    expect(formatTotalQty(700, "count", "sheet")).toBe("700매");
    expect(formatUnitPrice(12.74)).toBe("12.7원");
    expect(formatUnitPrice(45)).toBe("45원");
    expect(formatUnitPrice(1245.6)).toBe("1,246원");
  });
});
