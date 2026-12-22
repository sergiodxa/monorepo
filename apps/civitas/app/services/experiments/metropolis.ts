/**
 * Builds the large cities every session profiles against: a street grid laid through commands,
 * a month of growth, then every zoned footprint occupied directly and the census scaled to match.
 * Building a million residents through development takes years of play; this takes minutes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Simulation } from "~/app/services/simulation/engine";
import type { StepRejection } from "~/app/services/simulation/opening";

import { DAY } from "~/app/services/simulation/calendar";
import { ZONE } from "~/app/services/simulation/catalog";
import { layoutGridCity } from "~/app/services/simulation/opening";

/** Which building each zone is filled with: today's mid-rise catalog, or the tallest tiers. */
export type MetropolisFill = "apartments" | "towers";

/** The type each zone receives, by fill. */
const FILL_TYPES: Readonly<Record<MetropolisFill, Readonly<Record<string, string>>>> = {
	apartments: {
		residential: "apartments",
		commercial: "offices",
		mixed: "mixedUse",
		industrial: "factory",
	},
	towers: {
		residential: "residentialTower",
		commercial: "officeSkyscraper",
		mixed: "mixedSkyscraper",
		industrial: "verticalFactory",
	},
};

/** What a metropolis looks like: the grid's blocks and what fills them. */
export interface MetropolisOptions {
	columns: number;
	rows: number;
	fill: MetropolisFill;
}

/** Money the treasury receives before the grid is laid, so every street is paid for. */
const ROAD_FUNDS = 1e14;

/** Simulated days the grid grows before it is filled, so the census has cohorts to scale. */
const GROWTH_DAYS = 30;

/**
 * Lays the grid, grows it for a month and fills it, returning the steps the engine refused. The
 * same seed and options always build the same city, so before and after timings compare.
 */
export function buildMetropolis(sim: Simulation, options: MetropolisOptions): StepRejection[] {
	let world = sim.world;
	let treasury = world.data.governments[sim.player]?.account;
	if (treasury !== undefined) {
		world.transfer(world.data.city.external, treasury, ROAD_FUNDS, "metropolis-roads");
	}
	let rejections = layoutGridCity(sim, options);
	sim.advanceTo(sim.time + GROWTH_DAYS * DAY);
	fillZones(sim, FILL_TYPES[options.fill]);
	return rejections;
}

/**
 * Occupies every free footprint wholly inside one zone with that zone's type, fully staffed,
 * housed and served, then scales the census by the residents added.
 */
function fillZones(sim: Simulation, types: Readonly<Record<string, string>>) {
	let world = sim.world;
	let { width, height } = world.data.config;
	let zoning = world.layers.zoning;
	let names = new Map<number, string>(Object.entries(ZONE).map(([name, code]) => [code, name]));
	let added = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let zone = names.get(zoning.get({ x, y }));
			let type = zone === undefined ? undefined : world.content.buildings[types[zone] ?? ""];
			if (zone === undefined || type === undefined) continue;
			let rect = { x, y, width: type.width, height: type.height };
			if (!within(sim, rect, zone, names) || !world.isFree(rect)) continue;
			let residents = type.capabilities.housing ?? 0;
			world.addBuilding({
				id: world.nextId("b"),
				type: type.id,
				...rect,
				owner: world.data.city.businesses,
				status: "operating",
				network: null,
				connected: false,
				service: { electricity: 1, water: 1 },
				residents,
				workers: type.capabilities.jobs ?? 0,
			});
			added += residents;
		}
	}
	scaleCensus(sim, added);
}

/** Whether every tile of `rect` lies on the map and in `zone`. */
function within(
	sim: Simulation,
	rect: { x: number; y: number; width: number; height: number },
	zone: string,
	names: Map<number, string>,
): boolean {
	let { width, height } = sim.world.data.config;
	if (rect.x + rect.width > width || rect.y + rect.height > height) return false;
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		for (let x = rect.x; x < rect.x + rect.width; x++) {
			if (names.get(sim.world.layers.zoning.get({ x, y })) !== zone) return false;
		}
	}
	return true;
}

/** Grows the city's census by `added` residents, keeping its ages and qualifications in shape. */
function scaleCensus(sim: Simulation, added: number) {
	let { data } = sim.world;
	let population = Object.values(data.population)[0];
	if (population === undefined) return;
	let total = population.cohorts.reduce((sum, count) => sum + count, 0);
	let factor = (total + added) / Math.max(1, total);
	population.cohorts = population.cohorts.map((count) => Math.round(count * factor));
	for (let [key, counts] of Object.entries(population.qualified)) {
		population.qualified[key] = counts.map((count) => Math.round(count * factor));
	}
	data.stats.population = total + added;
}
