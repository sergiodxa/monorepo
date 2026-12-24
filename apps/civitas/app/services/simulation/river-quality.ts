/**
 * River quality along the map's river, in 100 m stretches from where it enters to the sea: what
 * outfalls discharge mixes along it, the current carries and breaks it down, and the bed keeps
 * what settles for years, so the river changes gradually and recovers slowly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Canal } from "./canals";
import type { RiverQualityReport } from "./diagnostics";
import type { Point, Rect } from "./geometry";
import type { Building } from "./types";
import type { World } from "./world";

export { BACKGROUND_BOD } from "./river-basin";

import { stillBod, stillTiles } from "./canals";
import { TERRAIN } from "./catalog";
import { isSea } from "./elevation";
import { DRINKING_RISK, RIVERSIDE_RISK, SEWAGE_RISK } from "./exposure-care";
import { rectEdgeNeighbors } from "./geometry";
import { neighbourhoodAt } from "./neighbourhoods";
import {
	BACKGROUND_BOD,
	basinWorksCost,
	enteringBod,
	TREATED_BY_AGREEMENT,
	upstreamResidents,
	upstreamTreated,
} from "./river-basin";
import { sanitationModelled, sewerageOf, spilled } from "./sewerage";

/** Metres of river in one stretch, the unit its quality is kept in. */
export const REACH_METRES = 100;

/**
 * How a discharge spreads along the river, by stretch from the one it reaches: most of it there
 * and over the next few as it mixes across the channel, and a little upstream, which the
 * estuary's tide and the slow current carry back. Sums to one.
 */
export const MIXING: ReadonlyArray<readonly [offset: number, share: number]> = [
	[-2, 0.03],
	[-1, 0.07],
	[0, 0.3],
	[1, 0.22],
	[2, 0.15],
	[3, 0.1],
	[4, 0.07],
	[5, 0.06],
];

/**
 * The most one stretch's oxygen demand may stand above a neighbour's, as a ratio, so the river
 * passes through every grade between two stretches that read differently.
 */
export const NEIGHBOUR_RATIO = 1.6;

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
	/** kg of rubbish floating in each stretch or caught on its banks; absent before any. */
	rubbish?: number[];
}

