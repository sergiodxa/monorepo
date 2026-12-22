/**
 * Ready-made city layouts, applied through the same commands a player issues: a street grid off
 * the regional highway, zoned blocks, a power plant and a pump on the nearest water. Headless
 * runs and tests found the same town with one call, and every step is checked like any command.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { ZoneName } from "./catalog";
import type { Command } from "./commands";
import type { CommandReceipt, Simulation } from "./engine";
import type { Point, Rect } from "./geometry";
import type { UtilityNetwork } from "./utility-networks";
import type { WaterOffer } from "./water-sources";

import { ROAD, TERRAIN } from "./catalog";
import { CommandRejected } from "./commands";
import { elevationAt, isSea } from "./elevation";
import { neighbors, rectEdgeNeighbors, rectTiles, tileKey } from "./geometry";
import { insideLimits } from "./limits";
import { message } from "./messages";
import { networkKind, networkOn, UTILITY_NETWORKS } from "./utility-networks";

/** The layouts a headless run can found its city with. */
export const LAYOUTS = ["starter"] as const;

/** One layout's name. */
export type LayoutName = (typeof LAYOUTS)[number];

/** Where the starter city's streets and plants sit on a map, derived from its highway. */
export interface StarterLayout {
	/** The highway's last tile, where the main street begins. */
	origin: Point;
	/** The 2 by 2 lot north of the highway, kept free for a power plant. */
	plantSite: Point;
	/** The 2 by 2 lot south of the highway, kept free for a plant that needs no water. */
	pumpSite: Point;
	/** Each zoned block, inside the street grid. */
	blocks: Array<{ zone: ZoneName; area: Rect }>;
}

/** Where the starter layout goes on the simulation's map, without building anything. */
export function starterLayout(sim: Simulation): StarterLayout {
	let { width, height } = sim.world.data.config;
	let y = Math.floor(height / 2);
	let x = 0;
	while (x < width && sim.world.layers.transport.get({ x, y }) === ROAD.highway) x += 1;
	return {
		origin: { x: x - 1, y },
		plantSite: { x: x - 3, y: y - 2 },
		pumpSite: { x: x - 3, y: y + 1 },
		blocks: [
			{ zone: "residential", area: { x: x + 1, y: y - 6, width: 7, height: 6 } },
			{ zone: "mixed", area: { x: x + 9, y: y - 6, width: 6, height: 6 } },
			{ zone: "commercial", area: { x: x + 1, y: y + 1, width: 7, height: 6 } },
			{ zone: "industrial", area: { x: x + 9, y: y + 1, width: 6, height: 6 } },
		],
	};
}

/**
 * Lays out a starter city as the player: two blocks each side of a main street that continues
 * the highway east, one zoned for each of homes, mixed use, shops and industry. Streets stop
 * short of water, so the layout fits any seed's river; the first refused command stops it.
 */
export function layoutStarterCity(sim: Simulation): Result<StarterLayout, CommandRejected> {
	let layout = starterLayout(sim);
	let x = layout.origin.x + 1;
	let y = layout.origin.y;
	let east = x + 15;
	let streets: Array<[Point, Point]> = [
		[
			{ x, y },
			{ x: east, y },
		],
	];
	for (let column of [x, x + 8, east]) {
		streets.push([
			{ x: column, y },
			{ x: column, y: y - 7 },
		]);
		streets.push([
			{ x: column, y },
			{ x: column, y: y + 7 },
		]);
	}
	streets.push([
		{ x, y: y - 7 },
		{ x: east, y: y - 7 },
	]);
	streets.push([
		{ x, y: y + 7 },
		{ x: east, y: y + 7 },
	]);
	for (let [from, to] of streets) {
		let built = buildRoad(sim, from, to);
		if (isFailure(built)) return built;
	}
	for (let block of layout.blocks) {
		let zoned = sim.execute({
			type: "zone",
			actor: sim.player,
			zone: block.zone,
			area: block.area,
		});
		if (isFailure(zoned)) return zoned;
	}
	return success(layout);
}

/** Places a diesel generator on the plant lot and a water pump on the nearest water. */
export function buildStarterUtilities(
	sim: Simulation,
	layout = starterLayout(sim),
): Result<CommandReceipt, CommandRejected> {
	let plant = place(sim, "generator", layout.plantSite);
	if (isFailure(plant)) return plant;
	return buildWatersidePump(sim);
}

/** The road a starter town lays where it must cross land beyond its limits. */
const CROSSING_DESIGN = "avenue-4";

