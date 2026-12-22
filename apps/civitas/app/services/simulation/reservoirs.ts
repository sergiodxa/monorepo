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

import type { Rect } from "./geometry";
import type { RiverMonth } from "./hydrology";
import type { Message } from "./messages";
import type { Building } from "./types";
import type { World } from "./world";

import { ROAD, TERRAIN } from "./catalog";

export { RESERVOIR_TYPE } from "./catalog";
import { elevationAt, isSea, isWater } from "./elevation";
import { rectEdgeNeighbors, rectInside, rectTiles } from "./geometry";
import { message } from "./messages";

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
}

/** The summary of `survey` a preview or refusal carries to the page. */
export function summaryOf(survey: ReservoirSurvey): ReservoirSummary {
	let { hectares, storage, release, lost } = survey;
	return { hectares, storage, release, lost };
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
	cost: number;
	lost: ReservoirLosses;
}

/**
 * Surveys a reservoir on `area`: land beside the river, never the sea, holding water to
 * `RESERVOIR_DEPTH` above its lowest tile, so ground higher than that is a dry bank inside the
 * embankment. Refused off the map, on water, away from the river, or too small or large to build.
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
	if (!beside.some((tile) => isWater(world, tile) && !isSea(world, tile))) {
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
		cost: storage * RESERVOIR_COST_PER_CUBIC_METRE,
		lost: lossesOn(world, area),
	});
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
