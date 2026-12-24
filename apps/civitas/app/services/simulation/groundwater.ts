/**
 * How much water the deep aquifer gives across the map: a coarse grid, drawn once from the seed,
 * of the share of a well's capacity each place yields and how far it lies from the sea, so
 * wells differ by site, poorer and saltier near the coast, before anything is built.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { Point, Rect } from "./geometry";
import type { Aquifer, GroundwaterMap, NitrateSources } from "./hydrology";
import type { Building } from "./types";
import type { World } from "./world";

import { MONTH, DAY } from "./calendar";
import { seaCanalMetres } from "./canals";
import { headOf, nitrateConcentration, wellAquifer } from "./hydrology";
import { sewerageOf } from "./sewerage";
import { capabilitiesOf } from "./technology";

/** Metres across one cell of the yield grid. */
export const GROUNDWATER_CELL_METRES = 250;

/** The least share of its capacity a well yields anywhere on land, so no site is barren. */
export const MIN_GROUNDWATER_YIELD = 0.25;

/** Metres from the sea beyond which the coast no longer thins the aquifer. */
export const COAST_FULL_YIELD_METRES = 1_500;

/** The share of its capacity a well yields on the poorest ground away from the coast. */
const POOREST_INLAND = 0.4;

/** The share of the inland yield the aquifer keeps right at the shore. */
const SHORE_YIELD_SHARE = 0.5;

/** The farthest distance from the sea the grid records, metres; a map without sea records this. */
const COAST_CAP_METRES = 20_000;

/** Times the noise is averaged with its neighbours, so rich and poor ground come in patches. */
const SMOOTHING_PASSES = 2;

/**
 * Draws a map's yield grid: seeded noise in patches, thinned within `COAST_FULL_YIELD_METRES` of
 * the sea, never below `MIN_GROUNDWATER_YIELD` on land; cells whose centre is sea yield nothing.
 */
export function generateGroundwaterMap(
	width: number,
	height: number,
	tileSize: number,
	isSea: (point: Point) => boolean,
	random: Random,
): GroundwaterMap {
	let cell = Math.max(4, Math.round(GROUNDWATER_CELL_METRES / tileSize));
	let columns = Math.ceil(width / cell);
	let rows = Math.ceil(height / cell);
	let seaDistance = distanceToSea(width, height, isSea);
	let noise = Array.from({ length: columns * rows }, () => random.next());
	for (let pass = 0; pass < SMOOTHING_PASSES; pass++) noise = smooth(noise, columns, rows);
	let low = Math.min(...noise);
	let span = Math.max(...noise) - low;
	let yields: number[] = [];
	let coast: number[] = [];
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			let x = Math.min(width - 1, column * cell + Math.floor(cell / 2));
			let y = Math.min(height - 1, row * cell + Math.floor(cell / 2));
			let tiles = seaDistance[y * width + x] ?? Infinity;
			let metres = Math.min(COAST_CAP_METRES, Math.round(tiles * tileSize));
			coast.push(metres);
			if (tiles === 0) {
				yields.push(0);
				continue;
			}
			let level = span > 0 ? ((noise[row * columns + column] ?? 0) - low) / span : 0.5;
			let inland = Math.min(1, metres / COAST_FULL_YIELD_METRES);
			let share =
				(POOREST_INLAND + (1 - POOREST_INLAND) * level) *
				(SHORE_YIELD_SHARE + (1 - SHORE_YIELD_SHARE) * inland);
			yields.push(round(Math.max(MIN_GROUNDWATER_YIELD, Math.min(1, share))));
		}
	}
	return { cell, columns, rows, yields, coast };
}

/**
 * The share of its capacity a well over `aquifer` yields at `point`, read smoothly between cell
 * centres; 1 everywhere over an aquifer without a yield grid, as saves from before it hold.
 */
export function groundwaterYieldAt(aquifer: Aquifer, point: Point): number {
	return aquifer.yields === undefined ? 1 : sample(aquifer.yields, aquifer.yields.yields, point);
}

