/**
 * Money as whole centavos. Every balance, transfer and ledger entry is an integer number of
 * centavos, so sums are exact; prices and rates stay in currency units, fractional when they
 * are rates, and an amount computed from them rounds once, half to even, where it is charged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Centavos in one currency unit. */
export const CENTAVOS_PER_UNIT = 100;

/**
 * Rounds a computed amount of centavos to a whole one, half to even: a tie goes to the even
 * neighbour, so the many small charges a city makes round up as often as down and no account
 * drifts. Anything that is no finite number answers 0, which moves nothing.
 */
export function roundCentavos(amount: number): number {
	if (!Number.isFinite(amount)) return 0;
	let floor = Math.floor(amount);
	let fraction = amount - floor;
	if (fraction > 0.5) return floor + 1;
	if (fraction < 0.5) return floor;
	return floor % 2 === 0 ? floor : floor + 1;
}

/**
 * Whole centavos for an amount in currency units, rounded once by {@link roundCentavos}. The
 * float error a decimal price carries is cleared to a millionth of a centavo first, so `0.015`
 * is the tie it reads as at any magnitude a budget reaches.
 *
 * @example toCentavos(kWh * prices.electricityTariff)
 */
export function toCentavos(units: number): number {
	return roundCentavos(Number((units * CENTAVOS_PER_UNIT).toFixed(6)));
}

/** An amount of centavos read in currency units, for display and reports. */
export function toUnits(centavos: number): number {
	return centavos / CENTAVOS_PER_UNIT;
}
