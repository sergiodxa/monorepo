/**
 * The river's basin upstream of the map: the region's towns to the south, whose sewage reaches
 * the river before it enters the city, and the province's works that treat it once a basin
 * agreement funds them. It sets how clean the water is where it comes in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { YEAR } from "./calendar";

/** mg/L of oxygen demand in the river where it enters the map, with nothing of the city in it. */
export const BACKGROUND_BOD = 2;

/** kg of oxygen demand a resident's sewage carries a day, untreated. */
export const BOD_PER_RESIDENT = 0.06;

/**
 * Share of an upstream town's residents whose sewage reaches this river at its own doorstep;
 * the rest drains to other rivers and the estuary, and the share fades with distance.
 */
export const BASIN_SHARE = 0.0025;

/** Kilometres over which a town's share of the river falls to 1/e. */
export const BASIN_REACH_KM = 15;

/** Share of what the upstream works treat that they take out of the sewage. */
export const WORKS_REMOVE = 0.9;

/** Share of the upstream towns' sewage treated before any basin agreement. */
export const TREATED_AT_START = 0.5;

/** Share of it treated once a basin agreement's works are all built. */
export const TREATED_BY_AGREEMENT = 0.95;

/** Dollars of treatment works per upstream resident whose sewage reaches the river. */
export const WORKS_PER_RESIDENT = 400;

/** Share of the cost the province asks a city to put in before it builds the works. */
export const CITY_SHARE_MINIMUM = 0.3;

/** Share of the incoming load the river breaks down between the towns and the map's edge. */
const CARRIED_IN = 0.89;

/** The basin's upstream treatment, and the works a basin agreement is building. */
export interface RiverBasin {
	/** Share of the upstream towns' sewage treated today, before works under way. */
	treated: number;
	/** Works under way: when they began and end, and the share treated once they are done. */
	works?: { from: number; until: number; target: number };
}

/**
 * Residents of the region's towns whose sewage reaches this river: each town south of the city,
 * where the river comes from, weighted by `BASIN_SHARE` and how far it lies; none in a game that
 * keeps the incoming river clean.
 */
export function upstreamResidents(world: World): number {
	if (world.data.config.upstreamTowns !== true) return 0;
	let residents = 0;
	for (let city of Object.values(world.data.aggregates)) {
		if (city.position.y <= 0) continue;
		let distance = Math.hypot(city.position.x, city.position.y);
		let population = city.cohorts.reduce((sum, count) => sum + count, 0);
		residents += population * BASIN_SHARE * Math.exp(-distance / BASIN_REACH_KM);
	}
	return residents;
}

/**
 * Share of the upstream sewage treated now: what was treated before, moving evenly towards the
 * agreed share while the works go up.
 */
export function upstreamTreated(world: World): number {
	let basin = world.data.riverBasin;
	let treated = basin?.treated ?? TREATED_AT_START;
	let works = basin?.works;
	if (works === undefined) return treated;
	let done = (world.data.time - works.from) / Math.max(1, works.until - works.from);
	return treated + (works.target - treated) * Math.max(0, Math.min(1, done));
}

/**
 * mg/L of oxygen demand in the river where it enters the map: the clean background plus what
 * the upstream towns send it untreated, diluted in today's flow; `treated` asks what it would be
 * with another share of their sewage treated.
 */
export function enteringBod(world: World, treated = upstreamTreated(world)): number {
	let residents = upstreamResidents(world);
	if (residents === 0) return BACKGROUND_BOD;
	let untreated = 1 - treated * WORKS_REMOVE;
	let load = residents * BOD_PER_RESIDENT * untreated * CARRIED_IN;
	return BACKGROUND_BOD + (1000 * load) / Math.max(1, world.data.river.flow);
}

/** Dollars the works that treat the upstream towns' sewage cost, the city's share included. */
export function basinWorksCost(world: World): number {
	return Math.round(upstreamResidents(world) * WORKS_PER_RESIDENT);
}

/** Starts the works a basin agreement funds, over `years` from now. */
export function startBasinWorks(world: World, years: number): void {
	let treated = upstreamTreated(world);
	let from = world.data.time;
	let works = { from, until: from + years * YEAR, target: TREATED_BY_AGREEMENT };
	world.data.riverBasin = { treated, works };
}

/** Ends a basin agreement's works: built, they keep the share they reached. */
export function finishBasinWorks(world: World): void {
	world.data.riverBasin = { treated: upstreamTreated(world) };
}
