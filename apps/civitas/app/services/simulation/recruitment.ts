/**
 * Qualified staff hired from the rest of the province for the posts a city's own residents
 * cannot fill: they commute in, a share of the shortfall at a time, and cost their employer a
 * wage premium each month, so a school or clinic always opens in the end, at a price.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { toCentavos } from "./money";
import { providersByBuilding } from "./providers";
import { wageLevel } from "./wage-level";

/** Share of the unfilled posts regional recruitment fills each month, one post at least. */
export const RECRUITED_PER_MONTH = 1 / 3;

/** What a regional hire costs on top of the local wage, as a share of it, each month. */
export const REGIONAL_PREMIUM = 0.5;

/** Qualified posts a service needs, and who fills them: residents first, then regional staff. */
export interface StaffPosts {
	needed: number;
	local: number;
	regional: number;
}

/** A service's posts while nothing is open: none needed and nobody hired. */
export function noStaff(): StaffPosts {
	return { needed: 0, local: 0, regional: 0 };
}

/**
 * Next month's regional staff: a third of the posts residents leave unfilled are hired each
 * month, and staff the city no longer needs, because residents qualified or a building closed,
 * leave at once.
 */
export function nextRegional(regional: number, needed: number, local: number): number {
	let gap = Math.max(0, Math.ceil(needed - local));
	if (regional >= gap) return gap;
	return regional + Math.ceil((gap - regional) * RECRUITED_PER_MONTH);
}

/**
 * Charges each employer its share of the regional staff's premium, split by the posts each of
 * its buildings needs, paid to the rest of the province where the staff live. Returns the
 * centavos paid.
 * @param posts Each building's id and the qualified posts it needs.
 */
export function payRegionalPremium(
	world: World,
	regional: number,
	posts: ReadonlyArray<{ building: { id: string; owner: string }; needed: number }>,
): number {
	let needed = posts.reduce((sum, post) => sum + post.needed, 0);
	if (regional === 0 || needed === 0) return 0;
	let premium = regional * world.data.config.prices.wage * wageLevel(world) * REGIONAL_PREMIUM;
	let paid = 0;
	let providers = providersByBuilding(world);
	for (let { building, needed: own } of posts) {
		let payer = providers.get(building.id)?.account ?? building.owner;
		let amount = toCentavos((premium * own) / needed);
		paid += world.transfer(payer, world.data.city.external, amount, "regional-staff");
	}
	return paid;
}