/** Metres from `point` to the sea, read smoothly between cell centres; null without a grid. */
export function coastMetresAt(aquifer: Aquifer, point: Point): number | null {
	return aquifer.yields === undefined ? null : sample(aquifer.yields, aquifer.yields.coast, point);
}

/** The yield at the centre of a footprint, which a well field draws across. */
export function siteYield(aquifer: Aquifer, footprint: Rect): number {
	return groundwaterYieldAt(aquifer, centreOf(footprint));
}

/** The deep aquifer's transmissivity around the wells, m² a day, which sets how far a cone spreads. */
export const LOCAL_TRANSMISSIVITY = 500;

/** Metres within which one well's pumping lowers the water at another. */
export const INFLUENCE_METRES = 1_000;

/** The nearest two wells' centres count as standing, metres, so a neighbour's cone stays finite. */
const WELL_RADIUS_METRES = 30;

/**
 * Metres the water at each operating well stands below the aquifer's head because of the wells
 * pumping round it, by building id: each neighbour within `INFLUENCE_METRES` lowers it by its
 * draw over 2πT times the log of the distance. Empty in a game whose groundwater is even.
 */
export function localDrawdowns(world: World): Map<string, number> {
	let drawdowns = new Map<string, number>();
	if (world.data.config.groundwater !== true) return drawdowns;
	let wells = pumpingWells(world);
	for (let well of wells) {
		drawdowns.set(well.id, coneAt(world, wells, well.at, well.id));
	}
	return drawdowns;
}

/** Metres the wells round an operating well lower the water it draws from. */
export function drawdownOf(world: World, building: Building): number {
	if (world.data.config.groundwater !== true) return 0;
	return coneAt(world, pumpingWells(world), centreOf(building), building.id);
}

/** Metres operating wells lower the water at `point`, for a well that would stand there. */
export function drawdownAt(world: World, point: Point): number {
	if (world.data.config.groundwater !== true) return 0;
	return coneAt(world, pumpingWells(world), point, null);
}

/** The pumping wells last listed for each world, and the time they were listed at. */
const PUMPING_WELLS = new WeakMap<World, { time: number; wells: PumpingWell[] }>();

/** An operating well's centre and the m³ a day it draws. */
interface PumpingWell {
	id: string;
	at: Point;
	draw: number;
}

/**
 * Every operating well with the m³ a day it draws, its rating times its ground's yield; listed
 * once per simulated moment, since every well's power and share read it.
 */
function pumpingWells(world: World): PumpingWell[] {
	let cached = PUMPING_WELLS.get(world);
	if (cached !== undefined && cached.time === world.data.time) return cached.wells;
	let wells = listPumpingWells(world);
	PUMPING_WELLS.set(world, { time: world.data.time, wells });
	return wells;
}

/** The operating wells as `pumpingWells` lists them, read afresh. */
function listPumpingWells(world: World): PumpingWell[] {
	let aquifer = world.data.aquifers.at(-1);
	let wells: PumpingWell[] = [];
	for (let building of world.buildings()) {
		if (building.status !== "operating") continue;
		if (world.content.buildings[building.type]?.waterSource !== "well") continue;
		let rating = capabilitiesOf(building, world.content).waterProduction ?? 0;
		let share = aquifer === undefined ? 1 : siteYield(aquifer, building);
		wells.push({ id: building.id, at: centreOf(building), draw: rating * share });
	}
	return wells;
}

/** The summed cones of `wells`, but `skip`, at `point`. */
function coneAt(
	world: World,
	wells: ReadonlyArray<PumpingWell>,
	point: Point,
	skip: string | null,
): number {
	let tileSize = world.data.config.tileSizeMeters;
	let drawdown = 0;
	for (let well of wells) {
		if (well.id === skip) continue;
		let metres = Math.hypot(well.at.x - point.x, well.at.y - point.y) * tileSize;
		if (metres >= INFLUENCE_METRES) continue;
		let spread = Math.log(INFLUENCE_METRES / Math.max(WELL_RADIUS_METRES, metres));
		drawdown += (well.draw / (2 * Math.PI * LOCAL_TRANSMISSIVITY)) * spread;
	}
	return drawdown;
}

