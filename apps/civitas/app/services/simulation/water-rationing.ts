/**
 * Water rationing for workplaces: when the mains fall short, the utility closes the heaviest
 * water users per job first, and only gradually, so a dry spell costs jobs over months instead of
 * overnight and a city has time to add sources before its residents leave.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ContentSet } from "~/app/services/content/load";

import type { Building } from "./types";
import type { World } from "./world";

import { capabilitiesOf } from "./technology";

/** The share of a workplace's jobs that may close in a day: a full closure takes six months. */
export const CLOSING_PER_DAY = 1 / 180;

/** The share that may reopen in a day once water returns: a full reopening takes a month. */
export const REOPENING_PER_DAY = 1 / 30;

/**
 * Whether a building's jobs follow rationing rather than its water service: an operating
 * workplace that draws water and receives some, or is already rationed. A workplace off every
 * water line receives none and works at that service at once.
 */
export function rationable(building: Building, content: ContentSet): boolean {
	let capabilities = capabilitiesOf(building, content);
	if ((capabilities.jobs ?? 0) <= 0 || (capabilities.waterDemand ?? 0) <= 0) return false;
	if (building.status !== "operating") return false;
	return building.service.water > 0 || building.rationed !== undefined;
}

/**
 * The share of each rationable workplace's jobs the city's water shortfall calls for closing,
 * by building id: the water those workplaces lack today, taken from the ones drawing the most
 * water per job first, so a shortage closes a few thirsty plants before it touches offices.
 */
export function rationingTargets(world: World): Map<string, number> {
	let pool: Array<{ building: Building; demand: number; intensity: number }> = [];
	let shortfall = 0;
	for (let building of world.buildings()) {
		if (!rationable(building, world.content)) continue;
		let capabilities = capabilitiesOf(building, world.content);
		let demand = capabilities.waterDemand ?? 0;
		shortfall += demand * (1 - building.service.water);
		pool.push({ building, demand, intensity: demand / (capabilities.jobs ?? 1) });
	}
	pool.sort((a, b) => b.intensity - a.intensity || a.building.id.localeCompare(b.building.id));
	let targets = new Map<string, number>();
	for (let { building, demand } of pool) {
		let closed = shortfall <= 0 ? 0 : Math.min(1, shortfall / demand);
		shortfall -= closed * demand;
		targets.set(building.id, closed);
	}
	return targets;
}

/**
 * A day's rationing: each rationable workplace's closed share moves toward its target by at most
 * `CLOSING_PER_DAY` down and `REOPENING_PER_DAY` up, and is cleared once it reaches none.
 */
export function rationWater(world: World): void {
	let targets = rationingTargets(world);
	for (let building of world.buildings()) {
		let target = targets.get(building.id);
		let current = building.rationed ?? 0;
		let next =
			target === undefined
				? 0
				: current + Math.max(-REOPENING_PER_DAY, Math.min(CLOSING_PER_DAY, target - current));
		let value = next <= 1e-9 ? undefined : Math.min(1, next);
		if (building.rationed === value) continue;
		if (value === undefined) delete building.rationed;
		else building.rationed = value;
		world.touchBuilding(building);
	}
}
