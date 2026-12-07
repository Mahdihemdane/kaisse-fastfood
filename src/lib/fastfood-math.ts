/**
 * Calculs métier Fast-Food : Menu Combo (Frites + Boisson), TVA multi-taux,
 * remise, timbre fiscal et numéro d'appel client cyclique (#01 -> #99).
 */

export interface FastFoodLine {
  quantity: number;
  unitPriceMillimes: number;
  taxRateBps: number;
}

export function formatMoney(
  millimes: number,
  currency = "TND",
  decimals = 3
): string {
  const divisor = Math.pow(10, decimals);
  const amount = (millimes / divisor).toFixed(decimals).replace(".", ",");
  const symbol = currency === "TND" ? "DT" : currency;
  return `${amount} ${symbol}`;
}

export function calculateFastFoodTotals(
  lines: FastFoodLine[],
  discountPct = 0,
  includeFiscalStamp = false,
  fiscalStampMillimes = 1000
) {
  const grossTtcMillimes = lines.reduce(
    (s, l) => s + Math.max(0, l.quantity) * l.unitPriceMillimes,
    0
  );
  const clampedPct = Math.min(100, Math.max(0, discountPct));
  const discountMillimes = Math.round((grossTtcMillimes * clampedPct) / 100);
  const netTtc = Math.max(0, grossTtcMillimes - discountMillimes);
  const ratio = grossTtcMillimes > 0 ? netTtc / grossTtcMillimes : 1;

  let subtotalHtMillimes = 0;
  let taxMillimes = 0;
  for (const line of lines) {
    const lineNet = Math.round(
      Math.max(0, line.quantity) * line.unitPriceMillimes * ratio
    );
    const ht = Math.round((lineNet * 10000) / (10000 + line.taxRateBps));
    subtotalHtMillimes += ht;
    taxMillimes += lineNet - ht;
  }

  const fiscalStamp = includeFiscalStamp && netTtc > 0 ? fiscalStampMillimes : 0;
  return {
    grossTtcMillimes,
    discountMillimes,
    subtotalHtMillimes,
    taxMillimes,
    fiscalStampMillimes: fiscalStamp,
    totalToPayMillimes: netTtc + fiscalStamp,
  };
}

export function nextCallNumber(lastCallNumber: number | null | undefined): number {
  if (!lastCallNumber || lastCallNumber >= 99) return 1;
  return lastCallNumber + 1;
}

export function calculateCashChange(
  dueMillimes: number,
  tenderedMillimes: number
): { isEnough: boolean; changeMillimes: number; missingMillimes: number } {
  const diff = tenderedMillimes - dueMillimes;
  return diff >= 0
    ? { isEnough: true, changeMillimes: diff, missingMillimes: 0 }
    : { isEnough: false, changeMillimes: 0, missingMillimes: Math.abs(diff) };
}
