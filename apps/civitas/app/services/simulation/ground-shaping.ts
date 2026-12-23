/**
 * Shaping ground: levelling an area to a tile's height, raising or lowering it a step, or
 * flattening it to its average, with a sloped edge graded round it and the land in the way left
 * as it stands. Pure planning: it works out heights and prices and changes nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { World } from "./world";

import { ROAD } from "./catalog";
import { elevationAt, isWater, levelFor, MAX_ELEVATION_LEVEL } from "./elevation";
import { rectTiles } from "./geometry";
import { headOf } from "./hydrology";
import { UTILITY_NETWORKS, networkKind } from "./utility-networks";

/** How an area's ground changes: to one height, a step up or down, or to its own average. */
export type ShapeMode = "level" | "raise" | "lower" | "flatten";

/**
 * How the area meets the ground round it: a slope graded outside it a step a tile, or a
 * retaining wall at its edge that leaves the land beyond untouched.
 */
export type ShapeEdge = "slope" | "wall";

/** Dollars a square metre of retaining wall's face costs, built. */
export const WALL_PRICE_PER_M2 = 400;

/** Steps of height between neighbouring tiles from which a retaining wall stands between them. */
export const WALL_STEPS = 2;

/** The bit each side of a tile takes in a wall mask: north, east, south and west. */
export const WALL_SIDES: ReadonlyArray<{ bit: number; x: number; y: number }> = [
	{ bit: 1, x: 0, y: -1 },
	{ bit: 2, x: 1, y: 0 },
	{ bit: 4, x: 0, y: 1 },
	{ bit: 8, x: -1, y: 0 },
];

/**
 * Records a retaining wall on every side of `area`'s tiles that faces ground outside it standing
 * `WALL_STEPS` or more apart, as the area now stands, and tells the page.
 */
export function buildWalls(world: World, area: Rect) {
	let { width, elevationStep } = world.data.config;
	let walls = { ...world.data.walls };
	let inside = (tile: Point) =>
		tile.x >= area.x &&
		tile.y >= area.y &&
		tile.x < area.x + area.width &&
		tile.y < area.y + area.height;
	for (let tile of rectTiles(area)) {
		let level = levelFor(elevationAt(world, tile), elevationStep);
		for (let side of WALL_SIDES) {
			let beyond = { x: tile.x + side.x, y: tile.y + side.y };
			if (inside(beyond) || !world.layers.elevation.inBounds(beyond)) continue;
			let there = levelFor(elevationAt(world, beyond), elevationStep);
			if (Math.abs(level - there) < WALL_STEPS) continue;
			let key = String(tile.y * width + tile.x);
			walls[key] = (walls[key] ?? 0) | side.bit;
		}
	}
	setWalls(world, walls);
}

/**
 * Takes down the walls on and facing `tiles` whose two sides now stand less than `WALL_STEPS`
 * apart, or where either side is water, after their ground changed.
 */
export function settleWalls(world: World, tiles: ReadonlyArray<Point>) {
	let current = world.data.walls;
	if (current === undefined) return;
	let { width, elevationStep } = world.data.config;
	let walls = { ...current };
	let level = (tile: Point) => levelFor(elevationAt(world, tile), elevationStep);
	let check = (tile: Point) => {
		let key = String(tile.y * width + tile.x);
		let mask = walls[key];
		if (mask === undefined) return;
		for (let side of WALL_SIDES) {
			if ((mask & side.bit) === 0) continue;
			let beyond = { x: tile.x + side.x, y: tile.y + side.y };
			let standing =
				!isWater(world, tile) &&
				!isWater(world, beyond) &&
				Math.abs(level(tile) - level(beyond)) >= WALL_STEPS;
			if (!standing) mask &= ~side.bit;
		}
		if (mask === 0) delete walls[key];
		else walls[key] = mask;
	};
	for (let tile of tiles) {
		check(tile);
		for (let side of WALL_SIDES) check({ x: tile.x + side.x, y: tile.y + side.y });
	}
	setWalls(world, walls);
}

