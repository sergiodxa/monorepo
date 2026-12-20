/**
 * The daily census: places residents in homes and workers in jobs, sends the workers local jobs
 * cannot absorb to regional jobs outside, fills the jobs residents leave open with workers from
 * the region, and counts students and patients against the schools and clinics that serve them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { Building } from "../types";
import type { World } from "../world";

import { DAY } from "../calendar";
import { BUILDING_TYPES } from "../catalog";
import {
	healthcareNeed,
	laborForce,
	splitByProfile,
	students,
	totalPopulation,
} from "../demography";
import {
	effectiveJobs,
	efficiency,
	housingCapacity,
	RETAIL_JOBS_PER_RESIDENT,
} from "../indicators";
import { capabilitiesOf } from "../technology";

/** Runs daily, after utilities, so jobs reflect today's service levels. */
export const census: System = {
	name: "census",
	interval: DAY,
	owns: [
		"buildings.*.residents",
		"buildings.*.workers",
		"stats.population",
		"stats.housingCapacity",
		"stats.laborForce",
		"stats.jobs",
		"stats.employed",
		"stats.commuters",
		"stats.inboundCommuters",
		"stats.unemployed",
		"stats.education",
		"stats.healthcare",
	],
	phases: {
		allocate({ world }) {
			let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
			let residents = totalPopulation(cohorts);
			assign(world, residents, "residents", homeCapacity);

			let labor = laborForce(cohorts);
			let positions = openPositions(world, residents);
			let jobs = [...positions.values()].reduce((sum, count) => sum + count, 0);
			let employed = Math.min(labor, jobs);
			let { regionalJobs, regionalLabor } = world.data.config.connections;
			let commuters = Math.min(labor - employed, regionalJobs);
			let inbound = Math.min(regionalLabor, jobs - employed);
			assign(world, employed + inbound, "workers", (building) => positions.get(building.id) ?? 0);

			let stats = world.data.stats;
			stats.population = residents;
			stats.housingCapacity = housingCapacity(world);
			stats.laborForce = labor;
			stats.jobs = jobs;
			stats.employed = employed;
			stats.commuters = commuters;
			stats.inboundCommuters = inbound;
			stats.unemployed = labor - employed - commuters;
			stats.education = {
				capacity: serviceCapacity(world, "education"),
				students: Math.floor(students(cohorts)),
			};
			stats.healthcare = {
				capacity: serviceCapacity(world, "healthcare"),
				demand: Math.round(healthcareNeed(cohorts)),
			};
		},
	},
	invariants: [
		{
			name: "workers-accounted",
			watch: () => (world) => {
				let { employed, inboundCommuters, laborForce } = world.data.stats;
				let regionalLabor = world.data.config.connections.regionalLabor;
				let workers = world.buildings().reduce((sum, building) => sum + building.workers, 0);
				let found: string[] = [];
				if (employed > laborForce) found.push(`${employed} employed of ${laborForce} in work`);
				if (inboundCommuters > regionalLabor) {
					found.push(`${inboundCommuters} commute in from a pool of ${regionalLabor}`);
				}
				if (workers > employed + inboundCommuters) {
					found.push(`${workers} at work, ${employed + inboundCommuters} counted`);
				}
				return found;
			},
		},
	],
};

/**
 * The positions each building can fill today. Shops in a building that also holds homes open
 * only as residents' spending reaches them, after the city's dedicated shops and offices take
 * their share, so a new mixed-use block can be fully lived in while its shop floor stands empty.
 */
function openPositions(world: World, residents: number): Map<string, number> {
	let positions = new Map<string, number>();
	let ground: Building[] = [];
	let spending = Math.floor(residents * RETAIL_JOBS_PER_RESIDENT);
	for (let building of world.buildings()) {
		let type = BUILDING_TYPES[building.type];
		let jobs = effectiveJobs(building);
		if ((capabilitiesOf(building).housing ?? 0) > 0 && jobs > 0) {
			ground.push(building);
			continue;
		}
		if (type?.category === "commercial") spending -= jobs;
		positions.set(building.id, jobs);
	}
	let weights = ground.map(effectiveJobs);
	let capacity = weights.reduce((sum, value) => sum + value, 0);
	let parts = splitByProfile(Math.min(capacity, Math.max(0, spending)), weights);
	for (let [index, building] of ground.entries()) positions.set(building.id, parts[index] ?? 0);
	return positions;
}

/** Residents a building houses: its homes, once it operates with a road to the region. */
function homeCapacity(building: Building): number {
	if (building.status !== "operating" || !building.connected) return 0;
	return capabilitiesOf(building).housing ?? 0;
}

/**
 * Spreads `total` people over every building in proportion to `weight`, so the parts sum to the
 * total exactly, a building weighing 0 holds nobody, and none holds more than its weight.
 */
function assign(
	world: World,
	total: number,
	field: "residents" | "workers",
	weight: (building: Building) => number,
) {
	let buildings = world.buildings();
	let weights = buildings.map(weight);
	let capacity = weights.reduce((sum, value) => sum + value, 0);
	let parts = splitByProfile(Math.min(total, capacity), weights);
	for (let [index, building] of buildings.entries()) {
		let count = parts[index] ?? 0;
		if (building[field] === count) continue;
		building[field] = count;
		world.touchBuilding(building);
	}
}

/** People a public service can serve: each building's capacity times its efficiency. */
function serviceCapacity(world: World, capability: "education" | "healthcare"): number {
	let total = 0;
	for (let building of world.buildings()) {
		total += (capabilitiesOf(building)[capability] ?? 0) * efficiency(building);
	}
	return Math.floor(total);
}
