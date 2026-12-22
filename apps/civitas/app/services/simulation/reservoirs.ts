/**
 * River reservoirs: an embanked basin on riverside land the player marks out, which fills from
 * the river in wet months and lets the river pumps take more in dry ones. Surveying an area says
 * what it would hold, cost and drown before anything is built, so no home floods unannounced.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Point, Rect } from "./geometry";
import type { RiverMonth } from "./hydrology";
import type { Message } from "./messages";
import type { Building } from "./types";
import type { World } from "./world";

import { ROAD, TERRAIN } from "./catalog";

export { RESERVOIR_TYPE } from "./catalog";
import { elevationAt, isSea, isWater } from "./elevation";
import { rectEdgeNeighbors, rectInside, rectTiles } from "./geometry";
import { message } from "./messages";
import { networkKind } from "./utility-networks";

/**
 * How high the embankment's crest stands above the lowest ground it rings, in metres: the water
 * rises to it, so on a valley side it floods the low part and leaves the slope above as a bank.
 */
export const RESERVOIR_DEPTH = 15;

/** What a reservoir costs to build per m³ it holds, in currency units. */
export const RESERVOIR_COST_PER_CUBIC_METRE = 6;

/**
 * The days a full reservoir carries the river pumps through, which sets the most it releases in
 * a day: a dry season's worth of water spread over a dry season.
 */
export const DRY_SEASON_DAYS = 90;

/** The share of a month's river flow a reservoir may hold back beyond what the pumps leave. */
export const FLOOD_CAPTURE_SHARE = 0.1;

/** The least a reservoir is worth building for, in m³. */
export const RESERVOIR_MIN_STORAGE = 100_000;

/** The most tiles one reservoir rings, about 200 ha on 10 m tiles. */
export const RESERVOIR_MAX_TILES = 20_000;

/** The farthest a reservoir off the river may be fed from its bank, 5 km on 10 m tiles. */
export const RESERVOIR_MAX_FEEDER_TILES = 500;

/** The design a feeder is buried as, whose price per metre it pays. */
const FEEDER_DESIGN = "trunk-main";

/**
 * The main that fills a reservoir marked out away from the river: buried from the nearest river
 * bank to the basin's edge, priced by its length, and paying right of way where it crosses land
 * its builder does not govern.
 */
export interface ReservoirFeeder {
	/** The river tile it draws from. */
	from: Point;
	/** The tiles it is buried along, between the river and the basin. */
	route: Point[];
	/** In metres. */
	length: number;
	/** In currency units, before any right of way. */
	cost: number;
}

/** Why an area cannot hold a reservoir: a command's rejection code and the reason to show. */
export class ReservoirRefusal extends Error {
	readonly code:
		| "out-of-bounds"
		| "reservoir-too-large"
		| "reservoir-too-small"
		| "unbuildable-terrain"
		| "needs-water";
	readonly reason: Message;

	constructor(code: ReservoirRefusal["code"], reason: Message) {
		super(reason.id);
		this.name = "ReservoirRefusal";
		this.code = code;
		this.reason = reason;
	}
}

/** What a reservoir on an area would drown: buildings, the homes among them, roads and lines. */
export interface ReservoirLosses {
	buildings: string[];
	homes: number;
	residents: number;
	roadTiles: number;
	lineTiles: number;
}

/**
 * What a player weighs before building a reservoir: the hectares it covers, the m³ it holds,
 * what it releases a day through a dry season, and everything it would drown.
 */
export interface ReservoirSummary {
	hectares: number;
	storage: number;
	release: number;
	lost: ReservoirLosses;
	/** The main from the river a basin away from it needs, which the cost includes. */
	feeder?: { from: Point; length: number; cost: number };
}

/** The summary of `survey` a preview or refusal carries to the page. */
export function summaryOf(survey: ReservoirSurvey): ReservoirSummary {
	let { hectares, storage, release, lost, feeder } = survey;
	if (feeder === null) return { hectares, storage, release, lost };
	let { from, length, cost } = feeder;
	return { hectares, storage, release, lost, feeder: { from, length, cost } };
}

