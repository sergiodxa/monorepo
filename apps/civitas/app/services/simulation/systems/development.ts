/**
 * Private development. Each day the system turns the city's conditions into demand for homes,
 * shops and industry, and developers raise buildings on zoned land where a road reaches the
 * region and the networks have room for the new load, paying for them from their own funds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import { isFailure } from "@sdxc/result";

import type { BuildingType, Zone } from "../catalog";
import type { Rect } from "../geometry";
import type { System } from "../system";
import type { Stats } from "../types";
import type { World } from "../world";

import { DAY } from "../calendar";
import { BUILDING_TYPES, typesForZone, ZONE } from "../catalog";
import { checkSite, startConstruction } from "../commands";
import { RETAIL_JOBS_PER_RESIDENT } from "../indicators";
import { toCentavos } from "../money";

/**
 * Workers an industrial investor counts on finding even before anyone lives in the city: the
 * founding labour pool that lets the first workshop open and draw the first residents.
 */
const FOUNDING_LABOR = 10;

/** Most buildings one zone kind can start in a day. */
const DAILY_STARTS = 2;

/**
 * Which market each zone builds for, in the order developers act. Mixed use answers the demand
 * for homes, which it shares with residential zones; its shops open as spending reaches them.
 */
const PLANS: ReadonlyArray<{ zone: Zone; market: "housing" | "retail" | "industry" }> = [
	{ zone: ZONE.residential, market: "housing" },
	{ zone: ZONE.commercial, market: "retail" },
	{ zone: ZONE.industrial, market: "industry" },
	{ zone: ZONE.mixed, market: "housing" },
];

/** Load the region's networks have left for new buildings, in kW and m³ a day. */
interface Headroom {
	electricity: number;
	water: number;
}

/** Runs daily, after the census, so demand reads today's homes and jobs. */
export const development: System = {
	name: "development",
	interval: DAY,
	run(world) {
		let demand = measureDemand(world);
		world.data.stats.demand = { ...demand };
		let regional = world.regionalComponent();
		if (regional === null) return;
		let headroom = measureHeadroom(world, regional);
		let random = world.random("development");

		let remaining = {
			housing: demand.residential,
			retail: demand.commercial,
			industry: demand.industrial,
		};
		for (let plan of PLANS) {
			for (let start = 0; start < DAILY_STARTS && remaining[plan.market] > 0; start++) {
				let built = develop(world, plan.zone, remaining[plan.market], headroom, regional, random);
				if (built === null) break;
				remaining[plan.market] -= capacityOf(built);
			}
		}
	},
};

/**
 * What the market would absorb, net of what is already built or under construction: homes for
 * people who have jobs to come to, shops for the spending residents bring, and industry for
 * the external market's orders while workers are available to staff it.
 */
export function measureDemand(world: World): Stats["demand"] {
	let stats = world.data.stats;
	let pending = { housing: 0, retail: 0, industry: 0, jobs: 0 };
	let built = { retail: 0, industry: 0 };
	for (let building of world.buildings()) {
		let type = BUILDING_TYPES[building.type];
		if (type === undefined) continue;
		let jobs = type.capabilities.jobs ?? 0;
		let retail = type.category === "commercial" || type.category === "mixed" ? jobs : 0;
		let industry = type.category === "industrial" ? jobs : 0;
		if (building.status === "construction") {
			pending.housing += type.capabilities.housing ?? 0;
			pending.retail += retail;
			pending.industry += industry;
			pending.jobs += jobs;
		} else {
			built.retail += retail;
			built.industry += industry;
		}
	}
	let config = world.data.config.connections;
	let vacantHomes = stats.housingCapacity - stats.population;
	let openJobs = stats.jobs - stats.employed + (config.regionalJobs - stats.commuters);
	let laborPool = stats.unemployed + stats.commuters + FOUNDING_LABOR - pending.jobs;
	return {
		residential: Math.floor(openJobs * 1.5 - vacantHomes - pending.housing),
		commercial: Math.floor(
			stats.population * RETAIL_JOBS_PER_RESIDENT - built.retail - pending.retail,
		),
		industrial: Math.min(config.industrialMarket - built.industry - pending.industry, laborPool),
	};
}

