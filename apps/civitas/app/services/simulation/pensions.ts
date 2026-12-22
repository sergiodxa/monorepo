/**
 * The national pension: what the country pays each resident of pension age, from outside the
 * city's own books. It is real money arriving, so a city with many retirees spends more in its
 * shops than its wages alone would let it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { AGE_BANDS } from "./demography";

/**
 * A retiree's monthly pension as a share of `prices.wage`. In the City of Buenos Aires in the
 * third quarter of 2026, people drawing income from outside work received 0.57 of the basic
 * basket of a family of four on average, and one wage buys about one such basket.
 */
export const PENSION_WAGES = 0.55;

/** The age a resident starts drawing a pension. */
export const PENSION_AGE = 65;

/** Residents of pension age in the player's city. */
export function retirees(world: World): number {
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	let count = 0;
	for (let [index, band] of AGE_BANDS.entries()) {
		if (band.from >= PENSION_AGE) count += cohorts[index] ?? 0;
	}
	return count;
}

/** One retiree's pension this month, in currency; nothing in a game without pensions. */
export function pension(world: World): number {
	if (world.data.config.settings.pensions !== "national") return 0;
	return world.data.config.prices.wage * PENSION_WAGES;
}