/**
 * What a reservoir on `area` would be: the hectares it covers, the m³ it holds, what it releases
 * a day through a dry season, its cost in currency units, and everything it would drown.
 */
export interface ReservoirSurvey {
	area: Rect;
	hectares: number;
	storage: number;
	release: number;
	/** Basin and feeder together. */
	cost: number;
	lost: ReservoirLosses;
	/** None when the basin lies beside the river. */
	feeder: ReservoirFeeder | null;
}

/**
 * Surveys a reservoir on `area`: land, holding water to `RESERVOIR_DEPTH` above its lowest tile,
 * so higher ground is a dry bank inside the embankment, and fed by a main from the river when
 * it lies away from it. Refused off the map, on water, too far from the river, too small or large.
 */
export function surveyReservoir(
	world: World,
	area: Rect,
): Result<ReservoirSurvey, ReservoirRefusal> {
	if (!rectInside(world.bounds, area) || area.width < 1 || area.height < 1) {
		return failure(new ReservoirRefusal("out-of-bounds", message("command.out-of-map", {})));
	}
	let tiles = [...rectTiles(area)];
	if (tiles.length > RESERVOIR_MAX_TILES) {
		return failure(
			new ReservoirRefusal(
				"reservoir-too-large",
				message("command.reservoir-too-large", { tiles: RESERVOIR_MAX_TILES }),
			),
		);
	}
	for (let tile of tiles) {
		if (world.layers.terrain.get(tile) === TERRAIN.water) {
			return failure(
				new ReservoirRefusal(
					"unbuildable-terrain",
					message("command.water-on-site", { x: tile.x, y: tile.y }),
				),
			);
		}
	}
	let beside = rectEdgeNeighbors(area);
	let feeder = beside.some((tile) => isRiver(world, tile)) ? null : feederFor(world, area);
	if (feeder === undefined) {
		return failure(new ReservoirRefusal("needs-water", message("command.needs-river", {})));
	}
	let heights = tiles.map((tile) => elevationAt(world, tile));
	let level = Math.min(...heights) + RESERVOIR_DEPTH;
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let storage = Math.round(
		heights.reduce((sum, height) => sum + Math.max(0, level - height), 0) * tileArea,
	);
	if (storage < RESERVOIR_MIN_STORAGE) {
		return failure(
			new ReservoirRefusal(
				"reservoir-too-small",
				message("command.reservoir-too-small", { storage, minimum: RESERVOIR_MIN_STORAGE }),
			),
		);
	}
	return success({
		area: { ...area },
		hectares: (tiles.length * tileArea) / 10_000,
		storage,
		release: Math.round(storage / DRY_SEASON_DAYS),
		cost: storage * RESERVOIR_COST_PER_CUBIC_METRE + (feeder?.cost ?? 0),
		lost: lossesOn(world, area),
		feeder,
	});
}

function isRiver(world: World, tile: Point): boolean {
	return isWater(world, tile) && !isSea(world, tile);
}

/** Each world's river tiles as generated; grading may since have filled some of them in. */
const RIVER_TILES = new WeakMap<World, Point[]>();

/** The river tiles of `world`, in row order, read again each time from the live terrain. */
function riverTiles(world: World): Point[] {
	let cached = RIVER_TILES.get(world);
	if (cached === undefined) {
		cached = [];
		let { width, height } = world.layers.terrain;
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				if (isRiver(world, { x, y })) cached.push({ x, y });
			}
		}
		RIVER_TILES.set(world, cached);
	}
	return cached.filter((tile) => isRiver(world, tile));
}

/**
 * The feeder from the river tile nearest `area`, the first in row order among equals, buried in
 * a straight line to the basin's nearest tile; none when no river lies within reach.
 */