/** Stores `walls`, none as absent, and tells the page when they changed. */
function setWalls(world: World, walls: Record<string, number>) {
	let before = world.data.walls ?? {};
	let same =
		Object.keys(walls).length === Object.keys(before).length &&
		Object.entries(walls).every(([key, mask]) => before[key] === mask);
	if (same) return;
	if (Object.keys(walls).length === 0) delete world.data.walls;
	else world.data.walls = walls;
	world.changes.push({ type: "walls", walls: world.data.walls ?? {} });
}

/**
 * Why a tile keeps its height or stops short of it: something stands on it, it is water, the
 * city does not govern it, or digging deeper would reach the water table or let the river in.
 */
export type ShapeBlock = "road" | "building" | "water" | "outside" | "groundwater" | "river";

/** A tile of the area left short of its new height, and why. */
export interface BlockedTile extends Point {
	reason: ShapeBlock;
}

/** What shaping an area would do, before it is paid for. */
export interface ShapePlan {
	/** Each tile that changes, the area's and the slope's, with its new height in steps. */
	changes: Array<{ tile: Point; level: number }>;
	/** Tiles of the slope graded outside the area. */
	slope: Point[];
	/** Tiles of the area that keep their height, or stop short of it, with the reason. */
	blocked: BlockedTile[];
	/** m³ dug out and m³ filled on land. */
	cut: number;
	fill: number;
	/** m³ of fill placed in water, from its bed up, which turns it into land. */
	reclaimed: number;
	/** Metres of underground line re-laid where the ground moves more than a step. */
	relaid: number;
	/** Metres of retaining wall along the area's edge, and m² of its face; none with a slope. */
	wall: { length: number; face: number };
	/** In currency units: earthworks, reclamation, lines re-laid and retaining wall. */
	price: number;
}

/** The most tiles a slope runs out from the area before the map is left as it stands. */
const MAX_SLOPE_TILES = 48;

/**
 * Earth brought in or hauled away costs this much more a m³ than earth moved within one job,
 * so a balanced cut and fill is the cheapest way to shape ground.
 */
export const HAULAGE_FACTOR = 5 / 3;

/** A bound in steps beyond any height the map holds, which a step a tile never reaches. */
const UNBOUNDED = 1 << 20;

/** The four neighbours a slope steps between. */
const STEPS: ReadonlyArray<Point> = [
	{ x: 1, y: 0 },
	{ x: -1, y: 0 },
	{ x: 0, y: 1 },
	{ x: 0, y: -1 },
];

/** What every tile of the working box starts as. */
interface Box extends Rect {
	/** Current height in steps. */
	current: Int32Array;
	/** Lowest height in steps it may be dug to. */
	lowest: Int32Array;
	/** Why the tile is held, `edge` on the box's rim the slope stops at, or null when it may move. */
	held: Array<ShapeBlock | "edge" | null>;
	/** What sets `lowest` when it lies above the bed of the map. */
	floorBy: Array<"groundwater" | "river" | null>;
	/** Whether the tile is in the area. */
	inArea: Uint8Array;
	/** Whether the area's tile is water filled to land. */
	filled: Uint8Array;
}

/**
 * Plans shaping `area` by `mode`: `level` to `elevation` metres, `raise` and `lower` a step,
 * `flatten` to the average of its land. Tiles under a road or building, water that would stay
 * water, and land outside `governed` keep their height, and the rest ramps to meet them; the
 * ground round the area slopes a step a tile to the height it had, or with `edge` "wall" stays
 * as it is behind a retaining wall wherever the two stand `WALL_STEPS` or more apart.
 */
