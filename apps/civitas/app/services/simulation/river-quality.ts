/**
 * River quality along the map's river, stretch by stretch from where it enters to the sea: what
 * outfalls discharge raises its oxygen demand, the current carries and breaks it down, and the
 * bed keeps what settles for years, so a cleaned-up city sees its river recover only slowly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { World } from "./world";

import { TERRAIN } from "./catalog";
import { isSea } from "./elevation";
import { rectEdgeNeighbors } from "./geometry";
import { sanitationModelled, sewerageOf } from "./sewerage";

/** Metres of river in one stretch, the unit its quality is kept and shown in. */
export const REACH_METRES = 500;

/** mg/L of oxygen demand in the river where it enters the map, with nothing of the city in it. */
export const BACKGROUND_BOD = 2;

/** Share of oxygen demand the river breaks down each day it carries it. */
export const BOD_DECAY_PER_DAY = 0.3;

/** Metres a day the current carries the water, about 0.3 m/s. */
export const RIVER_METRES_PER_DAY = 25_920;

/** Share of an outfall's load that settles on the bed of the stretch it reaches. */
export const SETTLING_SHARE = 0.2;

/** Days for half of what lies on the bed to leave it, half back into the water. */
export const BED_HALF_LIFE_DAYS = 3 * 365;

/** Share of what leaves the bed that returns to the water; the rest breaks down where it lies. */
export const BED_RELEASE_SHARE = 0.5;

/** Days for the water of a stretch to settle most of the way to what its loads make it. */
export const WATER_RESPONSE_DAYS = 7;

/** How a stretch of river reads, from what fish live in to what nobody goes near. */
export type RiverGrade = "good" | "fair" | "poor" | "foul";

/** The river's quality, kept from day to day in a game that simulates sanitation. */
export interface RiverQuality {
	/** mg/L of oxygen demand in each stretch's water, upstream first. */
	bod: number[];
	/** kg of oxygen demand lying on each stretch's bed. */
	bed: number[];
}

/** One stretch of the river: the columns of tiles it spans and how its water reads. */
export interface RiverReach {
	/** The first and last column, in tiles from the west edge. */
	from: number;
	to: number;
	bod: number;
	grade: RiverGrade;
}

/** The river's tiles, and the stretch each column falls in; no stretches when the map has none. */
interface RiverCourse {
	tiles: Point[];
	/** The westmost column the river reaches. */
	start: number;
	/** Columns of tiles in one stretch. */
	span: number;
	reaches: number;
}

/** The course of each world's river, kept while no tile has been written since. */
const COURSES = new WeakMap<World, { revision: number; course: RiverCourse }>();

/**
 * The river's tiles: water that is not sea and joins the map's south edge, where the river
 * enters, through other such water. It runs west to east, so columns order it downstream.
 */
export function riverCourse(world: World): RiverCourse {
	let cached = COURSES.get(world);
	if (cached !== undefined && cached.revision === world.revision) return cached.course;
	let { terrain } = world.layers;
	let river = (tile: Point) =>
		terrain.inBounds(tile) && terrain.get(tile) === TERRAIN.water && !isSea(world, tile);
	let seen = new Set<number>();
	let queue: Point[] = [];
	for (let x = 0; x < terrain.width; x++) {
		let tile = { x, y: terrain.height - 1 };
		if (!river(tile)) continue;
		seen.add(tile.y * terrain.width + x);
		queue.push(tile);
	}
	for (let head = 0; head < queue.length; head++) {
		let tile = queue[head];
		if (tile === undefined) break;
		for (let [dx, dy] of SIDES) {
			let next = { x: tile.x + dx, y: tile.y + dy };
			let key = next.y * terrain.width + next.x;
			if (seen.has(key) || !river(next)) continue;
			seen.add(key);
			queue.push(next);
		}
	}
	let start = Math.min(...queue.map((tile) => tile.x));
	let end = Math.max(...queue.map((tile) => tile.x));
	let span = Math.max(1, Math.round(REACH_METRES / world.data.config.tileSizeMeters));
	let reaches = queue.length === 0 ? 0 : Math.floor((end - start) / span) + 1;
	let course = { tiles: queue, start: queue.length === 0 ? 0 : start, span, reaches };
	COURSES.set(world, { revision: world.revision, course });
	return course;
}

/** The four sides of a tile. */
const SIDES = [
	[0, -1],
	[1, 0],
	[0, 1],
	[-1, 0],
] as const;

/**
 * The column of the river beside `rect`, the westmost when it borders several, which orders it
 * downstream against other things on the river; null for a rect not beside the river.
 */