/**
 * Supply left in the regional network after every operating building and every one under
 * construction draws its full demand, so developers never commit more load than exists.
 */
function measureHeadroom(world: World, regional: number): Headroom {
	let connections = world.data.config.connections;
	let headroom = { electricity: connections.electricityImport, water: connections.waterImport };
	for (let building of world.buildings()) {
		if (building.network !== regional) continue;
		let capabilities = BUILDING_TYPES[building.type]?.capabilities ?? {};
		if (building.status === "operating") {
			headroom.electricity += capabilities.electricityProduction ?? 0;
			headroom.water += capabilities.waterProduction ?? 0;
		}
		headroom.electricity -= capabilities.electricityDemand ?? 0;
		headroom.water -= capabilities.waterDemand ?? 0;
	}
	return headroom;
}

/**
 * Raises one building for `demand` on `zone`, or returns null when no type fits the demand, no
 * site qualifies or the developers cannot pay. The site is drawn at random among the valid
 * ones, which are listed in row order, so the same seed picks the same site.
 */
function develop(
	world: World,
	zone: Zone,
	demand: number,
	headroom: Headroom,
	regional: number,
	random: Random,
): BuildingType | null {
	let types = typesForZone(zone).filter((type) => fits(type, headroom));
	let smallest = types.reduce((min, type) => Math.min(min, capacityOf(type)), Infinity);
	let eligible = types.filter((type) => capacityOf(type) <= Math.max(demand, smallest));
	if (eligible.length === 0 || demand < smallest / 2) return null;
	let type = random.pick(eligible);
	let { businesses, external } = world.data.city;
	let cost = toCentavos(type.constructionCost);
	if (world.balance(businesses) < cost) return null;

	let sites = findSites(world, zone, type, regional);
	if (sites.length === 0) return null;
	let site = random.pick(sites);
	world.transfer(businesses, external, cost, "construction");
	startConstruction(world, type, site, businesses);
	headroom.electricity -= type.capabilities.electricityDemand ?? 0;
	headroom.water -= type.capabilities.waterDemand ?? 0;
	return type;
}

/** Every footprint for `type` wholly inside `zone`, buildable, and beside the regional road. */
function findSites(world: World, zone: Zone, type: BuildingType, regional: number): Rect[] {
	let sites: Rect[] = [];
	let { zoning } = world.layers;
	let network = world.network();
	for (let y = 0; y + type.height <= zoning.height; y++) {
		for (let x = 0; x + type.width <= zoning.width; x++) {
			if (zoning.get({ x, y }) !== zone) continue;
			let rect = { x, y, width: type.width, height: type.height };
			if (!wholly(world, rect, zone)) continue;
			if (network.accessOf(rect) !== regional) continue;
			if (isFailure(checkSite(world, null, rect, type.site))) continue;
			sites.push(rect);
		}
	}
	return sites;
}

/** Whether every tile of `rect` is zoned `zone`. */
function wholly(world: World, rect: Rect, zone: Zone): boolean {
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		for (let x = rect.x; x < rect.x + rect.width; x++) {
			if (world.layers.zoning.get({ x, y }) !== zone) return false;
		}
	}
	return true;
}

/** Whether the networks have room for the type's full load. */
function fits(type: BuildingType, headroom: Headroom): boolean {
	return (
		(type.capabilities.electricityDemand ?? 0) <= headroom.electricity &&
		(type.capabilities.waterDemand ?? 0) <= headroom.water
	);
}

/** What a type adds to the market it answers: homes for housing, otherwise jobs. */
function capacityOf(type: BuildingType): number {
	return type.capabilities.housing ?? type.capabilities.jobs ?? 0;
}