/**
 * Lays a street from the city's roads to the nearest lot beside water a pump fits on, and
 * places the pump there; with `coast`, only a lot beside the sea, so the pump draws on the
 * estuary rather than the river. The search walks only land a street can climb, nearest first in
 * a fixed order, so one map always gets the same pump; beyond the city's limits it lays an avenue.
 */
export function buildWatersidePump(
	sim: Simulation,
	options: { coast?: boolean } = {},
): Result<CommandReceipt, CommandRejected> {
	return buildReached(sim, "waterPump", options.coast ?? false);
}

/**
 * Takes up a water offer for the player: grows the standing works it names, or lays a street to
 * the nearest lot the offer's type may stand on, beside the sea for a coastal offer, and places
 * it there. Searched like the starter pump, so one map always gets the same site.
 */
export function buildWaterSource(
	sim: Simulation,
	offer: WaterOffer,
): Result<CommandReceipt, CommandRejected> {
	if (offer.command !== undefined) return sim.execute(offer.command);
	return buildReached(sim, offer.building, offer.site === "coastal");
}

/**
 * Places `building` on the nearest lot beside water, beside the sea with `coast`, joined to the
 * city's networks: by a street from the city's own streets where one can climb there, or else by
 * a buried water main and a power line from the city's lines down any slope.
 */
function buildReached(
	sim: Simulation,
	building: string,
	coast: boolean,
): Result<CommandReceipt, CommandRejected> {
	let served = servedTiles(sim);
	let byStreet = findReachedLot(sim, building, coast, served, "street");
	if (byStreet !== null) {
		for (let run of straightRuns(byStreet.path)) {
			if (run.length < 2) continue;
			let from = run[0];
			let to = run[run.length - 1];
			if (from === undefined || to === undefined) continue;
			let crossing = run.some((tile) => !insideLimits(sim.world, tile));
			let design = crossing ? CROSSING_DESIGN : undefined;
			let road = sim.execute({ type: "build-road", actor: sim.player, from, to, design });
			if (isFailure(road)) return road;
		}
		return place(sim, building, byStreet.lot);
	}
	let byLine = findReachedLot(sim, building, coast, served, "line");
	if (byLine === null) {
		return failure(new CommandRejected("needs-water", message("command.no-waterside-lot", {})));
	}
	for (let network of streetNetworks(sim)) {
		for (let run of straightRuns(byLine.path)) {
			let from = run[0];
			let to = run[run.length - 1];
			if (from === undefined || to === undefined) continue;
			let line = sim.execute({ type: "build-line", actor: sim.player, network, from, to });
			if (isFailure(line)) return line;
		}
	}
	return place(sim, building, byLine.lot);
}

/** The networks a street carries that this game runs. */
function streetNetworks(sim: Simulation): UtilityNetwork[] {
	let { settings } = sim.world.data.config;
	return UTILITY_NETWORKS.filter(
		(network) => networkKind(network).alongStreets && networkOn(settings, network),
	);
}

/**
 * The tiles inside the city's limits whose lines join every street network to the region's
 * supply, so a source reached from one of them feeds the city rather than a stranded patch.
 */
function servedTiles(sim: Simulation): Point[] {
	let { world } = sim;
	let networks = streetNetworks(sim).map((network) => ({
		graph: world.utilityNetwork(network),
		regional: world.regionalUtilityComponent(network),
	}));
	let tiles: Point[] = [];
	let { width, height } = world.layers.transport;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let tile = { x, y };
			if (!insideLimits(world, tile)) continue;
			let joined = networks.every(
				({ graph, regional }) => regional !== null && graph.componentOf(tile) === regional,
			);
			if (joined) tiles.push(tile);
		}
	}
	return tiles;
}

/** A lot and the street or line, from a tile of the city's networks, that reaches it. */
interface ReachedLot {
	lot: Point;
	path: Point[];
}

/**
 * Breadth-first from `served` over land: by `street`, only from its road tiles and no steeper
 * than a street climbs; by `line`, from every served tile up any slope a buried line takes. The
 * first tile with a lot for `building` beside water the player could build on wins.
 */
