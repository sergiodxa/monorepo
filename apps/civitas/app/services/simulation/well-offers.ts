/**
 * The wells a town is offered, for one without a river above all: each well type on the site
 * nearest the homes and on the richest groundwater in reach, priced in full (construction, the
 * lines joining it, upkeep, wages and the power to lift its water) so the two can be weighed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingType } from "./catalog";
import type { Point } from "./geometry";
import type { GroundwaterMap } from "./hydrology";
import type { Government } from "./types";
import type { World } from "./world";

import { DAY, MONTH } from "./calendar";
import { foundationCost, planConnection, worksSiteNear } from "./commands";
import { elevationAt } from "./elevation";
import { drawdownAt, siteYield } from "./groundwater";
import { headOf, liftEnergy, wellAquifer, yieldShareAtHead } from "./hydrology";
import { insideLimits } from "./limits";
import { toCentavos } from "./money";
import { constructionFigures } from "./technology";
import { runningCost, wageRates } from "./wages";

/** The tile at the centre of a yield-grid cell. */
function cellCentre(map: GroundwaterMap, index: number): Point {
	let column = index % map.columns;
	let row = Math.floor(index / map.columns);
	return {
		x: column * map.cell + Math.floor(map.cell / 2),
		y: row * map.cell + Math.floor(map.cell / 2),
	};
}

/** How many of the richest cells are searched for a site, bounding the search on a large map. */
const RICHEST_CELLS_TRIED = 12;

/** One well placed on one site, with what it yields there and what it costs. */
export interface WellOption {
	building: string;
	/** Its top-left tile; placing `building` there with `connect: true` takes the offer. */
	site: Point;
	/** `near` the homes, or on the `richest` groundwater the town can reach. */
	choice: "near" | "richest";
	/** The share of its capacity the ground there gives today, and the m³ a day that makes. */
	yield: number;
	capacity: number;
	/** Whole centavos: building it, the lines joining it, and the two together. */
	construction: number;
	main: number;
	cost: number;
	/** Whole centavos a month in upkeep, wages and power, and `cost` plus ten years of them. */
	monthly: number;
	tenYears: number;
}

/**
 * Every well type on the two sites, cheapest over ten years per m³ first; a site no line of the
 * town's reaches offers nothing, and the richest site is left out when it is the near one.
 */
export function wellOptions(world: World, government: Government): WellOption[] {
	let aquifer = wellAquifer(world.data.aquifers);
	if (aquifer === undefined) return [];
	let types = Object.values(world.content.buildings).filter(
		(type) => type.waterSource === "well" && type.developer === "government",
	);
	let largest = [...types].sort((a, b) => b.width * b.height - a.width * a.height)[0];
	if (largest === undefined) return [];
	let near = worksSiteNear(world, government, largest, homesCentre(world));
	let richest = richestSite(world, government, largest);
	let sites: Array<{ choice: WellOption["choice"]; site: Point }> = [];
	if (near !== null) sites.push({ choice: "near", site: near });
	if (richest !== null && (near === null || richest.x !== near.x || richest.y !== near.y)) {
		sites.push({ choice: "richest", site: richest });
	}
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let head = headOf(aquifer, tileArea);
	let rates = wageRates(world);
	let price = world.data.config.prices.electricityImport;
	let options: WellOption[] = [];
	for (let { choice, site } of sites) {
		for (let type of types) {
			let footprint = { ...site, width: type.width, height: type.height };
			let figures = constructionFigures(type, world.data.config.settings, world.data.time);
			if (figures === null) continue;
			let joining = planConnection(world, type, footprint);
			if (joining === null) continue;
			let production = figures.figures.capabilities.waterProduction ?? 0;
			let centre = { x: site.x + type.width / 2, y: site.y + type.height / 2 };
			let local = head - drawdownAt(world, centre);
			let share = yieldShareAtHead(aquifer, local) * siteYield(aquifer, footprint);
			let capacity = production * share;
			let lift = elevationAt(world, site) - local;
			let kWh =
				(figures.figures.capabilities.electricityDemand ?? 0) * 24 + liftEnergy(lift) * capacity;
			let running = runningCost(world, type.id, rates);
			let monthly = toCentavos(
				(running?.upkeep ?? 0) + (running?.wages ?? 0) + kWh * price * (MONTH / DAY),
			);
			let construction = toCentavos(
				figures.figures.constructionCost + foundationCost(world, footprint, type.site),
			);
			let main = joining?.offer.cost ?? 0;
			let cost = construction + main;
			options.push({
				building: type.id,
				site,
				choice,
				yield: share,
				capacity,
				construction,
				main,
				cost,
				monthly,
				tenYears: cost + monthly * 120,
			});
		}
	}
	return options.sort((a, b) => perCubicMetre(a) - perCubicMetre(b) || compare(a, b));
}

/** Centavos per m³ an option's ten years work out to; infinite for one that yields nothing. */
function perCubicMetre(option: WellOption): number {
	return option.capacity > 0 ? option.tenYears / (option.capacity * 3650) : Infinity;
}

/** A stable order for options that cost the same per m³. */
function compare(a: WellOption, b: WellOption): number {
	return a.building.localeCompare(b.building) || a.choice.localeCompare(b.choice);
}

/**
 * The centre of the town's homes; before anyone lives in it, the end of the highway, where its
 * lines reach and the town starts.
 */
function homesCentre(world: World): Point {
	let homes = world.buildings().filter((building) => building.residents > 0);
	if (homes.length === 0) {
		let y = Math.floor(world.data.config.height / 2);
		let x = world.data.config.width - 1;
		while (x > 0 && world.layers.transport.get({ x, y }) === 0) x--;
		return { x, y };
	}
	return {
		x: Math.round(homes.reduce((sum, home) => sum + home.x, 0) / homes.length),
		y: Math.round(homes.reduce((sum, home) => sum + home.y, 0) / homes.length),
	};
}

/**
 * The site on the richest groundwater a well of `type` may stand on: the richest
 * `RICHEST_CELLS_TRIED` cells, each tried around its centre; null when none has a site.
 */
function richestSite(world: World, government: Government, type: BuildingType): Point | null {
	let map = wellAquifer(world.data.aquifers)?.yields;
	if (map === undefined) return null;
	let cells = map.yields
		.map((share, index) => ({ share, index }))
		.filter((cell) => cell.share > 0 && insideLimits(world, cellCentre(map, cell.index)))
		.sort((a, b) => b.share - a.share || a.index - b.index)
		.slice(0, RICHEST_CELLS_TRIED);
	for (let { index } of cells) {
		let column = index % map.columns;
		let row = Math.floor(index / map.columns);
		let centre = {
			x: column * map.cell + Math.floor((map.cell - type.width) / 2),
			y: row * map.cell + Math.floor((map.cell - type.height) / 2),
		};
		let found = worksSiteNear(world, government, type, centre);
		if (found !== null) return found;
	}
	return null;
}
