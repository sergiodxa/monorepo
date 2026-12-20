/**
 * Ready-made city layouts, applied through the same commands a player issues: a street grid off
 * the regional highway, zoned blocks and lots kept free for plants. Headless runs and tests
 * found the same town with one call, and every step is checked like any other command.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ZoneName } from "./catalog";
import type { Command, CommandRejected } from "./commands";
import type { CommandReceipt, Simulation } from "./engine";
import type { Point, Rect } from "./geometry";

import { ROAD, TERRAIN } from "./catalog";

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
	/** The 2 by 2 lot south of the highway, kept free for a water pump. */
	pumpSite: Point;
	/** Each zoned block, inside the street grid. */
	blocks: Array<{ zone: ZoneName; area: Rect }>;
}

/** Where the starter layout goes on the simulation's map, without building anything. */
export function starterLayout(sim: Simulation): StarterLayout {
	let { width, height } = sim.world.data.config;
	let x = Math.floor(width * 0.25);
	let y = Math.floor(height / 2);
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

/** Places a diesel generator and a water pump on the starter layout's plant lots. */
export function buildStarterUtilities(
	sim: Simulation,
	layout = starterLayout(sim),
): Result<CommandReceipt, CommandRejected> {
	let plant = place(sim, "generator", layout.plantSite);
	if (isFailure(plant)) return plant;
	return place(sim, "waterPump", layout.pumpSite);
}

/**
 * Builds a straight street from `from` towards `to`, stopping before the first water tile or
 * building, so the part built always stays joined to where it started; a street whose first
 * tile is blocked builds nothing and costs nothing.
 */
export function buildRoad(
	sim: Simulation,
	from: Point,
	to: Point,
): Result<CommandReceipt, CommandRejected> {
	let dx = Math.sign(to.x - from.x);
	let dy = Math.sign(to.y - from.y);
	let end: Point | null = null;
	let { terrain, transport } = sim.world.layers;
	for (let tile = from; ; tile = { x: tile.x + dx, y: tile.y + dy }) {
		if (!terrain.inBounds(tile) || terrain.get(tile) === TERRAIN.water) break;
		if (transport.get(tile) === ROAD.none && sim.world.buildingAt(tile) !== undefined) break;
		end = tile;
		if (tile.x === to.x && tile.y === to.y) break;
	}
	if (end === null) return success({ cost: 0, tiles: [] });
	return sim.execute({ type: "build-road", actor: sim.player, from, to: end });
}

/** Places a government building for the player at `site`. */
function place(sim: Simulation, building: string, site: Point) {
	let command: Command = { type: "place-building", actor: sim.player, building, ...site };
	return sim.execute(command);
}