export function planShape(
	world: World,
	area: Rect,
	mode: ShapeMode,
	elevation: number,
	governed: (tile: Point) => boolean,
	edge: ShapeEdge = "slope",
): ShapePlan {
	let { elevationStep, tileSizeMeters, prices, reclaimedWaterDepth } = world.data.config;
	let target = targetOf(world, area, mode, elevation);
	let box = boxFor(world, area, target, governed, edge === "wall");
	let wanted = new Int32Array(box.current.length);
	for (let index = 0; index < wanted.length; index++) {
		let level = box.current[index] ?? 0;
		if (box.inArea[index] === 1) level = target(level);
		wanted[index] = Math.max(level, box.lowest[index] ?? 0);
	}
	let heights = solve(box, wanted);
	let tileArea = tileSizeMeters ** 2;
	let plan: ShapePlan = {
		changes: [],
		slope: [],
		blocked: [],
		cut: 0,
		fill: 0,
		reclaimed: 0,
		relaid: 0,
		wall: { length: 0, face: 0 },
		price: 0,
	};
	let relayPrice = 0;
	for (let index = 0; index < heights.length; index++) {
		let tile = { x: box.x + (index % box.width), y: box.y + Math.floor(index / box.width) };
		let level = heights[index] ?? 0;
		let current = box.current[index] ?? 0;
		let inArea = box.inArea[index] === 1;
		if (inArea) {
			let held = box.held[index] ?? null;
			let by = box.floorBy[index] ?? null;
			if (held !== null && held !== "edge") plan.blocked.push({ ...tile, reason: held });
			else if (by !== null && level === box.lowest[index] && level > target(current)) {
				plan.blocked.push({ ...tile, reason: by });
			}
		}
		if (level === current) continue;
		plan.changes.push({ tile, level });
		if (!inArea) plan.slope.push(tile);
		let metres = (level - current) * elevationStep;
		if (box.filled[index] === 1) {
			plan.reclaimed += (reclaimedWaterDepth + metres) * tileArea;
			continue;
		}
		if (metres > 0) plan.fill += metres * tileArea;
		else plan.cut -= metres * tileArea;
		if (Math.abs(level - current) > 1) {
			for (let network of UTILITY_NETWORKS) {
				if (world.utilityLayer(network).get(tile) === 0) continue;
				plan.relaid += tileSizeMeters;
				relayPrice += tileSizeMeters * (networkKind(network).designs[0]?.costPerMeter ?? 0);
			}
		}
	}
	if (edge === "wall") plan.wall = wallAlong(world, box, heights);
	let moved = Math.min(plan.cut, plan.fill);
	let hauled = Math.abs(plan.cut - plan.fill);
	plan.price =
		moved * prices.earthworks +
		hauled * prices.earthworks * HAULAGE_FACTOR +
		plan.reclaimed * prices.reclamation +
		relayPrice +
		plan.wall.face * WALL_PRICE_PER_M2;
	return plan;
}

/**
 * The retaining wall round an area shaped to `heights`: along each edge between one of its
 * tiles and the ground beyond that stand `WALL_STEPS` or more apart, as tall as the difference.
 */
function wallAlong(world: World, box: Box, heights: Int32Array): { length: number; face: number } {
	let { elevationStep, tileSizeMeters } = world.data.config;
	let wall = { length: 0, face: 0 };
	for (let index = 0; index < heights.length; index++) {
		let x = box.x + (index % box.width);
		let y = box.y + Math.floor(index / box.width);
		let level = heights[index] ?? 0;
		for (let { x: dx, y: dy } of STEPS) {
			let beyond = { x: x + dx, y: y + dy };
			let inside =
				beyond.x >= box.x &&
				beyond.y >= box.y &&
				beyond.x < box.x + box.width &&
				beyond.y < box.y + box.height;
			if (inside || !world.layers.elevation.inBounds(beyond)) continue;
			let difference = Math.abs(level - levelFor(elevationAt(world, beyond), elevationStep));
			if (difference < WALL_STEPS) continue;
			wall.length += tileSizeMeters;
			wall.face += tileSizeMeters * difference * elevationStep;
		}
	}
	return wall;
}

