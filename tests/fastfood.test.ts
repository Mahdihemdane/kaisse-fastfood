import { describe, expect, it } from "vitest";
import {
  calculateCashChange,
  calculateFastFoodTotals,
  formatMoney,
  nextCallNumber,
} from "@/lib/fastfood-math";

describe("fastfood-math", () => {
  it("calcule les totaux Menu Trio + TVA 13% et formate en DT", () => {
    const res = calculateFastFoodTotals([
      { quantity: 2, unitPriceMillimes: 20000, taxRateBps: 1300 },
    ]);
    expect(res.totalToPayMillimes).toBe(40000);
    expect(res.subtotalHtMillimes + res.taxMillimes).toBe(40000);
    expect(formatMoney(res.totalToPayMillimes)).toBe("40,000 DT");
  });

  it("génère un numéro d'appel client cyclique de 1 à 99", () => {
    expect(nextCallNumber(null)).toBe(1);
    expect(nextCallNumber(42)).toBe(43);
    expect(nextCallNumber(99)).toBe(1);
  });

  it("calcule le rendu monnaie", () => {
    expect(calculateCashChange(20000, 50000).changeMillimes).toBe(30000);
  });
});