export function riverColumnBeside(world: World, rect: Rect): number | null {
	let onRiver = riverTiles(world);
	let { width } = world.data.config;
	let columns = rectEdgeNeighbors(rect)
		.filter((tile) => onRiver.has(tile.y * width + tile.x))
		.map((tile) => tile.x);
	return columns.length === 0 ? null : Math.min(...columns);
}

/** The river's tiles as `y × width + x`, kept with the course they were read from. */
const RIVER_TILES = new WeakMap<RiverCourse, Set<number>>();

/** The river's tiles as `y × width + x`. */
function riverTiles(world: World): Set<number> {
	let course = riverCourse(world);
	let tiles = RIVER_TILES.get(course);
	if (tiles !== undefined) return tiles;
	let { width } = world.data.config;
	tiles = new Set(course.tiles.map((tile) => tile.y * width + tile.x));
	RIVER_TILES.set(course, tiles);
	return tiles;
}

/** How water with `bod` mg/L of oxygen demand reads. */
export function riverGrade(bod: number): RiverGrade {
	if (bod <= 3) return "good";
	if (bod <= 6) return "fair";
	if (bod <= 12) return "poor";
	return "foul";
}

/**
 * kg a day of oxygen demand each stretch receives from the city's outfalls on the river, split
 * evenly among a network's outfalls; an outfall on the sea adds nothing to the river.
 */
function outfallLoads(world: World, course: RiverCourse): number[] {
	let loads: number[] = Array.from({ length: course.reaches }, () => 0);
	for (let network of sewerageOf(world).networks) {
		if (network.outfalls.length === 0) continue;
		let share = network.loads.bod / network.outfalls.length;
		for (let id of network.outfalls) {
			let building = world.data.buildings[id];
			if (building === undefined) continue;
			let column = riverColumnBeside(world, building);
			if (column === null) continue;
			let reach = Math.floor((column - course.start) / course.span);
			loads[reach] = (loads[reach] ?? 0) + share;
		}
	}
	return loads;
}

/**
 * Moves the river one day on: each stretch takes the water from above it, what reaches it from
 * outfalls and what its bed gives back, the current breaks down part of what the city added on
 * the way, and the water moves a seventh of the way towards that, so an outfall shows in weeks.
 */
export function riverDay(world: World): void {
	if (!sanitationModelled(world)) {
		delete world.data.riverQuality;
		return;
	}
	let course = riverCourse(world);
	if (course.reaches === 0) {
		delete world.data.riverQuality;
		return;
	}
	let quality = sized(world.data.riverQuality, course.reaches);
	let loads = outfallLoads(world, course);
	let flow = Math.max(1, world.data.river.flow);
	let length = course.span * world.data.config.tileSizeMeters;
	let carried = Math.exp((-BOD_DECAY_PER_DAY * length) / RIVER_METRES_PER_DAY);
	let leaving = 1 - Math.exp(-Math.LN2 / BED_HALF_LIFE_DAYS);
	let settling = 1 - Math.exp(-1 / WATER_RESPONSE_DAYS);
	let water = BACKGROUND_BOD;
	for (let reach = 0; reach < course.reaches; reach++) {
		let load = loads[reach] ?? 0;
		let bed = quality.bed[reach] ?? 0;
		let left = bed * leaving;
		quality.bed[reach] = bed - left + load * SETTLING_SHARE;
		let reaching = load * (1 - SETTLING_SHARE) + left * BED_RELEASE_SHARE;
		water = BACKGROUND_BOD + (water - BACKGROUND_BOD + (1000 * reaching) / flow) * carried;
		let today = quality.bod[reach] ?? BACKGROUND_BOD;
		quality.bod[reach] = today + (water - today) * settling;
	}
	world.data.riverQuality = quality;
}

/** `quality` with one entry per stretch: kept where the river is unchanged, clean where new. */
function sized(quality: RiverQuality | undefined, reaches: number): RiverQuality {
	let bod = Array.from({ length: reaches }, (_, at) => quality?.bod[at] ?? BACKGROUND_BOD);
	let bed = Array.from({ length: reaches }, (_, at) => quality?.bed[at] ?? 0);
	return { bod, bed };
}

/**
 * Every stretch of the river with the columns it spans and how its water reads, upstream first,
 * for a map that colours the river by quality; empty without sanitation or a river.
 */
export function riverReaches(world: World): RiverReach[] {
	let quality = world.data.riverQuality;
	if (quality === undefined) return [];
	let course = riverCourse(world);
	return quality.bod.map((bod, at) => ({
		from: course.start + at * course.span,
		to: course.start + (at + 1) * course.span - 1,
		bod,
		grade: riverGrade(bod),
	}));
}