/** Each of the area's tiles' wanted height in steps from its current one. */
function targetOf(
	world: World,
	area: Rect,
	mode: ShapeMode,
	elevation: number,
): (current: number) => number {
	let step = world.data.config.elevationStep;
	let clamp = (level: number) => Math.max(0, Math.min(MAX_ELEVATION_LEVEL, level));
	if (mode === "raise") return (current) => clamp(current + 1);
	if (mode === "lower") return (current) => clamp(current - 1);
	if (mode === "level") {
		let level = levelFor(elevation, step);
		return () => level;
	}
	let sum = 0;
	let count = 0;
	for (let tile of rectTiles(area)) {
		if (isWater(world, tile)) continue;
		sum += elevationAt(world, tile);
		count += 1;
	}
	let average = levelFor(count === 0 ? 0 : sum / count, step);
	return () => average;
}

/**
 * The working box round `area`, wide enough for its slope, with what holds each tile; behind a
 * `walled` edge it is the area alone, since nothing beyond it moves.
 */
function boxFor(
	world: World,
	area: Rect,
	target: (current: number) => number,
	governed: (tile: Point) => boolean,
	walled: boolean,
): Box {
	let step = world.data.config.elevationStep;
	let reach = 0;
	for (let tile of rectTiles(area)) {
		let current = levelFor(elevationAt(world, tile), step);
		reach = Math.max(reach, Math.abs(target(current) - current));
	}
	reach = walled ? 0 : Math.min(reach + 1, MAX_SLOPE_TILES);
	let { width, height } = world.data.config;
	let x = Math.max(0, area.x - reach);
	let y = Math.max(0, area.y - reach);
	let rect = {
		x,
		y,
		width: Math.min(width, area.x + area.width + reach) - x,
		height: Math.min(height, area.y + area.height + reach) - y,
	};
	let size = rect.width * rect.height;
	let box: Box = {
		...rect,
		current: new Int32Array(size),
		lowest: new Int32Array(size),
		held: Array.from({ length: size }, () => null),
		floorBy: Array.from({ length: size }, () => null),
		inArea: new Uint8Array(size),
		filled: new Uint8Array(size),
	};
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let tables = world.data.aquifers
		.filter((aquifer) => aquifer.kind === "unconfined")
		.map((aquifer) => ({ extent: aquifer.extent, head: headOf(aquifer, tileArea) }));
	for (let index = 0; index < size; index++) {
		let tile = { x: rect.x + (index % rect.width), y: rect.y + Math.floor(index / rect.width) };
		let current = levelFor(elevationAt(world, tile), step);
		box.current[index] = current;
		let inArea =
			tile.x >= area.x &&
			tile.y >= area.y &&
			tile.x < area.x + area.width &&
			tile.y < area.y + area.height;
		box.inArea[index] = inArea ? 1 : 0;
		let edge =
			tile.x === rect.x ||
			tile.y === rect.y ||
			tile.x === rect.x + rect.width - 1 ||
			tile.y === rect.y + rect.height - 1;
		let held: ShapeBlock | "edge" | null = heldBy(world, tile, governed);
		if (isWater(world, tile)) {
			let fills = inArea && target(current) > current;
			if (fills) box.filled[index] = 1;
			else held = "water";
		}
		if (held === null && edge && !inArea) held = "edge";
		box.held[index] = held;
		let floor = floorOf(world, tile, step, tables);
		box.lowest[index] = Math.min(current, floor.level);
		box.floorBy[index] = floor.by;
	}
	return box;
}

/** What keeps a tile's height whatever the job: a road, a building, or land not governed. */
function heldBy(world: World, tile: Point, governed: (tile: Point) => boolean): ShapeBlock | null {
	if (world.layers.transport.get(tile) !== ROAD.none) return "road";
	if (world.buildingAt(tile) !== undefined) return "building";
	if (!governed(tile)) return "outside";
	return null;
}

/**
 * The height in steps a tile may not be dug below, and what sets it: the water table, so a pit
 * does not flood, or water beside it, so the river stays in its bed.
 */