/** One stretch of the river: the columns of tiles it spans and how its water reads. */
export interface RiverReach {
	/** The first and last column, in tiles from the west edge. */
	from: number;
	to: number;
	bod: number;
	grade: RiverGrade;
	/** kg of rubbish floating in it or caught on its banks. */
	rubbish: number;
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

/** Tiles of street or path between a park and the river within which it still counts as on the bank. */
export const PARK_BANK_TILES = 3;

/** mg/L at or below which a riverside park counts double, and above which it counts once. */
const PARK_RIVER_CLEAN = 3;
const PARK_RIVER_PLAIN = 6;

/**
 * How many times over a park counts for its neighbours: twice on the bank of a good river,
 * falling evenly to once by the worst of fair, and once anywhere else or without river quality.
 */
export function parkRiverFactor(world: World, park: Rect): number {
	if (world.data.riverQuality === undefined) return 1;
	for (let gap = 0; gap <= PARK_BANK_TILES; gap++) {
		let around = {
			x: park.x - gap,
			y: park.y - gap,
			width: park.width + 2 * gap,
			height: park.height + 2 * gap,
		};
		let bod = waterBodBeside(world, around);
		if (bod === null) continue;
		let clean = (PARK_RIVER_PLAIN - bod) / (PARK_RIVER_PLAIN - PARK_RIVER_CLEAN);
		return 1 + Math.max(0, Math.min(1, clean));
	}
	return 1;
}

/**
 * mg/L of the water beside `rect`: a still canal's when it borders one, else the river's at the
 * column it borders; null for a rect beside neither or a game without river quality.
 */
export function waterBodBeside(world: World, rect: Rect): number | null {
	let still = stillTiles(world);
	if (still.size > 0) {
		let { width } = world.data.config;
		for (let tile of rectEdgeNeighbors(rect)) {
			let canal = still.get(tile.y * width + tile.x);
			if (canal !== undefined) return stillBod(world, canal, mouthBod(world, tile)) ?? null;
		}
	}
	let column = riverColumnBeside(world, rect);
	return column === null ? null : riverBodAt(world, column);
}

/** mg/L of the open water a canal tile's water came from: the river at its column, or the sea's. */
function mouthBod(world: World, tile: Point): number {
	if (isSea(world, tile)) return BACKGROUND_BOD;
	return riverBodAt(world, tile.x) ?? BACKGROUND_BOD;
}

/**
 * The still canal water nearest the point within `reach` tiles, with its distance in tiles and
 * mg/L; null with none so near.
 */
function stillWaterNear(
	world: World,
	still: ReadonlyMap<number, Canal>,
	point: Point,
	reach: number,
): { distance: number; bod: number } | null {
	let { width } = world.data.config;
	let nearest: { distance: number; bod: number } | null = null;
	for (let [index, canal] of still) {
		let tile = { x: index % width, y: Math.floor(index / width) };
		let distance = Math.hypot(tile.x + 0.5 - point.x, tile.y + 0.5 - point.y);
		if (distance >= reach || (nearest !== null && distance >= nearest.distance)) continue;
		let bod = stillBod(world, canal, mouthBod(world, tile)) ?? BACKGROUND_BOD;
		nearest = { distance, bod };
	}
	return nearest;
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

/**
 * What treating river water to drinking standard costs against good water, by its mg/L, along a
 * line through these points: 1× while the river reads good, 1.15× at fair's worst, 1.4× at
 * poor's worst and 2× for foul water from 24 mg/L.
 */
export const TREATMENT_COST: ReadonlyArray<readonly [bod: number, factor: number]> = [
	[3, 1],
	[6, 1.15],
	[12, 1.4],
	[24, 2],
];

/** How much more treating water of `bod` mg/L costs than good water, from 1 to 2. */
export function treatmentFactor(bod: number): number {
	let [first] = TREATMENT_COST;
	if (first === undefined || bod <= first[0]) return 1;
	for (let at = 1; at < TREATMENT_COST.length; at++) {
		let [fromBod, from] = TREATMENT_COST[at - 1] ?? [0, 1];
		let [toBod, to] = TREATMENT_COST[at] ?? [0, 1];
		if (bod <= toBod) return from + ((to - from) * (bod - fromBod)) / (toBod - fromBod);
	}
	return TREATMENT_COST[TREATMENT_COST.length - 1]?.[1] ?? 2;
}

/**
 * What a water intake's running cost is multiplied by for treating the river water it draws, read
 * at the column it draws from; 1 for anything else, an intake off the river, or a game that keeps
 * no river quality.
 */
export function intakeTreatment(world: World, building: Building): number {
	if (world.content.buildings[building.type]?.waterSource !== "intake") return 1;
	let bod = waterBodBeside(world, building);
	return bod === null ? 1 : treatmentFactor(bod);
}

/** Metres from the river within which its water makes neighbours ill, fading to none there. */
export const RIVERSIDE_METRES = 300;

/** Mg/L from which a neighbour starts to fall ill from the river. */
const RIVERSIDE_FROM = 6;

/** Mg/L from which the river makes its neighbours as ill as it can: foul water. */
const RIVERSIDE_FULL = 12;

/**
 * The share of the river effect a bank takes for water of `bod` mg/L, along a line through these
 * points: half of it raises the bank while the river reads good, none at fair's worst, and all
 * of it lowers the bank once the river is foul, so the value passes every grade in between.
 */
export const RIVER_WORTH: ReadonlyArray<readonly [bod: number, worth: number]> = [
	[3, 0.5],
	[6, 0],
	[12, -1],
];

/** The share of the river effect a bank takes for water of `bod` mg/L: +0.5 good to −1 foul. */
export function riverWorth(bod: number): number {
	let [first] = RIVER_WORTH;
	if (first === undefined || bod <= first[0]) return first?.[1] ?? 0;
	for (let at = 1; at < RIVER_WORTH.length; at++) {
		let [fromBod, fromWorth] = RIVER_WORTH[at - 1] ?? [0, 0];
		let [toBod, toWorth] = RIVER_WORTH[at] ?? [0, 0];
		if (bod <= toBod)
			return fromWorth + ((toWorth - fromWorth) * (bod - fromBod)) / (toBod - fromBod);
	}
	return RIVER_WORTH[RIVER_WORTH.length - 1]?.[1] ?? -1;
}

/** What a dirty river does to the health of the people living beside it, for the month. */
export interface RiversideCare {
	/**
	 * Extra care need as a share of all residents' visits: each riverside resident's risk past
	 * what an overflowing cesspit at their door already causes.
	 */
	risk: number;
	/** Residents beside a poor or foul stretch without piped water, who drink from the river. */
	drinkers: number;
	/** The neighbourhood with the most of them, by name; "" for unnamed land. */
	worst: string;
	/**
	 * How residents feel about the river they live by, averaged over every resident: from +0.5
	 * when all live on the bank of a good river to −1 on a foul one; 0 with nobody by it.
	 */
	mood: number;
}

/**
 * The care a dirty river calls for among the people beside it. Each home's residents are weighted
 * by how foul the nearest water reads, none up to 6 mg/L and fully once foul, and how close they
 * live, fully at the bank and none at `RIVERSIDE_METRES`. Piped water caps them at `RIVERSIDE_RISK`;
 * the unpiped share drinks the water, up to `DRINKING_RISK`. An overflowing cesspit causes the same
 * illnesses, so a home counts only what the river adds past it. Their mood weighs them alike.
 */
export function riversideCare(world: World): RiversideCare {
	let none = { risk: 0, drinkers: 0, worst: "", mood: 0 };
	let course = riverCourse(world);
	if (world.data.riverQuality === undefined || course.tiles.length === 0) return none;
	let still = stillTiles(world);
	let spans = new Map<number, { top: number; bottom: number }>();
	let band = { top: Infinity, bottom: -Infinity };
	for (let tile of course.tiles) {
		let span = spans.get(tile.x) ?? { top: tile.y, bottom: tile.y };
		span.top = Math.min(span.top, tile.y);
		span.bottom = Math.max(span.bottom, tile.y);
		spans.set(tile.x, span);
		band = { top: Math.min(band.top, tile.y), bottom: Math.max(band.bottom, tile.y) };
	}
	let reach = RIVERSIDE_METRES / world.data.config.tileSizeMeters;
	let sewerage = sewerageOf(world).buildings;
	let residents = 0;
	let risk = 0;
	let drinkers = 0;
	let mood = 0;
	let byNeighbourhood = new Map<string, number>();
	for (let building of world.buildings()) {
		if (building.residents <= 0) continue;
		residents += building.residents;
		let x = building.x + building.width / 2;
		let y = building.y + building.height / 2;
		if (y < band.top - reach || y > band.bottom + reach) continue;
		let nearest = { distance: Infinity, column: 0 };
		for (let column = Math.ceil(x - reach); column <= x + reach; column++) {
			let span = spans.get(column);
			if (span === undefined) continue;
			let distance = Math.hypot(column - x, Math.max(0, span.top - y, y - span.bottom));
			if (distance < nearest.distance) nearest = { distance, column };
		}
		let stillNear = still.size === 0 ? null : stillWaterNear(world, still, { x, y }, reach);
		if (nearest.distance >= reach && stillNear === null) continue;
		let bod = riverBodAt(world, nearest.column) ?? BACKGROUND_BOD;
		if (stillNear !== null && stillNear.distance <= nearest.distance) {
			nearest = { distance: stillNear.distance, column: nearest.column };
			bod = stillNear.bod;
		}
		mood += building.residents * riverWorth(bod) * (1 - nearest.distance / reach);
		let foul = Math.max(0, Math.min(1, (bod - RIVERSIDE_FROM) / (RIVERSIDE_FULL - RIVERSIDE_FROM)));
		if (foul <= 0) continue;
		let unpiped = Math.max(0, Math.min(1, 1 - building.service.water));
		let exposure = foul * (1 - nearest.distance / reach);
		let fromRiver = exposure * (RIVERSIDE_RISK * (1 - unpiped) + DRINKING_RISK * unpiped);
		let drained = sewerage[building.id];
		let overflow = drained === undefined ? 0 : spilled(drained);
		risk += building.residents * Math.max(0, fromRiver - SEWAGE_RISK * overflow);
		let drinking = building.residents * unpiped;
		if (drinking <= 0) continue;
		drinkers += drinking;
		let id = neighbourhoodAt(world, building)?.id ?? "";
		byNeighbourhood.set(id, (byNeighbourhood.get(id) ?? 0) + drinking);
	}
	let worst = { id: "", people: 0 };
	for (let [id, people] of byNeighbourhood) {
		if (people > worst.people) worst = { id, people };
	}
	let name = world.data.neighbourhoods.find((each) => each.id === worst.id)?.name ?? "";
	let each = (total: number) => (residents > 0 ? total / residents : 0);
	return { risk: each(risk), drinkers, worst: name, mood: each(mood) };
}

/**
 * Today's river for a map and the cards of what draws from it: the gradient along it, and each
 * river intake's treatment factor with the grade of the water it draws; null without one.
 */
export function riverReport(world: World): RiverQualityReport | null {
	let profile = riverProfile(world);
	if (profile.bod.length === 0) return null;
	let intakes: RiverQualityReport["intakes"] = {};
	for (let building of world.buildings()) {
		if (world.content.buildings[building.type]?.waterSource !== "intake") continue;
		let bod = waterBodBeside(world, building);
		if (bod === null) continue;
		intakes[building.id] = { treatment: treatmentFactor(bod), grade: riverGrade(bod) };
	}
	let upstream = {
		bod: enteringBod(world),
		agreedBod: enteringBod(world, TREATED_BY_AGREEMENT),
		residents: Math.round(upstreamResidents(world)),
		treated: upstreamTreated(world),
		cost: basinWorksCost(world),
	};
	let report: RiverQualityReport = { profile, reaches: riverReaches(world), intakes, upstream };
	let canals = canalReport(world);
	if (canals.length > 0) report.canals = canals;
	return report;
}

/** Each canal for a map: its tiles, mouths and, for a still one, its water's mg/L and grade. */
function canalReport(world: World): NonNullable<RiverQualityReport["canals"]> {
	let { width } = world.data.config;
	return (world.data.canals ?? []).map((canal) => {
		let first = canal.tiles[0] ?? 0;
		let mouth = mouthBod(world, { x: first % width, y: Math.floor(first / width) });
		let bod = stillBod(world, canal, mouth);
		return { ...canal, bod, grade: bod === null ? null : riverGrade(bod) };
	});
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
	for (let outfall of outfallsOn(world, course)) spread(loads, outfall.reach, outfall.load);
	return loads;
}

/** One of the city's outfalls on the river: the stretch it reaches and its kg a day of demand. */
interface RiverOutfall {
	id: string;
	reach: number;
	load: number;
}

/** The city's outfalls on the river, each with its share of its network's load. */
function outfallsOn(world: World, course: RiverCourse): RiverOutfall[] {
	let outfalls: RiverOutfall[] = [];
	for (let network of sewerageOf(world).networks) {
		if (network.outfalls.length === 0) continue;
		let load = network.loads.bod / network.outfalls.length;
		for (let id of network.outfalls) {
			let building = world.data.buildings[id];
			if (building === undefined) continue;
			let column = riverColumnBeside(world, building);
			if (column === null) continue;
			outfalls.push({ id, reach: Math.floor((column - course.start) / course.span), load });
		}
	}
	return outfalls;
}

/**
 * Adds `amount` to `values` around stretch `at` as `MIXING` spreads it, giving the share that
 * would fall beyond either end of the river to the stretches that remain.
 */
function spread(values: number[], at: number, amount: number) {
	let inside = MIXING.filter(([offset]) => at + offset >= 0 && at + offset < values.length);
	let total = inside.reduce((sum, [, share]) => sum + share, 0);
	for (let [offset, share] of inside) {
		values[at + offset] = (values[at + offset] ?? 0) + (amount * share) / total;
	}
}

/**
 * `values` with no stretch more than `NEIGHBOUR_RATIO` above either neighbour: a stretch next
 * to a dirtier one takes on part of its dirt, as mixing at their meeting carries it across.
 */
function graded(values: number[]): number[] {
	let result = [...values];
	for (let at = result.length - 2; at >= 0; at--) {
		result[at] = Math.max(result[at] ?? 0, (result[at + 1] ?? 0) / NEIGHBOUR_RATIO);
	}
	for (let at = 1; at < result.length; at++) {
		result[at] = Math.max(result[at] ?? 0, (result[at - 1] ?? 0) / NEIGHBOUR_RATIO);
	}
	return result;
}

/**
 * Moves the river one day on: each stretch takes the water from above it, what reaches it from
 * outfalls and what its bed gives back, the current breaks down part of what the city added on
 * the way, works on its banks take out their share, and the water moves a seventh of the way
 * towards that, so an outfall shows in weeks. Dredges due today lift their stretches' beds first.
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
	finishDredging(world, quality);
	let loads = outfallLoads(world, course);
	let target = steadyWater(world, course, quality.bed, loads);
	let settling = 1 - Math.exp(-1 / WATER_RESPONSE_DAYS);
	quality.bed = quality.bed.map((bed, reach) => {
		return bed * (1 - BED_LEAVING) + (loads[reach] ?? 0) * SETTLING_SHARE;
	});
	let moved = quality.bod.map((today, at) => today + ((target[at] ?? today) - today) * settling);
	quality.bod = graded(moved);
	world.data.riverQuality = quality;
}

/** Share of a stretch's bed a dredge lifts out. */
export const DREDGE_SHARE = 0.8;

/** Days a dredge takes from its order until the bed is lifted. */
export const DREDGE_DAYS = 90;

/** What dredging one stretch costs: about 1,200 m³ of sludge at $30, hauled and disposed of. */
export const DREDGE_COST_PER_REACH = 36_000;

/** The most stretches one dredging order covers, a kilometre of river. */
export const DREDGE_MAX_REACHES = 10;

/** Lifts the beds of the stretches whose dredges are done, and forgets those dredges. */
function finishDredging(world: World, quality: RiverQuality) {
	let dredging = world.data.riverDredging;
	if (dredging === undefined) return;
	let waiting = dredging.filter((dredge) => dredge.done > world.data.time);
	for (let dredge of dredging) {
		if (dredge.done > world.data.time) continue;
		for (let reach = dredge.from; reach <= dredge.to; reach++) {
			let bed = quality.bed[reach];
			if (bed !== undefined) quality.bed[reach] = bed * (1 - DREDGE_SHARE);
		}
	}
	if (waiting.length === dredging.length) return;
	if (waiting.length > 0) world.data.riverDredging = waiting;
	else delete world.data.riverDredging;
	reportDredging(world);
}

/** A dredge under way as a map shows it: its stretches, the columns they span and when done. */
export interface DredgeUnderWay {
	from: number;
	to: number;
	done: number;
	columns: { from: number; to: number };
}

/** Every dredge under way, with the columns each spans; empty when none is. */
export function dredgesUnderWay(world: World): DredgeUnderWay[] {
	let course = riverCourse(world);
	return (world.data.riverDredging ?? []).map((dredge) => ({
		...dredge,
		columns: {
			from: course.start + dredge.from * course.span,
			to: course.start + (dredge.to + 1) * course.span - 1,
		},
	}));
}

/** Tells the world's mirrors which dredges are under way, after one is ordered or done. */
export function reportDredging(world: World): void {
	world.changes.push({ type: "river-dredging", dredges: dredgesUnderWay(world) });
}

/**
 * The share of the oxygen demand the city added that each stretch lets through after the works
 * on its banks: an operating work takes its share out over its stretches, scaled by how much of
 * its power it gets, and works acting on one stretch compound.
 */
function cleaningFactors(world: World, course: RiverCourse): number[] {
	let kept: number[] = Array.from({ length: course.reaches }, () => 1);
	for (let building of world.buildings()) {
		let cleaning = world.content.buildings[building.type]?.riverCleaning;
		if (cleaning === undefined || building.status !== "operating") continue;
		let column = riverColumnBeside(world, building);
		if (column === null) continue;
		let powered = world.content.buildings[building.type]?.capabilities.electricityDemand
			? building.service.electricity
			: 1;
		let first = Math.floor((column - course.start) / course.span);
		for (let reach = first; reach < first + cleaning.reaches; reach++) {
			let share = kept[reach];
			if (share !== undefined) kept[reach] = share * (1 - cleaning.removes * powered);
		}
	}
	return kept;
}

/**
 * The stretches between columns `from` and `to`, upstream first and at most `DREDGE_MAX_REACHES`
 * from the first, with what lies on their beds; null where the game keeps no river quality.
 */
export function dredgeSpan(
	world: World,
	from: number,
	to: number,
): { from: number; to: number; bed: number } | null {
	let quality = world.data.riverQuality;
	let course = riverCourse(world);
	if (quality === undefined || course.reaches === 0) return null;
	let reachOf = (column: number) =>
		Math.max(0, Math.min(course.reaches - 1, Math.floor((column - course.start) / course.span)));
	let first = reachOf(Math.min(from, to));
	let last = Math.min(reachOf(Math.max(from, to)), first + DREDGE_MAX_REACHES - 1);
	let bed = 0;
	for (let reach = first; reach <= last; reach++) bed += quality.bed[reach] ?? 0;
	return { from: first, to: last, bed };
}

/** Share of what lies on a bed that leaves it each day. */
const BED_LEAVING = 1 - Math.exp(-Math.LN2 / BED_HALF_LIFE_DAYS);

/**
 * mg/L each stretch's water settles towards with `beds` on its stretches and `loads` reaching
 * them, after the current and the works on its banks, graded so neighbours blend.
 */
function steadyWater(
	world: World,
	course: RiverCourse,
	beds: ReadonlyArray<number>,
	loads: ReadonlyArray<number>,
): number[] {
	let kept = cleaningFactors(world, course);
	let flow = Math.max(1, world.data.river.flow);
	let length = course.span * world.data.config.tileSizeMeters;
	let carried = Math.exp((-BOD_DECAY_PER_DAY * length) / RIVER_METRES_PER_DAY);
	let water = enteringBod(world);
	let steady: number[] = [];
	for (let reach = 0; reach < course.reaches; reach++) {
		let left = (beds[reach] ?? 0) * BED_LEAVING;
		let reaching = (loads[reach] ?? 0) * (1 - SETTLING_SHARE) + left * BED_RELEASE_SHARE;
		water = BACKGROUND_BOD + (water - BACKGROUND_BOD + (1000 * reaching) / flow) * carried;
		water = BACKGROUND_BOD + (water - BACKGROUND_BOD) * (kept[reach] ?? 1);
		steady.push(water);
	}
	return graded(steady);
}

/** Years within which a bed that fills back half of what a dredge lifts counts as fouling again. */
export const REFOUL_WARNING_YEARS = 5;

/** What a dredge would do, shown before paying for it. */
export interface DredgeOutlook {
	/** The first and last stretch, upstream first, and the columns they span. */
	from: number;
	to: number;
	columns: { from: number; to: number };
	/** Dollars, paid at once. */
	cost: number;
	days: number;
	/** kg of oxygen demand the dredge lifts off the beds. */
	lifted: number;
	/** Every stretch from the first to a few below the last, as it reads now and once settled. */
	reaches: Array<{ reach: number; now: number; after: number; grade: RiverGrade }>;
	/**
	 * When the city's outfalls would put back half of what was lifted within
	 * `REFOUL_WARNING_YEARS`: in how many years, and the outfall adding most and its neighbourhood.
	 */
	refouls: { years: number; outfall: string; neighbourhood: string } | null;
}

/**
 * What dredging the stretches between columns `from` and `to` costs and changes, before it is
 * ordered: each stretch's water now and once the lifted bed stops giving its demand back, and
 * whether outfalls still discharging there would foul the bed again soon. Null without a river.
 */
export function dredgeOutlook(world: World, from: number, to: number): DredgeOutlook | null {
	let span = dredgeSpan(world, from, to);
	let quality = world.data.riverQuality;
	if (span === null || quality === undefined) return null;
	let course = riverCourse(world);
	let loads = outfallLoads(world, course);
	let inSpan = (reach: number) => reach >= span.from && reach <= span.to;
	let dredged = quality.bed.map((bed, reach) => (inSpan(reach) ? bed * (1 - DREDGE_SHARE) : bed));
	let before = steadyWater(world, course, quality.bed, loads);
	let after = steadyWater(world, course, dredged, loads);
	let last = Math.min(course.reaches - 1, span.to + MIXING.length);
	let reaches: DredgeOutlook["reaches"] = [];
	for (let reach = span.from; reach <= last; reach++) {
		let now = quality.bod[reach] ?? BACKGROUND_BOD;
		let settled = Math.max(BACKGROUND_BOD, now + (after[reach] ?? 0) - (before[reach] ?? 0));
		reaches.push({ reach, now, after: settled, grade: riverGrade(settled) });
	}
	let lifted = span.bed * DREDGE_SHARE;
	return {
		from: span.from,
		to: span.to,
		columns: {
			from: course.start + span.from * course.span,
			to: course.start + (span.to + 1) * course.span - 1,
		},
		cost: (span.to - span.from + 1) * DREDGE_COST_PER_REACH,
		days: DREDGE_DAYS,
		lifted,
		reaches,
		refouls: refouling(world, course, span, lifted),
	};
}

/**
 * Years until the outfalls reaching a dredged span put back half of what the dredge lifts, with
 * the outfall adding most; null when that takes longer than `REFOUL_WARNING_YEARS` or never comes,
 * as when the outfalls' steady bed stays below the dredged one.
 */
function refouling(
	world: World,
	course: RiverCourse,
	span: { from: number; to: number; bed: number },
	lifted: number,
): DredgeOutlook["refouls"] {
	if (lifted <= 0) return null;
	let worst: { id: string; settles: number } = { id: "", settles: 0 };
	let settles = 0;
	for (let outfall of outfallsOn(world, course)) {
		let share = Array.from({ length: course.reaches }, () => 0);
		spread(share, outfall.reach, outfall.load * SETTLING_SHARE);
		let here = share.slice(span.from, span.to + 1).reduce((sum, value) => sum + value, 0);
		settles += here;
		if (here > worst.settles) worst = { id: outfall.id, settles: here };
	}
	let lasting = settles / BED_LEAVING;
	let start = span.bed - lifted;
	let target = start + lifted / 2;
	if (lasting <= target) return null;
	let days = -Math.log((lasting - target) / (lasting - start)) / -Math.log(1 - BED_LEAVING);
	let years = days / 365;
	if (years > REFOUL_WARNING_YEARS) return null;
	let building = world.data.buildings[worst.id];
	let neighbourhood = building === undefined ? null : neighbourhoodAt(world, building);
	return { years, outfall: worst.id, neighbourhood: neighbourhood?.name ?? "" };
}

/**
 * Where outfalls keep fouling stretches being dredged or cleaned: the worst grade they alone hold
 * that water to, with clean beds and the river coming in clean, and the neighbourhood of the
 * largest outfall reaching it; null while it stays fair or better, or nothing is being cleaned.
 */
export function cleaningFouled(world: World): { grade: "poor" | "foul"; worst: string } | null {
	let quality = world.data.riverQuality;
	let course = riverCourse(world);
	if (quality === undefined || course.reaches === 0) return null;
	let cleaned = cleanedStretches(world, course);
	if (cleaned.size === 0) return null;
	let outfalls = outfallsOn(world, course);
	let loads = outfallLoads(world, course);
	let clean = quality.bed.map(() => 0);
	let fouled = steadyWater(world, course, clean, loads);
	let untouched = steadyWater(world, course, clean, clean);
	let added = (reach: number) => (fouled[reach] ?? 0) - (untouched[reach] ?? 0);
	let worst = BACKGROUND_BOD + Math.max(...[...cleaned].map(added));
	let grade = riverGrade(worst);
	if (grade !== "poor" && grade !== "foul") return null;
	let last = Math.max(...cleaned) + 2;
	let named = { id: "", load: 0 };
	for (let outfall of outfalls) {
		if (outfall.reach <= last && outfall.load > named.load) named = outfall;
	}
	let building = world.data.buildings[named.id];
	let neighbourhood = building === undefined ? null : neighbourhoodAt(world, building);
	return { grade, worst: neighbourhood?.name ?? "" };
}

/** The stretches being dredged and those an operating river work cleans. */
function cleanedStretches(world: World, course: RiverCourse): Set<number> {
	let cleaned = new Set<number>();
	for (let dredge of world.data.riverDredging ?? []) {
		for (let reach = dredge.from; reach <= dredge.to; reach++) cleaned.add(reach);
	}
	for (let building of world.buildings()) {
		let cleaning = world.content.buildings[building.type]?.riverCleaning;
		if (cleaning === undefined || building.status !== "operating") continue;
		let column = riverColumnBeside(world, building);
		if (column === null) continue;
		let first = Math.floor((column - course.start) / course.span);
		for (let reach = first; reach < Math.min(course.reaches, first + cleaning.reaches); reach++) {
			cleaned.add(reach);
		}
	}
	return cleaned;
}

/** `quality` with one entry per stretch: kept where the river is unchanged, clean where new. */
function sized(quality: RiverQuality | undefined, reaches: number): RiverQuality {
	let bod = Array.from({ length: reaches }, (_, at) => quality?.bod[at] ?? BACKGROUND_BOD);
	let bed = Array.from({ length: reaches }, (_, at) => quality?.bed[at] ?? 0);
	let kept = quality?.rubbish;
	if (kept === undefined) return { bod, bed };
	return { bod, bed, rubbish: Array.from({ length: reaches }, (_, at) => kept[at] ?? 0) };
}

/**
 * mg/L of oxygen demand in the river at column `x`, read along a line between the middles of the
 * stretches either side, so it changes smoothly along the river; null where no river runs or
 * the game keeps no river quality. Every effect of the river's quality on its banks reads this.
 */
export function riverBodAt(world: World, x: number): number | null {
	let quality = world.data.riverQuality;
	if (quality === undefined || quality.bod.length === 0) return null;
	let course = riverCourse(world);
	let position = (x - course.start) / course.span - 0.5;
	let last = quality.bod.length - 1;
	let below = Math.max(0, Math.min(last, Math.floor(position)));
	let above = Math.min(last, below + 1);
	let along = Math.max(0, Math.min(1, position - below));
	let from = quality.bod[below] ?? BACKGROUND_BOD;
	let to = quality.bod[above] ?? BACKGROUND_BOD;
	return from + (to - from) * along;
}

/**
 * mg/L of oxygen demand at every column the river spans, westmost first from `start`, for a
 * map that draws the river as a gradient; no values without sanitation or a river.
 */
export function riverProfile(world: World): { start: number; bod: number[] } {
	let course = riverCourse(world);
	if (world.data.riverQuality === undefined || course.reaches === 0) {
		return { start: course.start, bod: [] };
	}
	let columns = course.reaches * course.span;
	let bod = Array.from(
		{ length: columns },
		(_, at) => riverBodAt(world, course.start + at) ?? BACKGROUND_BOD,
	);
	return { start: course.start, bod };
}

/**
 * Every stretch of the river with the columns it spans and how its water reads, upstream first;
 * a map draws the gradient from `riverProfile`.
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
		rubbish: quality.rubbish?.[at] ?? 0,
	}));
}