function findReachedLot(
	sim: Simulation,
	building: string,
	coast: boolean,
	served: ReadonlyArray<Point>,
	by: "street" | "line",
): ReachedLot | null {
	let type = sim.world.content.buildings[building];
	if (type === undefined) return null;
	let { terrain, transport } = sim.world.layers;
	let maxClimb = by === "street" ? sim.world.data.config.roadMaxClimb : Infinity;
	let previous = new Map<string, Point | null>();
	let queue: Point[] = [];
	for (let tile of served) {
		if (by === "street" && transport.get(tile) === ROAD.none) continue;
		queue.push(tile);
		previous.set(tileKey(tile), null);
	}
	for (let head = 0; head < queue.length; head++) {
		let tile = queue[head];
		if (tile === undefined) break;
		for (let lot of lotsBeside(tile, type.width, type.height)) {
			let edge = rectEdgeNeighbors({ ...lot, width: type.width, height: type.height });
			if (!edge.some((next) => terrain.get(next) === TERRAIN.water)) continue;
			let command: Command = {
				type: "place-building",
				actor: sim.player,
				building: type.id,
				...lot,
			};
			if (isFailure(sim.preview(command))) continue;
			let area = { ...lot, width: type.width, height: type.height };
			if (coast && !rectEdgeNeighbors(area).some((next) => isSea(sim.world, next))) continue;
			let path = pathTo(previous, tile);
			let blocked = new Set([...rectTiles(area)].map(tileKey));
			if (path.some((step) => blocked.has(tileKey(step)))) continue;
			return { lot, path };
		}
		for (let next of neighbors(tile)) {
			if (!terrain.inBounds(next) || previous.has(tileKey(next))) continue;
			if (terrain.get(next) === TERRAIN.water || transport.get(next) !== ROAD.none) continue;
			if (sim.world.buildingAt(next) !== undefined) continue;
			if (Math.abs(elevationAt(sim.world, next) - elevationAt(sim.world, tile)) > maxClimb)
				continue;
			previous.set(tileKey(next), tile);
			queue.push(next);
		}
	}
	return null;
}

/** The corners of a `width` by `height` lot that would touch `tile` on one of its sides. */
export function lotsBeside(tile: Point, width: number, height: number): Point[] {
	return [
		{ x: tile.x + 1, y: tile.y },
		{ x: tile.x + 1, y: tile.y - height + 1 },
		{ x: tile.x - width, y: tile.y },
		{ x: tile.x - width, y: tile.y - height + 1 },
		{ x: tile.x, y: tile.y + 1 },
		{ x: tile.x - width + 1, y: tile.y + 1 },
		{ x: tile.x, y: tile.y - height },
		{ x: tile.x - width + 1, y: tile.y - height },
	];
}

/** The tiles from the search's starting road to `tile`, in order. */
function pathTo(previous: Map<string, Point | null>, tile: Point): Point[] {
	let path: Point[] = [];
	for (let step: Point | null = tile; step !== null; step = previous.get(tileKey(step)) ?? null) {
		path.unshift(step);
	}
	return path;
}

/** Splits a path of neighbouring tiles into straight runs that share their turning tiles. */
function straightRuns(path: Point[]): Point[][] {
	let runs: Point[][] = [];
	let run: Point[] = [];
	for (let step of path) {
		let [first, second] = run;
		let straight =
			first === undefined ||
			second === undefined ||
			(first.x === second.x ? step.x === first.x : step.y === first.y);
		if (!straight) {
			runs.push(run);
			run = [run[run.length - 1] ?? step];
		}
		run.push(step);
	}
	if (run.length > 0) runs.push(run);
	return runs;
}

/**
 * Builds a straight road of `design`, a street when omitted, from `from` towards `to`, stopping
 * before the first water tile, building or climb too steep, so the part built stays joined to
 * where it started; a road whose first tile is blocked builds nothing and costs nothing.
 */
export function buildRoad(
	sim: Simulation,
	from: Point,
	to: Point,
	design?: string,
): Result<CommandReceipt, CommandRejected> {
	let dx = Math.sign(to.x - from.x);
	let dy = Math.sign(to.y - from.y);
	let end: Point | null = null;
	let { terrain, transport } = sim.world.layers;
	let maxClimb = sim.world.data.config.roadMaxClimb;
	for (let tile = from; ; tile = { x: tile.x + dx, y: tile.y + dy }) {
		if (!terrain.inBounds(tile) || terrain.get(tile) === TERRAIN.water) break;
		if (transport.get(tile) === ROAD.none && sim.world.buildingAt(tile) !== undefined) break;
		if (
			end !== null &&
			Math.abs(elevationAt(sim.world, tile) - elevationAt(sim.world, end)) > maxClimb
		)
			break;
		end = tile;
		if (tile.x === to.x && tile.y === to.y) break;
	}
	if (end === null) return success({ cost: 0, tiles: [] });
	return sim.execute({ type: "build-road", actor: sim.player, from, to: end, design });
}

/** Places a government building for the player at `site`. */
function place(sim: Simulation, building: string, site: Point) {
	let command: Command = { type: "place-building", actor: sim.player, building, ...site };
	return sim.execute(command);
}
