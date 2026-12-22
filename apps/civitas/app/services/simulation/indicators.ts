/**
 * Figures several rules read about buildings: whether one operates, how well its services run,
 * and the city's housing and job capacity. Commands and systems share these definitions, so a
 * demolition and the monthly census agree on what "housing capacity" means.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ContentSet } from "~/app/services/content/load";

import type { Building } from "./types";
import type { World } from "./world";

import { capabilitiesOf } from "./technology";
import { rationable } from "./water-rationing";

/**
 * The share of a building's function that works: 0 until it operates with a road to the region
 * and while floodwater stands in it, otherwise the lower of its electricity and water service, counting a utility it does not
 * use as fully served.
 */
export function efficiency(building: Building, content: ContentSet): number {
	if (building.status !== "operating" || !building.connected) return 0;
	if (building.flooded !== undefined) return 0;
	let capabilities = capabilitiesOf(building, content);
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
export function households(building: Building, content: ContentSet): number {
	let capabilities = capabilitiesOf(building, content);
	let housing = capabilities.housing ?? 0;
	let dwellings = capabilities.dwellings ?? 0;
	if (housing === 0 || dwellings === 0) return 0;
	return Math.min(dwellings, Math.ceil((building.residents * dwellings) / housing));
}

/** A month's rent a building collects: each household pays for its dwelling's floor area. */
export function monthlyRent(
	building: Building,
	rentPerSquareMeter: number,
	content: ContentSet,
): number {
	let area = capabilitiesOf(building, content).dwellingArea ?? 0;
	return households(building, content) * area * rentPerSquareMeter;
}

/**
 * Residents the city can house: every operating home with a road to the region. Services
 * shape who wants to live there, not how many fit, so an outage never pushes the count over.
 */
export function housingCapacity(world: World): number {
	let total = 0;
	for (let building of world.buildings()) {
		if (building.status !== "operating" || !building.connected) continue;
		total += capabilitiesOf(building, world.content).housing ?? 0;
	}
	return total;
}

/**
 * A building's jobs that can be filled now: its positions times its efficiency, rounded down,
 * with a rationed workplace's water counted as the share rationing leaves open, so a water
 * shortage closes its jobs as gradually as rationing does.
 */
export function effectiveJobs(building: Building, content: ContentSet): number {
	let jobs = capabilitiesOf(building, content).jobs ?? 0;
	if (!rationable(building, content)) return Math.floor(jobs * efficiency(building, content));
	let water = { ...building.service, water: 1 - (building.rationed ?? 0) };
	return Math.floor(jobs * efficiency({ ...building, service: water }, content));
}

/** The city's residents, summed over its cohorts. */
export function population(world: World): number {
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	return cohorts.reduce((sum, count) => sum + count, 0);
}
