/**
 * How each social class holds its home: owning, renting, or informal and lent, from the City
 * of Buenos Aires' tenure shares. It sets the share of a home's market rent a household pays in
 * cash, so only real renters pay landlords and an owner pays its building's fees.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { RENT_SHARE } from "./social-classes";

/** How a class holds its homes, as shares of its households; the rest live informally or lent. */
export interface Tenure {
	own: number;
	rent: number;
}

/**
 * Tenure by class, poorest first: 52% own, 36% rent and 12% live informally city-wide (IDECBA,
 * 2025), owning rising and informality falling with income, interpolated from quintiles.
 */
export const TENURE: ReadonlyArray<Tenure> = [
	{ own: 0.4, rent: 0.35 },
	{ own: 0.4, rent: 0.35 },
	{ own: 0.45, rent: 0.38 },
	{ own: 0.5, rent: 0.4 },
	{ own: 0.55, rent: 0.38 },
	{ own: 0.62, rent: 0.35 },
	{ own: 0.62, rent: 0.35 },
	{ own: 0.62, rent: 0.35 },
];

/** The share of a home's market rent an owner pays in building fees and upkeep. */
export const OWNER_COSTS = 0.2;

/**
 * The share of a home's market rent a household of class `index` pays in cash: a renter all of
 * it, an owner its fees, an informal or lent home nothing. Saves from before tenure pay it all.
 */
export function cashRentShare(world: World, index: number): number {
	if (world.data.config.settings.tenure !== "census") return 1;
	let tenure = TENURE[index] ?? { own: 0, rent: 1 };
	return tenure.rent + tenure.own * OWNER_COSTS;
}

/**
 * The share of a home's rent a household of class `index` weighs when it judges the home: the
 * cash it pays under census tenure, the class's earlier rent share in saves from before it.
 */
export function burdenRentShare(world: World, index: number): number {
	if (world.data.config.settings.tenure !== "census") return RENT_SHARE[index] ?? 1;
	return cashRentShare(world, index);
}

/**
 * The share of a building's market rent its residents pay in cash, by their classes. A building
 * with no residents counted by class pays it all.
 */
export function buildingCashShare(
	world: World,
	classes: ReadonlyArray<number> | undefined,
): number {
	let residents = 0;
	let paid = 0;
	for (let [index, count] of (classes ?? []).entries()) {
		residents += count;
		paid += count * cashRentShare(world, index);
	}
	return residents > 0 ? paid / residents : 1;
}
