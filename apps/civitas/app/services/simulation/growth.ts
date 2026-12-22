/**
 * How the city's outside demand grows with it: the market for its industry, and the jobs and
 * workers the surrounding region trades with it. Growth feeds itself, but at a capped yearly
 * rate, so a city's size is limited by what its player builds rather than by a constant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GameSettings } from "./settings";
import type { WorldConfig } from "./types";
import type { World } from "./world";

/** How fast a game's outside demand follows its city. */
export type GrowthPace = GameSettings["growthPace"];

/** Each pace's share of the normal rate cap; a fixed pace never moves the market. */
const PACE_FACTOR: Readonly<Record<GrowthPace, number>> = {
	fixed: 0,
	slow: 2 / 3,
	normal: 1,
	fast: 1.5,
};

/** The yearly rate cap a city of a million approaches. */
const MATURE_RATE = 0.12;

/** What a young city's cap adds to the mature rate. */
const YOUNG_EXTRA = 0.18;

/**
 * Residents at which a city's cap has eased half way to the mature rate; the cap holds near the
 * young rate well below it and falls quickly past it.
 */
const EASING_RESIDENTS = 60_000;

/** The outside market's ceiling, in jobs per resident; above what a city needs, so it never binds. */
export const EXPORT_JOBS_PER_RESIDENT = 0.5;

/** Regional jobs open to the city's residents, per resident. */
export const REGIONAL_JOBS_PER_RESIDENT = 0.05;

/** Regional workers who will take the city's open jobs, per resident. */
export const REGIONAL_LABOR_PER_RESIDENT = 0.1;

/**
 * The most the outside market grows in a year at `pace` for a city of `residents`: about 30% for a
 * city of tens of thousands at normal pace, 17% at 100,000 and 12% near a million.
 */
export function yearlyGrowthCap(pace: GrowthPace, residents: number): number {
	let scale = Math.max(0, residents) / EASING_RESIDENTS;
	let normal = MATURE_RATE + YOUNG_EXTRA / (1 + scale * scale);
	return normal * PACE_FACTOR[pace];
}

/**
 * The outside market's jobs a month after `current`: towards a ceiling that grows with the city,
 * by at most a twelfth of the yearly cap either way, so it rises with a growing city and falls
 * gradually behind a shrinking one. A fixed pace keeps the configured `base`.
 */
export function nextExportJobs(
	current: number,
	options: { pace: GrowthPace; residents: number; base: number },
): number {
	if (options.pace === "fixed") return options.base;
	let ceiling = Math.max(options.base, EXPORT_JOBS_PER_RESIDENT * options.residents);
	let step =
		(Math.max(current, options.base) * yearlyGrowthCap(options.pace, options.residents)) / 12;
	if (current < ceiling) return Math.min(ceiling, current + step);
	return Math.max(ceiling, current - step);
}

/**
 * The most residents a growing pace lets leave in a week, as a share of them: about 1% a month,
 * so a city losing its jobs or services shrinks over seasons and its player has months to act.
 */
export const WEEKLY_DEPARTURE_LIMIT = 0.0025;

/**
 * How many of `residents` may leave `world` this week: all of them at a fixed pace, otherwise
 * `WEEKLY_DEPARTURE_LIMIT` of them, rounded up so a small town still loses its leavers one by one.
 */
export function departureLimit(world: World, residents: number): number {
	if (world.data.config.settings.growthPace === "fixed") return residents;
	return Math.ceil(residents * WEEKLY_DEPARTURE_LIMIT);
}

/** The outside demand the city trades with this month, as the systems that hire and build read it. */
export interface Connections {
	regionalJobs: number;
	regionalLabor: number;
	industrialMarket: number;
}

/**
 * The connections in effect for `world`: its configured constants at a fixed pace, otherwise the
 * saved export market and a region that scales with the city's residents.
 */
export function connectionsOf(world: World): Connections {
	let configured: WorldConfig["connections"] = world.data.config.connections;
	if (world.data.config.settings.growthPace === "fixed") {
		return {
			regionalJobs: configured.regionalJobs,
			regionalLabor: configured.regionalLabor,
			industrialMarket: configured.industrialMarket,
		};
	}
	let residents = world.data.stats.population;
	return {
		regionalJobs: Math.max(configured.regionalJobs, REGIONAL_JOBS_PER_RESIDENT * residents),
		regionalLabor: Math.max(configured.regionalLabor, REGIONAL_LABOR_PER_RESIDENT * residents),
		industrialMarket: world.data.exportMarket.jobs,
	};
}
