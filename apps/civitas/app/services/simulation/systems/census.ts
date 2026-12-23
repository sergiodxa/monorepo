/**
 * The daily census: houses residents by social class and places workers in jobs, sends the workers local jobs
 * cannot absorb to regional jobs outside, fills the jobs residents leave open with workers from
 * the region, so every resident has a home and every filled job a worker.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { Building } from "../types";
import type { World } from "../world";

import { DAY, MONTH } from "../calendar";
import { staffingShare } from "../care-kinds";
import { laborForce, splitByProfile, totalPopulation } from "../demography";
import { connectionsOf } from "../growth";
import { placeResidents } from "../housing";
import { effectiveJobs, housingCapacity, RETAIL_JOBS_PER_RESIDENT } from "../indicators";
import { landWithinLimits } from "../limits";
import { blockGreenPieces, reportBlockGreen } from "../lots";
import { neighbourhoodAt } from "../neighbourhoods";
import { capabilitiesOf } from "../technology";
import { rationWater } from "../water-rationing";

/** Runs daily, after utilities, so jobs reflect today's service levels. */
export const census: System = {
	name: "census",
	interval: DAY,
	owns: [
		"buildings.*.residents",
		"buildings.*.classes",
		"buildings.*.workers",
		"buildings.*.rationed",
		"stats.population",
		"stats.housingCapacity",
		"stats.laborForce",
		"stats.jobs",
		"stats.employed",
		"stats.commuters",
		"stats.inboundCommuters",
		"stats.unemployed",
		"stats.housing",
		"stats.land",
		"stats.blockGreen",
	],
	phases: {
		allocate({ world }) {
			let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
			let residents = totalPopulation(cohorts);
			let housing = placeResidents(world, residents);

			let labor = laborForce(cohorts);
			rationWater(world);
			let positions = openPositions(world, residents);
			let jobs = [...positions.values()].reduce((sum, count) => sum + count, 0);
			let employed = Math.min(labor, jobs);
			let { regionalJobs, regionalLabor } = connectionsOf(world);
			let commuters = Math.min(labor - employed, regionalJobs);
			let inbound = Math.min(regionalLabor, jobs - employed);
			assign(world, employed + inbound, (building) => positions.get(building.id) ?? 0);

			let stats = world.data.stats;
			stats.population = residents;
			stats.housingCapacity = housingCapacity(world);
			stats.laborForce = labor;
			stats.jobs = jobs;
			stats.employed = employed;
			stats.commuters = commuters;
			stats.inboundCommuters = inbound;
			stats.unemployed = labor - employed - commuters;
			stats.housing = housing;
			let land = landWithinLimits(world);
			if (land === null) delete stats.land;
			else stats.land = land;
			if (world.data.time % MONTH === 0) {
				reportBlockGreen(world);
				let green = blockGreenReport(world);
				if (green === null) delete stats.blockGreen;
				else stats.blockGreen = green;
			}
		},
	},
	invariants: [
		{
			name: "workers-accounted",
			watch: () => (world) => {
				let { employed, inboundCommuters, laborForce } = world.data.stats;
				let regionalLabor = connectionsOf(world).regionalLabor;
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
		let type = world.content.buildings[building.type];
		let jobs = effectiveJobs(building, world.content);
		if (type?.category === "health") jobs = Math.ceil(jobs * staffingShare(world, building));
		if ((capabilitiesOf(building, world.content).housing ?? 0) > 0 && jobs > 0) {
			ground.push(building);
			continue;
		}
		if (type?.category === "commercial") spending -= jobs;
		positions.set(building.id, jobs);
	}
	let weights = ground.map((building) => effectiveJobs(building, world.content));
	let capacity = weights.reduce((sum, value) => sum + value, 0);
	let parts = splitByProfile(Math.min(capacity, Math.max(0, spending)), weights);
	for (let [index, building] of ground.entries()) positions.set(building.id, parts[index] ?? 0);
	return positions;
}

/**
 * Spreads `total` people over every building in proportion to `weight`, so the parts sum to the
 * total exactly, a building weighing 0 holds nobody, and none holds more than its weight.
 */
function assign(world: World, total: number, weight: (building: Building) => number) {
	let buildings = world.buildings();
	let weights = buildings.map(weight);
	let capacity = weights.reduce((sum, value) => sum + value, 0);
	let parts = splitByProfile(Math.min(total, capacity), weights);
	for (let [index, building] of buildings.entries()) world.setWorkers(building, parts[index] ?? 0);
}

/**
 * The block green the zones leave, with its largest piece and that piece's neighbourhood: read
 * once a month, since it walks the whole map and changes only as blocks fill.
 */
function blockGreenReport(world: World): NonNullable<World["data"]["stats"]["blockGreen"]> | null {
	let pieces = blockGreenPieces(world);
	let largest = pieces[0];
	if (largest === undefined) return null;
	let tiles = pieces.reduce((sum, piece) => sum + piece.tiles, 0);
	let neighbourhood = neighbourhoodAt(world, largest.at)?.id ?? "";
	return { tiles, largest: largest.tiles, neighbourhood };
}