/** The tile at a building's centre. */
function centreOf(building: Pick<Building, "x" | "y" | "width" | "height">): Point {
	return { x: building.x + building.width / 2, y: building.y + building.height / 2 };
}

/** kg of nitrate (NO₃) a kilogram of nitrogen becomes once it oxidises in the ground. */
export const NITRATE_PER_NITROGEN = 4.43;

/** Share of the rain on an unlined dump that soaks through its waste into the ground. */
const DUMP_LEACHATE_SHARE = 0.3;

/** kg of nitrogen a cubic metre of dump leachate carries down. */
const DUMP_LEACHATE_NITROGEN = 0.1;

/**
 * kg of nitrate a day reaching the water table today: from the sewage cesspits soak away, and
 * from the rain leaching through unlined dumps.
 */
export function nitrateLoads(world: World): NitrateSources {
	let cesspits = (sewerageOf(world).onSite.nitrogen ?? 0) * NITRATE_PER_NITROGEN;
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let rain = world.data.weather.rainfall / 1000 / (MONTH / DAY);
	let dumps = 0;
	for (let building of world.buildings()) {
		if (building.status === "construction") continue;
		if (world.content.buildings[building.type]?.leaches !== true) continue;
		let leachate = building.width * building.height * tileArea * rain * DUMP_LEACHATE_SHARE;
		dumps += leachate * DUMP_LEACHATE_NITROGEN * NITRATE_PER_NITROGEN;
	}
	return { cesspits, dumps };
}

/**
 * What treating its water costs against clean water, by mg/L of nitrate, along a line through
 * these points: nothing extra to 25, 1.4× at the 50 mg/L drinking limit, 2× from 100.
 */
export const NITRATE_TREATMENT: ReadonlyArray<readonly [nitrate: number, factor: number]> = [
	[25, 1],
	[50, 1.4],
	[100, 2],
];

/** Metres from the sea within which an overdrawn well draws salt water in. */
export const SALT_REACH_METRES = 2_000;

/** Metres above sea level the water at a coastal well may fall to before salt creeps in. */
const SALT_FROM_HEAD = 2;

/** Metres below `SALT_FROM_HEAD` at which a well at the shore draws its most salt. */
const SALT_FULL_FALL = 7;

/** The treatment factor of water as salty as a well at the shore can draw. */
export const SALT_TREATMENT = 3;

/** How a well's water reads, and what treating it adds to its running cost. */
export interface WellQuality {
	/** The factor its running cost is multiplied by, from 1. */
	treatment: number;
	/** mg/L of nitrate in the water it draws. */
	nitrate: number;
	/** How far salt has crept in, from 0 to 1 at its worst. */
	salt: number;
	/** Where most of the nitrate comes from, while it costs anything to remove. */
	source: keyof NitrateSources | null;
}

/**
 * How the water a well draws reads in a game whose groundwater is fouled and salted: nitrate
 * across the whole aquifer, and salt where the water at a coastal well falls near sea level.
 * Null for anything else, and for every well in a game whose groundwater is even.
 */
export function wellQuality(world: World, building: Building): WellQuality | null {
	if (world.data.config.groundwater !== true) return null;
	if (world.content.buildings[building.type]?.waterSource !== "well") return null;
	let aquifer = wellAquifer(world.data.aquifers);
	if (aquifer === undefined) return null;
	let nitrate = nitrateConcentration(aquifer);
	let fouled = interpolate(NITRATE_TREATMENT, nitrate);
	let centre = centreOf(building);
	let coast = Math.min(
		coastMetresAt(aquifer, centre) ?? Infinity,
		seaCanalMetres(world, centre) ?? Infinity,
	);
	let head = headOf(aquifer, world.data.config.tileSizeMeters ** 2) - drawdownOf(world, building);
	let near = Math.max(0, 1 - coast / SALT_REACH_METRES);
	let salt = near * Math.min(1, Math.max(0, (SALT_FROM_HEAD - head) / SALT_FULL_FALL));
	let sources = aquifer.nitrateSources;
	let source: WellQuality["source"] = null;
	if (fouled > 1 && sources !== undefined && sources.cesspits + sources.dumps > 0) {
		source = sources.dumps > sources.cesspits ? "dumps" : "cesspits";
	}
	return { treatment: fouled * (1 + (SALT_TREATMENT - 1) * salt), nitrate, salt, source };
}

