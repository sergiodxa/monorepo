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

/** Retail jobs one resident's spending supports. */
export const RETAIL_JOBS_PER_RESIDENT = 0.12;

/**
 * Households living in a building: its residents spread over its dwellings at the type's
 * household size, rounded up, since a partly filled dwelling is still one household's home.
 */
export function households(building: Building): number {
	let capabilities = BUILDING_TYPES[building.type]?.capabilities ?? {};
	let housing = capabilities.housing ?? 0;
	let dwellings = capabilities.dwellings ?? 0;
	if (housing === 0 || dwellings === 0) return 0;
	return Math.min(dwellings, Math.ceil((building.residents * dwellings) / housing));
}

/** A month's rent a building collects: each household pays for its dwelling's floor area. */
export function monthlyRent(building: Building, rentPerSquareMeter: number): number {
	let area = BUILDING_TYPES[building.type]?.capabilities.dwellingArea ?? 0;
	return households(building) * area * rentPerSquareMeter;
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