function floorOf(
	world: World,
	tile: Point,
	step: number,
	tables: ReadonlyArray<{ extent: ReadonlyArray<Rect>; head: number }>,
): { level: number; by: "groundwater" | "river" | null } {
	if (isWater(world, tile)) return { level: 0, by: null };
	let floor: { level: number; by: "groundwater" | "river" | null } = { level: 0, by: null };
	for (let dy = -1; dy <= 1; dy++) {
		for (let dx = -1; dx <= 1; dx++) {
			let near = { x: tile.x + dx, y: tile.y + dy };
			if (!isWater(world, near)) continue;
			let level = levelFor(elevationAt(world, near), step) + 1;
			if (level > floor.level) floor = { level, by: "river" };
		}
	}
	for (let table of tables) {
		let under = table.extent.some(
			(rect) =>
				tile.x >= rect.x &&
				tile.y >= rect.y &&
				tile.x < rect.x + rect.width &&
				tile.y < rect.y + rect.height,
		);
		let level = Math.ceil(table.head / step);
		if (under && level > floor.level) floor = { level, by: "groundwater" };
	}
	return floor;
}

/**
 * Each tile's new height: held tiles keep theirs, every other tile goes as near its wanted
 * height as a step a tile from the held ones allows, and the slope round the area as near its
 * own height as a step a tile from the area allows.
 */
function solve(box: Box, wanted: Int32Array): Int32Array {
	let size = wanted.length;
	let fixedHigh = new Int32Array(size).fill(UNBOUNDED);
	let fixedLow = new Int32Array(size).fill(-UNBOUNDED);
	for (let index = 0; index < size; index++) {
		if (box.held[index] === null) continue;
		fixedHigh[index] = box.current[index] ?? 0;
		fixedLow[index] = box.current[index] ?? 0;
	}
	spread(box, fixedHigh, 1);
	spread(box, fixedLow, -1);
	let heights = new Int32Array(size);
	let areaHigh = new Int32Array(size).fill(UNBOUNDED);
	let areaLow = new Int32Array(size).fill(-UNBOUNDED);
	for (let index = 0; index < size; index++) {
		if (box.inArea[index] !== 1) continue;
		let level = clamp(wanted[index] ?? 0, fixedLow[index] ?? 0, fixedHigh[index] ?? 0);
		if (box.held[index] !== null) level = box.current[index] ?? 0;
		heights[index] = level;
		areaHigh[index] = level;
		areaLow[index] = level;
	}
	spread(box, areaHigh, 1);
	spread(box, areaLow, -1);
	for (let index = 0; index < size; index++) {
		if (box.inArea[index] === 1) continue;
		if (box.held[index] !== null) {
			heights[index] = box.current[index] ?? 0;
			continue;
		}
		let low = Math.max(fixedLow[index] ?? 0, areaLow[index] ?? 0, box.lowest[index] ?? 0);
		let high = Math.min(fixedHigh[index] ?? 0, areaHigh[index] ?? 0);
		heights[index] = clamp(box.current[index] ?? 0, low, high);
	}
	return heights;
}

/** `value` held within `low` and `high`, `high` winning when they cross. */
function clamp(value: number, low: number, high: number): number {
	return Math.min(high, Math.max(low, value));
}

/**
 * Spreads bounds a step a tile across the box: with `direction` 1 each tile's bound becomes at
 * most its neighbour's plus one, with −1 at least its neighbour's minus one.
 */
function spread(box: Box, bounds: Int32Array, direction: 1 | -1) {
	let { width, height } = box;
	let better = (a: number, b: number) => (direction === 1 ? a < b : a > b);
	for (let changed = true; changed;) {
		changed = false;
		for (let pass = 0; pass < 2; pass++) {
			for (let order = 0; order < width * height; order++) {
				let index = pass === 0 ? order : width * height - 1 - order;
				let x = index % width;
				let y = Math.floor(index / width);
				for (let { x: dx, y: dy } of STEPS) {
					let nx = x + dx;
					let ny = y + dy;
					if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
					let candidate = (bounds[ny * width + nx] ?? 0) + direction;
					if (better(candidate, bounds[index] ?? 0)) {
						bounds[index] = candidate;
						changed = true;
					}
				}
			}
		}
	}
}
