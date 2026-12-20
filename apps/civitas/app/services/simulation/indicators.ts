/**
 * Figures several rules read about buildings: whether one operates, how well its services run,
 * and the city's housing and job capacity. Commands and systems share these definitions, so a
 * demolition and the monthly census agree on what "housing capacity" means.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "./types";
import type { World } from "./world";

import { BUILDING_TYPES } from "./catalog";

/**
 * The share of a building's function that works: 0 until it operates with a road to the region,
 * otherwise the lower of its electricity and water service, counting a utility it does not
 * use as fully served.
 */
export function efficiency(building: Building): number {
	if (building.status !== "operating" || !building.connected) return 0;
	let capabilities = BUILDING_TYPES[building.type]?.capabilities ?? {};
	let electricity = (capabilities.electricityDemand ?? 0) > 0 ? building.service.electricity : 1;
	let water = (capabilities.waterDemand ?? 0) > 0 ? building.service.water : 1;
	return Math.min(electricity, water);
}

/**
 * Residents the city can house: every operating home with a road to the region. Services
 * shape who wants to live there, not how many fit, so an outage never pushes the count over.
 */
export function housingCapacity(world: World): number {
	let total = 0;
	for (let building of world.buildings()) {
		if (building.status !== "operating" || !building.connected) continue;
		total += BUILDING_TYPES[building.type]?.capabilities.housing ?? 0;
	}
	return total;
}

/** A building's jobs that can be filled now: its positions times its efficiency, rounded down. */
export function effectiveJobs(building: Building): number {
	let jobs = BUILDING_TYPES[building.type]?.capabilities.jobs ?? 0;
	return Math.floor(jobs * efficiency(building));
}

/** The city's residents, summed over its cohorts. */
export function population(world: World): number {
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	return cohorts.reduce((sum, count) => sum + count, 0);
}
