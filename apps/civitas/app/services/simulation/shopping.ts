/**
 * Where households shop: the share of their spending the city's own shops can take, from the
 * staffed shop jobs against the jobs its residents' spending supports. The rest is spent in the
 * region, so a town without commerce sends its residents' spending and its turnover tax away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { RETAIL_JOBS_PER_RESIDENT } from "./indicators";

/** The share of spending that goes on daily needs, which a town's first shops already cover. */
export const DAILY_SHARE = 0.6;

/** The share of the shops its residents support at which a city covers every daily need. */
export const DAILY_COVERAGE = 0.25;

/** The share of the shops its residents support at which a city keeps all of their spending. */
export const FULL_COVERAGE = 0.75;

/**
 * The share of household spending that stays with the city's businesses. Daily needs stay as
 * soon as a quarter of the shops residents could support are open; the rest stays as the city
 * nears three quarters. A game where households buy everything locally keeps it all.
 */
export function localShare(world: World): number {
	if (world.data.config.settings.shopping !== "local-shops") return 1;
	let coverage = shopCoverage(world);
	let daily = Math.min(1, coverage / DAILY_COVERAGE);
	let rest = Math.min(
		1,
		Math.max(0, (coverage - DAILY_COVERAGE) / (FULL_COVERAGE - DAILY_COVERAGE)),
	);
	return DAILY_SHARE * daily + (1 - DAILY_SHARE) * rest;
}

/** Staffed shop jobs against the shop jobs the residents' spending supports; 1 with no residents. */
export function shopCoverage(world: World): number {
	let wanted = world.data.stats.population * RETAIL_JOBS_PER_RESIDENT;
	if (wanted <= 0) return 1;
	let staffed = 0;
	for (let building of world.buildings()) {
		let category = world.content.buildings[building.type]?.category;
		if (category === "commercial" || category === "mixed") staffed += building.workers;
	}
	return staffed / wanted;
}