/** A running-cost factor read along `points`, flat before the first and after the last. */
function interpolate(points: ReadonlyArray<readonly [number, number]>, at: number): number {
	let [first] = points;
	if (first === undefined || at <= first[0]) return first?.[1] ?? 1;
	for (let index = 1; index < points.length; index++) {
		let [fromAt, from] = points[index - 1] ?? [0, 1];
		let [toAt, to] = points[index] ?? [0, 1];
		if (at <= toAt) return from + ((to - from) * (at - fromAt)) / (toAt - fromAt);
	}
	return points.at(-1)?.[1] ?? 1;
}

/** Bilinear read of one of the grid's values at a tile, clamped to the outer cell centres. */
function sample(map: GroundwaterMap, values: ReadonlyArray<number>, point: Point): number {
	let gx = Math.max(0, Math.min(map.columns - 1, point.x / map.cell - 0.5));
	let gy = Math.max(0, Math.min(map.rows - 1, point.y / map.cell - 0.5));
	let x0 = Math.floor(gx);
	let y0 = Math.floor(gy);
	let x1 = Math.min(map.columns - 1, x0 + 1);
	let y1 = Math.min(map.rows - 1, y0 + 1);
	let at = (x: number, y: number) => values[y * map.columns + x] ?? 0;
	let tx = gx - x0;
	let ty = gy - y0;
	let top = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * tx;
	let bottom = at(x0, y1) + (at(x1, y1) - at(x0, y1)) * tx;
	return top + (bottom - top) * ty;
}

/**
 * Tiles from each tile to the nearest sea tile by a two-pass chamfer sweep, close to the straight
 * distance; Infinity everywhere on a map with no sea.
 */
function distanceToSea(width: number, height: number, isSea: (point: Point) => boolean) {
	let distance = new Float64Array(width * height).fill(Infinity);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) if (isSea({ x, y })) distance[y * width + x] = 0;
	}
	let relax = (x: number, y: number, dx: number, dy: number, step: number) => {
		let nx = x + dx;
		let ny = y + dy;
		if (nx < 0 || ny < 0 || nx >= width || ny >= height) return;
		let index = y * width + x;
		let through = (distance[ny * width + nx] ?? Infinity) + step;
		if (through < (distance[index] ?? Infinity)) distance[index] = through;
	};
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			relax(x, y, -1, 0, 1);
			relax(x, y, 0, -1, 1);
			relax(x, y, -1, -1, Math.SQRT2);
			relax(x, y, 1, -1, Math.SQRT2);
		}
	}
	for (let y = height - 1; y >= 0; y--) {
		for (let x = width - 1; x >= 0; x--) {
			relax(x, y, 1, 0, 1);
			relax(x, y, 0, 1, 1);
			relax(x, y, 1, 1, Math.SQRT2);
			relax(x, y, -1, 1, Math.SQRT2);
		}
	}
	return distance;
}

/** Each cell averaged with its neighbours within one cell. */
function smooth(values: ReadonlyArray<number>, columns: number, rows: number): number[] {
	let result: number[] = [];
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			let sum = 0;
			let count = 0;
			for (let dy = -1; dy <= 1; dy++) {
				for (let dx = -1; dx <= 1; dx++) {
					let x = column + dx;
					let y = row + dy;
					if (x < 0 || y < 0 || x >= columns || y >= rows) continue;
					sum += values[y * columns + x] ?? 0;
					count++;
				}
			}
			result.push(sum / count);
		}
	}
	return result;
}

/** A share to three decimals, so the saved grid stays short. */
function round(share: number): number {
	return Math.round(share * 1000) / 1000;
}