function feederFor(world: World, area: Rect): ReservoirFeeder | undefined {
	let nearest: { tile: Point; distance: number } | undefined;
	for (let tile of riverTiles(world)) {
		let distance = Math.hypot(gap(tile.x, area.x, area.width), gap(tile.y, area.y, area.height));
		if (nearest === undefined || distance < nearest.distance) nearest = { tile, distance };
	}
	if (nearest === undefined || nearest.distance > RESERVOIR_MAX_FEEDER_TILES) return undefined;
	let from = nearest.tile;
	let to = {
		x: Math.max(area.x, Math.min(from.x, area.x + area.width - 1)),
		y: Math.max(area.y, Math.min(from.y, area.y + area.height - 1)),
	};
	let route = lineBetween(from, to).slice(1, -1);
	let tileSize = world.data.config.tileSizeMeters;
	let design = networkKind("water").designs.find((entry) => entry.id === FEEDER_DESIGN);
	let length = route.length * tileSize;
	return { from, route, length, cost: length * (design?.costPerMeter ?? 0) };
}

/** How far `value` lies outside the span from `start` over `size`, or 0 inside it. */
function gap(value: number, start: number, size: number): number {
	return Math.max(0, start - value, value - (start + size - 1));
}

/** Every tile on the straight line from `from` to `to`, both ends included, one step at a time. */
function lineBetween(from: Point, to: Point): Point[] {
	let steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
	let tiles: Point[] = [];
	for (let step = 0; step <= steps; step++) {
		let share = steps === 0 ? 0 : step / steps;
		tiles.push({
			x: Math.round(from.x + (to.x - from.x) * share),
			y: Math.round(from.y + (to.y - from.y) * share),
		});
	}
	return tiles;
}

/** Every building touching `area`, the homes and residents among them, and its roads and lines. */
function lossesOn(world: World, area: Rect): ReservoirLosses {
	let seen = new Set<string>();
	let buildings: Building[] = [];
	let roadTiles = 0;
	let lineTiles = 0;
	for (let tile of rectTiles(area)) {
		if (world.layers.transport.get(tile) !== ROAD.none) roadTiles++;
		if (world.hasLine(tile)) lineTiles++;
		let building = world.buildingAt(tile);
		if (building === undefined || seen.has(building.id)) continue;
		seen.add(building.id);
		buildings.push(building);
	}
	let homes = buildings.filter(
		(building) => (world.content.buildings[building.type]?.capabilities.housing ?? 0) > 0,
	);
	return {
		buildings: buildings.map((building) => building.id),
		homes: homes.length,
		residents: homes.reduce((sum, building) => sum + building.residents, 0),
		roadTiles,
		lineTiles,
	};
}

/** The reservoirs that hold water now, in a fixed order. */
function workingReservoirs(world: World): Building[] {
	return world
		.buildings()
		.filter((building) => building.status === "operating" && building.reservoir !== undefined)
		.sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * What the reservoirs add to the river pumps' firm allowance through a dry month, in m³ a day:
 * each releases its storage over a dry season.
 */
export function firmReservoirRelease(world: World): number {
	return workingReservoirs(world).reduce(
		(sum, building) => sum + (building.reservoir?.capacity ?? 0) / DRY_SEASON_DAYS,
		0,
	);
}

/**
 * Runs the reservoirs over a month of `river`: when the pumps want more than the river allows,
 * each releases what it holds, at most its dry-season rate, and the allowance rises with it;
 * otherwise each fills from what the pumps leave plus its share of the flood flow.
 *
 * @param pumped The river pumps' capacity, m³ a day.
 * @returns The month's river, its allowance raised by what the reservoirs release.
 */
export function stepReservoirs(
	world: World,
	river: RiverMonth,
	pumped: number,
	days: number,
): RiverMonth {
	let allowance = river.allowance;
	let spare = Math.max(0, allowance - pumped) * days;
	for (let building of workingReservoirs(world)) {
		let store = building.reservoir;
		if (store === undefined) continue;
		let short = Math.max(0, pumped - allowance) * days;
		if (short > 0) {
			let released = Math.min(store.stored, short, (store.capacity / DRY_SEASON_DAYS) * days);
			store.stored -= released;
			allowance += released / days;
		} else {
			let space = store.capacity - store.stored;
			let flood = Math.min(space, river.flow * FLOOD_CAPTURE_SHARE * days);
			let fromSpare = Math.min(space - flood, spare);
			spare -= fromSpare;
			store.stored += flood + fromSpare;
		}
		store.stored = Math.round(store.stored);
		world.touchBuilding(building);
	}
	return { ...river, allowance };
}
