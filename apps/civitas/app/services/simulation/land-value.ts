/**
 * Land value: what a place is worth for homes, commerce or industry, from its access to the
 * city's jobs times what lies nearby. Nearby effects are stamped on a 40 m grid and updated only
 * where their sources change, so a read costs the same on any map size. Never saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Zone } from "./catalog";
import type { Point, Rect } from "./geometry";
import type { Pollution, SourceKind } from "./pollution";
import type { PavementState } from "./reliability";
import type { RoadGraph, RoadSegment } from "./road-graph";
import type { World } from "./world";

import { busSkims, cheaperMinutes, weekCarPerKm } from "./buses";
import { YEAR } from "./calendar";
import { ROAD, TERRAIN, ZONE } from "./catalog";
import { AIR_CELL_TILES } from "./environment";
import { compareIds } from "./graph";
import { exposureInCell, PM25_BACKGROUND, pollutionOf, SOURCE_KINDS } from "./pollution";
import { pavementState } from "./reliability";
import { riverBodAt, riverCourse } from "./river-quality";
import { rubbishAt, rubbishShare } from "./river-rubbish";
import { pavementCondition } from "./road-wear";
import { wasteCollected } from "./waste";
import { districtOf, districtRect, travelSkims } from "./zones";

/** What a place is valued for. Mixed-use land averages homes and commerce. */
export type LandUse = "homes" | "commerce" | "industry";

/** The kinds of thing nearby that raise or lower land value. */
export type LandEffectKind =
	| "park"
	| "school-or-clinic"
	| "water-edge"
	| "busy-street"
	| "noise"
	| "air"
	| "highway-access"
	| "flooded"
	| "potholes"
	| "dump"
	| "landfill"
	| "dirty"
	| "river"
	| "overflow"
	| "lagoons";

/**
 * How much one kind of source raises (positive) or lowers (negative) each use's value at the
 * source itself, fading linearly to nothing at `reach` metres.
 */
export interface LandEffect {
	homes: number;
	commerce: number;
	industry: number;
	reach: number;
}

/** Share of its effect a full landfill or dump keeps on land value once it takes no more. */
const CLOSED_SITE_STRENGTH = 0.5;

/** How much of uncollected waste's toll on land value a fully littered street takes. */
export const LITTER_LAND_SHARE = 1 / 3;

/**
 * Each district's dirt as land value feels it: uncollected waste, or litter at a third of its
 * weight where that is worse, so a street both littered and buried counts once.
 */
function streetDirt(world: World): Map<string, number> {
	let dirt = new Map<string, number>();
	if (wasteCollected(world)) {
		for (let [district, value] of Object.entries(world.data.waste?.dirt ?? {})) {
			dirt.set(district, value);
		}
	}
	for (let [district, value] of Object.entries(world.data.litter?.dirt ?? {})) {
		dirt.set(district, Math.max(dirt.get(district) ?? 0, value * LITTER_LAND_SHARE));
	}
	return dirt;
}

/** Steps a district's dirt is rounded to before it lowers land value, so a day's drift restamps nothing. */
const DIRT_STEPS = 10;

/** The effects table, sized to what the decision record sets out. */
export const LAND_VALUE_EFFECTS: Readonly<Record<LandEffectKind, LandEffect>> = {
	park: { homes: 0.15, commerce: 0.05, industry: 0, reach: 300 },
	"school-or-clinic": { homes: 0.08, commerce: 0, industry: 0, reach: 800 },
	"water-edge": { homes: 0.12, commerce: 0.08, industry: 0, reach: 150 },
	"busy-street": { homes: 0, commerce: 0.1, industry: 0, reach: 30 },
	noise: { homes: -0.15, commerce: -0.05, industry: 0, reach: 0 },
	air: { homes: -0.2, commerce: -0.07, industry: 0, reach: 0 },
	"highway-access": { homes: 0, commerce: 0.05, industry: 0.15, reach: 1_000 },
	flooded: { homes: -0.2, commerce: -0.15, industry: -0.1, reach: 20 },
	potholes: { homes: -0.05, commerce: -0.05, industry: -0.05, reach: 30 },
	dump: { homes: -0.2, commerce: -0.1, industry: 0, reach: 2_000 },
	landfill: { homes: -0.1, commerce: -0.05, industry: 0, reach: 3_000 },
	dirty: { homes: -0.15, commerce: -0.15, industry: 0, reach: 100 },
	river: { homes: 0.1, commerce: 0.1, industry: 0, reach: 300 },
	overflow: { homes: -0.1, commerce: -0.1, industry: 0, reach: 40 },
	lagoons: { homes: -0.15, commerce: -0.05, industry: 0, reach: 500 },
};

/**
 * The share of the river effect a bank takes for water of `bod` mg/L, along a line through these
 * points: half of it raises the bank while the river reads good, none at fair's worst, and all
 * of it lowers the bank once the river is foul, so the value passes every grade in between.
 */
const RIVER_WORTH: ReadonlyArray<readonly [bod: number, worth: number]> = [
	[3, 0.5],
	[6, 0],
	[12, -1],
];

/** Mg/L at which the river still gives its banks their whole water's-edge value, and none. */
const RIVER_EDGE_CLEAN = 3;
const RIVER_EDGE_FOUL = 12;

/**
 * The share of the water's-edge value a river bank keeps for water of `bod` mg/L: all of it while
 * the river reads good, falling evenly to none once it is foul.
 */
export function riverEdgeShare(bod: number): number {
	let share = (RIVER_EDGE_FOUL - bod) / (RIVER_EDGE_FOUL - RIVER_EDGE_CLEAN);
	return Math.max(0, Math.min(1, share));
}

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

/** The share of the river effect banks strewn with rubbish lose, half of what a foul river costs. */
const RUBBISH_WORTH = 0.5;

/** Tiles along each side of a grid cell, the same cells the air and noise fields use. */
export const CELL_TILES = AIR_CELL_TILES;

/** dB(A) at which noise starts to cost a place value, and the level where it costs it all. */
const QUIET_DB = 55;
const LOUD_DB = 70;

/** µg/m³ of PM2.5 over the regional background at which air costs a place its full effect. */
const DIRTY_PM25 = 15;

/** The most nearby effects can add: value at most doubles. */
const MAX_RAISE = 1;

/** The most nearby effects can take: value keeps at least 30%. */
const MAX_LOWER = 0.7;

/** Minutes of travel over which a job's pull on land value falls to 1/e. */
const ACCESS_MINUTES = 15;

/** Base share at 1,000 jobs within reach, and how it grows: slower than the job count. */
const BASE_SHARE = 0.05;
const BASE_JOBS = 1_000;
const BASE_EXPONENT = 0.35;

/** Peak-hour flow, in car units an hour, at which a street counts as fully busy. */
const BUSY_FLOW = 600;

/** Years a flood stays on a place's record. */
const FLOOD_MEMORY_YEARS = 10;

/** The m² of floor a typical home has, to turn a share of rent into a rent per home. */
export const HOME_AREA = 62;

/** One thing nearby, as it was found this minute, before it is stamped. */
interface Found {
	kind: LandEffectKind;
	/** The building, road segment or flood that makes it. */
	source?: string;
	strength: number;
	tiles: () => Iterable<Point>;
}

/**
 * One thing nearby, as it was stamped: the cells its tiles lie in and their bounds, from which
 * what it adds to any cell is worked out again whenever it is needed.
 */
interface Source {
	kind: LandEffectKind;
	source?: string;
	strength: number;
	homes: Int32Array;
	top: number;
	bottom: number;
	left: number;
	right: number;
}

/**
 * The step every stamped amount is rounded to. Sums of such amounts are exact in a float64, so a
 * source taken away subtracts exactly what it added and the grid never drifts from a fresh one;
 * each amount moves by at most half a step, about 5e-10.
 */
const STAMP_STEP = 2 ** -30;

/** What one effect adds to or takes from a place. */
export interface LandValueEffect {
	kind: LandEffectKind;
	source?: string;
	/** The share it adds (positive) or takes (negative) before the caps. */
	amount: number;
}

/** A place's land value and how it is made. */
export interface LandValue {
	/** The share access to jobs adds to the city's rent. */
	base: number;
	/** The capped share nearby effects add, 0 to 1. */
	raise: number;
	/** The capped share nearby effects take, 0 to 0.7. */
	lower: number;
	/** `base × (1 + raise) × (1 − lower)`: the share added to rent for being here. */
	value: number;
	/** The monthly location rent per m² of floor, in currency units. */
	perSquareMeter: number;
	/** Every effect reaching this place, largest first. */
	effects: LandValueEffect[];
}

/** A use's land value on every cell, for an overlay. */
export interface LandValueMap {
	use: LandUse;
	/** Tiles along each side of a cell. */
	cell: number;
	columns: number;
	rows: number;
	/** `value` per cell, row by row. */
	values: Float32Array;
}

/** The uses in the order grids store them. */
const USES: ReadonlyArray<LandUse> = ["homes", "commerce", "industry"];

/** The grid kept for one world. */
interface Grid {
	/** The minute and world revision it was brought up to. */
	readAt: string;
	/** The minute the simulation's rents last brought it up to date. */
	tickAt: number;
	columns: number;
	rows: number;
	raise: Float64Array;
	lower: Float64Array;
	sources: Map<string, Source>;
	water: { revision: number; distance: Float32Array; river: Float32Array };
	shares: number[];
	/** The minute, world revision and workforce revision `shares` were derived at. */
	sharesAt: string;
	pollution: Pollution | null;
	/** Scratch for stamping: each cell's nearest reach offset to the source, −1 between stamps. */
	nearest: Int32Array;
	/** Scratch for stamping: the cells the source being stamped reaches. */
	touched: Int32Array;
	/** What the road segments last listed, for a refresh that skips the ones that held still. */
	segments: SegmentSources | null;
}

/**
 * The sources road segments last listed, valid while the road graph is the one they were
 * traced from: a segment of the same graph keeps its tiles and road kind, so only its traffic
 * band and pavement state can change its sources.
 */
interface SegmentSources {
	network: RoadGraph;
	/** The building and flood source keys of the last refresh. */
	fixed: Set<string>;
	segments: Map<string, SegmentState>;
}

/** One segment's sources as last listed, and the readings they were listed at. */
interface SegmentState {
	/** Its traffic band, or −1 for a highway or freeway, whose sources ignore traffic. */
	busy: number;
	pavement: PavementState;
	keys: string[];
}

const GRIDS = new WeakMap<World, Grid>();

/** A place's land value for `use`, with every effect that reaches it. */
export function landValueAt(world: World, point: Point, use: LandUse): LandValue {
	let grid = current(world);
	let cell = cellIndex(grid, point);
	let base = grid.shares[districtOf(world, point)] ?? 0;
	let effects: LandValueEffect[] = [];
	let column = USES.indexOf(use);
	for (let source of grid.sources.values()) {
		let amount = amountAt(grid, source, cell, column);
		if (amount === 0) continue;
		effects.push({
			kind: source.kind,
			...(source.source === undefined ? {} : { source: source.source }),
			amount,
		});
	}
	let water = waterAmount(world, grid, cell, use);
	if (water !== 0) effects.push({ kind: "water-edge", amount: water });
	let river = riverAmount(world, grid, cell, use);
	if (river !== 0) effects.push({ kind: "river", amount: river });
	let nuisance = nuisances(grid, cell, use);
	if (nuisance.noise !== 0) {
		effects.push({ kind: "noise", source: loudest(grid, cell, "noise"), amount: nuisance.noise });
	}
	if (nuisance.air !== 0) {
		effects.push({ kind: "air", source: loudest(grid, cell, "pm25"), amount: nuisance.air });
	}
	effects.sort(
		(a, b) => Math.abs(b.amount) - Math.abs(a.amount) || compareIds(effectId(a), effectId(b)),
	);
	let { raise, lower } = capped(world, grid, cell, use);
	let value = base * (1 + raise) * (1 - lower);
	let perSquareMeter = value * world.data.config.prices.rentPerSquareMeter;
	return { base, raise, lower, value, perSquareMeter, effects };
}

/** An effect's kind and maker, so equal effects list alike in a loaded game and a running one. */
function effectId(effect: LandValueEffect): string {
	return `${effect.kind}|${effect.source ?? ""}`;
}

/** A use's land value on every cell, for the overlay. */
export function landValueMap(world: World, use: LandUse): LandValueMap {
	let grid = current(world);
	let values = new Float32Array(grid.columns * grid.rows);
	let chunk = world.layers.transport.chunkSize;
	let districtColumns = Math.ceil(world.data.config.width / chunk);
	for (let row = 0; row < grid.rows; row++) {
		for (let column = 0; column < grid.columns; column++) {
			let cell = row * grid.columns + column;
			let x = column * CELL_TILES;
			let y = row * CELL_TILES;
			let district = Math.floor(y / chunk) * districtColumns + Math.floor(x / chunk);
			let { raise, lower } = capped(world, grid, cell, use);
			values[cell] = (grid.shares[district] ?? 0) * (1 + raise) * (1 - lower);
		}
	}
	return { use, cell: CELL_TILES, columns: grid.columns, rows: grid.rows, values };
}

/**
 * The monthly location rent a home on `rect` commands, in currency units: land value for the
 * zone's use at the lot's centre times the rent of a typical home, at this minute's prices.
 */
export function locationRent(world: World, rect: Rect, zone: Zone): number {
	let centre = {
		x: rect.x + Math.floor(rect.width / 2),
		y: rect.y + Math.floor(rect.height / 2),
	};
	let rent = world.data.config.prices.rentPerSquareMeter * HOME_AREA;
	let grid = ofTick(world);
	if (zone === ZONE.mixed) {
		let homes = valueOf(world, grid, centre, "homes");
		let commerce = valueOf(world, grid, centre, "commerce");
		return ((homes + commerce) / 2) * rent;
	}
	return valueOf(world, grid, centre, useOf(zone)) * rent;
}

/** The value share at a point, without the list of effects. */
function valueOf(world: World, grid: Grid, point: Point, use: LandUse): number {
	let base = grid.shares[districtOf(world, point)] ?? 0;
	let { raise, lower } = capped(world, grid, cellIndex(grid, point), use);
	return base * (1 + raise) * (1 - lower);
}

/**
 * The monthly rent a m² of dwelling in `building` asks: the city's rent level raised by the
 * land value for homes where it stands and by the scarcity of vacant homes at the last census,
 * so a home near jobs and parks costs more than one by a factory, and more again when none is free.
 */
export function dwellingRentPerSquareMeter(world: World, building: Rect): number {
	let centre = {
		x: building.x + Math.floor(building.width / 2),
		y: building.y + Math.floor(building.height / 2),
	};
	let value = valueOf(world, ofTick(world), centre, "homes");
	let scarcity = world.data.stats.housing?.scarcity ?? 1;
	return world.data.config.prices.rentPerSquareMeter * (1 + value) * scarcity;
}

/** The use a zone's land is valued for. */
function useOf(zone: Zone): LandUse {
	if (zone === ZONE.commercial) return "commerce";
	if (zone === ZONE.industrial) return "industry";
	return "homes";
}

/** The raise and lower at a cell for `use`, each saturating toward its cap. */
function capped(
	world: World,
	grid: Grid,
	cell: number,
	use: LandUse,
): { raise: number; lower: number } {
	let column = USES.indexOf(use);
	let river = riverAmount(world, grid, cell, use);
	let raises =
		(grid.raise[cell * 3 + column] ?? 0) + waterAmount(world, grid, cell, use) + Math.max(0, river);
	let nuisance = nuisances(grid, cell, use);
	let lowers =
		(grid.lower[cell * 3 + column] ?? 0) - nuisance.noise - nuisance.air - Math.min(0, river);
	return {
		raise: MAX_RAISE * (1 - Math.exp(-raises / MAX_RAISE)),
		lower: MAX_LOWER * (1 - Math.exp(-lowers / MAX_LOWER)),
	};
}

/**
 * What noise and air take from a cell for `use`, negative or zero, read from the city's emission
 * fields: noise from 55 to 70 dB(A), PM2.5 up to 15 µg/m³ over the regional background.
 */
function nuisances(grid: Grid, cell: number, use: LandUse): { noise: number; air: number } {
	if (grid.pollution === null) return { noise: 0, air: 0 };
	let exposure = exposureInCell(grid.pollution, cellPoint(grid, cell));
	let loud = Math.min(1, Math.max(0, (exposure.noise - QUIET_DB) / (LOUD_DB - QUIET_DB)));
	let dirty = Math.min(1, Math.max(0, (exposure.pm25 - PM25_BACKGROUND) / DIRTY_PM25));
	return {
		noise: LAND_VALUE_EFFECTS.noise[use] * loud,
		air: LAND_VALUE_EFFECTS.air[use] * dirty,
	};
}

/** Which kind of source, traffic, industry or other, adds the most of `field` in a cell. */
function loudest(grid: Grid, cell: number, field: "noise" | "pm25"): SourceKind {
	let point = cellPoint(grid, cell);
	let best: SourceKind = "traffic";
	let most = -Infinity;
	for (let kind of SOURCE_KINDS) {
		let amount = grid.pollution?.sources[kind][field].get(point.x, point.y) ?? 0;
		if (amount > most) {
			most = amount;
			best = kind;
		}
	}
	return best;
}

/** A cell index as the column and row the emission fields address it by. */
function cellPoint(grid: Grid, cell: number): Point {
	return { x: cell % grid.columns, y: Math.floor(cell / grid.columns) };
}

/**
 * What being near water adds to a cell for `use`, from the distance field: where the nearest
 * water is the river, only the share `riverEdgeShare` keeps for its water at that column.
 */
function waterAmount(world: World, grid: Grid, cell: number, use: LandUse): number {
	let effect = LAND_VALUE_EFFECTS["water-edge"];
	let distance = grid.water.distance[cell] ?? Infinity;
	let near = effect[use] * Math.max(0, 1 - distance / effect.reach);
	if (near === 0 || (grid.water.river[cell] ?? Infinity) > distance) return near;
	let bod = riverBodAt(world, columnOf(grid, cell));
	return bod === null ? near : near * riverEdgeShare(bod);
}

/** The tile column at the middle of a cell, where the river's quality is read for it. */
function columnOf(grid: Grid, cell: number): number {
	return (cell % grid.columns) * CELL_TILES + Math.floor(CELL_TILES / 2);
}

/**
 * What the river's quality adds to or takes from a cell for `use`, on top of being by the water:
 * read at the cell's column smoothly along the river, less what rubbish on its banks takes, and
 * fading to nothing at the effect's reach.
 */
function riverAmount(world: World, grid: Grid, cell: number, use: LandUse): number {
	let effect = LAND_VALUE_EFFECTS.river;
	let distance = grid.water.river[cell] ?? Infinity;
	if (distance >= effect.reach) return 0;
	let column = columnOf(grid, cell);
	let bod = riverBodAt(world, column);
	if (bod === null) return 0;
	let strewn = rubbishShare(rubbishAt(world, column) ?? 0) * RUBBISH_WORTH;
	return effect[use] * (riverWorth(bod) - strewn) * (1 - distance / effect.reach);
}

/** Builds a restored world's land-value grid while it loads, so the first rent read costs no more than any other. */
export function warmLandValue(world: World) {
	current(world);
}

/**
 * The grid the simulation's rents read: brought up to date at their first read each minute and
 * kept for the rest of it, so a day's building starts all lease at the day's prices. Saves and
 * the player's map reads fall between minutes, so a loaded game reads what a running one does.
 */
function ofTick(world: World): Grid {
	let grid = GRIDS.get(world);
	if (grid?.tickAt === world.data.time) return grid;
	grid = current(world);
	grid.tickAt = world.data.time;
	return grid;
}

/**
 * The world's grid brought up to the current minute and world revision: only sources that
 * changed are restamped, so a read after a command sees what it built.
 */
function current(world: World): Grid {
	let { width, height } = world.data.config;
	let grid = GRIDS.get(world);
	if (grid === undefined) {
		let columns = Math.ceil(width / CELL_TILES);
		let rows = Math.ceil(height / CELL_TILES);
		grid = {
			readAt: "",
			tickAt: -1,
			columns,
			rows,
			raise: new Float64Array(columns * rows * 3),
			lower: new Float64Array(columns * rows * 3),
			sources: new Map(),
			water: {
				revision: -1,
				distance: new Float32Array(columns * rows),
				river: new Float32Array(columns * rows),
			},
			shares: [],
			sharesAt: "",
			pollution: null,
			nearest: new Int32Array(columns * rows).fill(-1),
			touched: new Int32Array(64),
			segments: null,
		};
		GRIDS.set(world, grid);
	}
	let jobsAt = `${world.data.time}:${world.revision}:${world.workforceRevision}`;
	if (grid.sharesAt !== jobsAt) {
		grid.sharesAt = jobsAt;
		grid.shares = accessShares(world);
	}
	let overflowAt = world.data.sanitationOverflow?.day ?? -1;
	let now = `${world.data.time}:${world.revision}:${world.data.waste?.day ?? -1}:${overflowAt}`;
	if (grid.readAt === now) return grid;
	grid.readAt = now;
	let network = world.network();
	if (grid.segments?.network === network) restampChanged(world, grid, grid.segments);
	else restampAll(world, grid, network);
	if (grid.water.revision !== world.groundRevision) {
		let river = new Set(riverCourse(world).tiles.map((tile) => tile.y * width + tile.x));
		grid.water = {
			revision: world.groundRevision,
			distance: waterDistance(
				world,
				grid,
				(x, y) => world.layers.terrain.get({ x, y }) === TERRAIN.water,
				LAND_VALUE_EFFECTS["water-edge"].reach,
			),
			river: waterDistance(
				world,
				grid,
				(x, y) => river.has(y * width + x),
				LAND_VALUE_EFFECTS.river.reach,
			),
		};
	}
	grid.pollution = pollutionOf(world);
	return grid;
}

/**
 * Brings every source up to date from a fresh listing of the world: what is gone is taken
 * back, what is new is stamped, in listing order, and the segments' readings are kept for the
 * next refresh.
 */
function restampAll(world: World, grid: Grid, network: RoadGraph) {
	let next = fixedSources(world);
	let fixed = new Set(next.keys());
	let segments = new Map<string, SegmentState>();
	for (let segment of Object.values(world.data.roads.segments)) {
		let listed = segmentSources(world, network, segment);
		segments.set(segment.id, listed.state);
		for (let [key, found] of listed.found) next.set(key, found);
	}
	for (let [key, source] of grid.sources) {
		if (next.has(key)) continue;
		stamp(grid, source, -1);
		grid.sources.delete(key);
	}
	for (let [key, found] of next) addSource(grid, key, found);
	grid.segments = { network, fixed, segments };
}

/**
 * The same refresh on the road graph the last one listed: buildings and floods are listed
 * afresh, and a segment is listed again only when its traffic band or pavement state moved, so
 * the sources and their order come out as `restampAll` would make them.
 */
function restampChanged(world: World, grid: Grid, known: SegmentSources) {
	let next = fixedSources(world);
	for (let key of known.fixed) if (!next.has(key)) removeSource(grid, key);
	for (let [key, found] of next) addSource(grid, key, found);
	known.fixed = new Set(next.keys());
	for (let segment of Object.values(world.data.roads.segments)) {
		let state = known.segments.get(segment.id);
		if (state === undefined) continue;
		let busy = state.busy < 0 ? -1 : busyBand(segment);
		let pavement = pavementState(pavementCondition(world, segment));
		if (busy === state.busy && pavement === state.pavement) continue;
		let listed = segmentSources(world, known.network, segment);
		for (let key of state.keys) if (!listed.found.has(key)) removeSource(grid, key);
		for (let [key, found] of listed.found) addSource(grid, key, found);
		known.segments.set(segment.id, listed.state);
	}
}

/** Stamps a source the grid lacks under `key`; one it holds already stays as stamped. */
function addSource(grid: Grid, key: string, found: Found) {
	if (grid.sources.has(key)) return;
	let source = located(grid, found);
	stamp(grid, source, 1);
	grid.sources.set(key, source);
}

/** Takes back what the source under `key` added, if the grid holds one. */
function removeSource(grid: Grid, key: string) {
	let source = grid.sources.get(key);
	if (source === undefined) return;
	stamp(grid, source, -1);
	grid.sources.delete(key);
}

/**
 * A source's key: its kind, maker, strength and tiles, so an unchanged source keeps its key from
 * day to day and any change makes a new one.
 */
function sourceKey(
	kind: LandEffectKind,
	source: string,
	strength: number,
	first: Point,
	count: number,
) {
	return `${kind}|${source}|${strength.toFixed(2)}|${first.x},${first.y},${count}`;
}

/** Every building and flood source in the world now, keyed by `sourceKey`, in listing order. */
function fixedSources(world: World): Map<string, Found> {
	let sources = new Map<string, Found>();
	let rect = (kind: LandEffectKind, building: Rect, id: string, strength = 1) => {
		let key = sourceKey(kind, id, strength, building, building.width * building.height);
		sources.set(key, { kind, source: id, strength, tiles: () => rectPoints(building) });
	};
	for (let building of world.buildings()) {
		if (building.status !== "operating") continue;
		let type = world.content.buildings[building.type];
		if (type === undefined) continue;
		if (type.category === "park") rect("park", building, building.id);
		if (type.odour === true && world.data.config.worksPayLand === true) {
			rect("lagoons", building, building.id);
		}
		if (type.category === "education" || type.category === "health") {
			rect("school-or-clinic", building, building.id);
		}
		let fill = type.capabilities.wasteFill ?? 0;
		if (fill > 0) {
			let full = (world.data.waste?.filled[building.id] ?? 0) >= fill;
			let kind: LandEffectKind = type.capabilities.wastePerTonne ? "landfill" : "dump";
			rect(kind, building, building.id, full ? CLOSED_SITE_STRENGTH : 1);
		}
	}
	for (let [district, dirt] of streetDirt(world)) {
		let strength = Math.round(dirt * DIRT_STEPS) / DIRT_STEPS;
		if (strength <= 0) continue;
		let area = districtRect(world, Number(district));
		let key = sourceKey("dirty", `d${district}`, strength, area, area.width * area.height);
		sources.set(key, { kind: "dirty", strength, tiles: () => rectPoints(area) });
	}
	for (let [id, share] of Object.entries(world.data.sanitationOverflow?.buildings ?? {})) {
		let building = world.data.buildings[id];
		if (building !== undefined) rect("overflow", building, id, share);
	}
	let since = world.data.time - FLOOD_MEMORY_YEARS * YEAR;
	for (let flood of world.data.floods) {
		if (flood.start < since) continue;
		for (let { id } of flood.buildings) {
			let building = world.data.buildings[id];
			if (building !== undefined) rect("flooded", building, id);
		}
	}
	return sources;
}

/** A street's traffic band, in quarters of a busy street's flow, up to a whole one. */
function busyBand(segment: RoadSegment): number {
	return Math.min(1, Math.round((segment.flow / BUSY_FLOW) * 4) / 4);
}

/**
 * A segment's sources now, keyed by `sourceKey`, with the readings they were listed at: highway
 * access or a busy street by its road kind, and potholes by its pavement.
 */
function segmentSources(
	world: World,
	network: RoadGraph,
	segment: RoadSegment,
): { found: Map<string, Found>; state: SegmentState } {
	let found = new Map<string, Found>();
	let tiles = network.tilesOf(segment.id);
	let first = tiles[0];
	let pavement = pavementState(pavementCondition(world, segment));
	let road = first === undefined ? ROAD.none : world.layers.transport.get(first);
	let busy = road === ROAD.highway || road === ROAD.freeway ? -1 : busyBand(segment);
	let state = { busy, pavement, keys: [] as string[] };
	if (first === undefined) return { found, state };
	let add = (kind: LandEffectKind, strength: number) => {
		if (strength <= 0) return;
		let key = sourceKey(kind, segment.id, strength, first, tiles.length);
		found.set(key, { kind, source: segment.id, strength, tiles: () => tiles });
		state.keys.push(key);
	};
	if (busy < 0) add("highway-access", 1);
	else add("busy-street", busy);
	if (pavement !== "smooth") add("potholes", pavement === "broken" ? 1 : 0.5);
	return { found, state };
}

/** A found source as the grid keeps it: the distinct cells its tiles lie in, and their bounds. */
function located(grid: Grid, found: Found): Source {
	let cells = new Set<number>();
	for (let tile of found.tiles()) {
		let home = cellOf(grid, tile);
		if (home !== null) cells.add(home.index);
	}
	let homes = Int32Array.from(cells);
	let rows = homes.map((cell) => Math.floor(cell / grid.columns));
	let columns = homes.map((cell) => cell % grid.columns);
	return {
		kind: found.kind,
		...(found.source === undefined ? {} : { source: found.source }),
		strength: found.strength,
		homes,
		top: Math.min(...rows),
		bottom: Math.max(...rows),
		left: Math.min(...columns),
		right: Math.max(...columns),
	};
}

/**
 * Adds a source's effect to every cell within its reach, or with `sign` −1 takes back exactly
 * what it added, since both work it out the same way from the source's cells.
 */
function stamp(grid: Grid, source: Source, sign: number) {
	let effect = LAND_VALUE_EFFECTS[source.kind];
	let offsets = reachOffsets(effect.reach);
	let amounts = fadedAmounts(source, offsets);
	let count = nearestOffsets(grid, source.homes, offsets);
	let { nearest, touched } = grid;
	for (let index = 0; index < count; index++) {
		let cell = touched[index] ?? 0;
		let offset = nearest[cell] ?? 0;
		nearest[cell] = -1;
		for (let use = 0; use < USES.length; use++) {
			let amount = amounts[offset * USES.length + use] ?? 0;
			if (amount === 0) continue;
			let target = amount > 0 ? grid.raise : grid.lower;
			target[cell * 3 + use] = (target[cell * 3 + use] ?? 0) + sign * Math.abs(amount);
		}
	}
}

/**
 * Lists every cell within reach of any of `homes` in `grid.touched`, returning how many, and
 * leaves in `grid.nearest` the index in `offsets` of its nearest home; `stamp` resets each
 * listed cell to −1 once read, so the next source starts from a clear grid.
 */
function nearestOffsets(grid: Grid, homes: Int32Array, offsets: ReachOffsets): number {
	let { nearest } = grid;
	let { rows, columns } = offsets;
	let count = 0;
	for (let home of homes) {
		let homeRow = Math.floor(home / grid.columns);
		let homeColumn = home % grid.columns;
		for (let index = 0; index < rows.length; index++) {
			let row = homeRow + (rows[index] ?? 0);
			let column = homeColumn + (columns[index] ?? 0);
			if (row < 0 || row >= grid.rows || column < 0 || column >= grid.columns) continue;
			let cell = row * grid.columns + column;
			let best = nearest[cell] ?? -1;
			if (best === -1) {
				if (count === grid.touched.length) grid.touched = grown(grid.touched);
				grid.touched[count++] = cell;
				nearest[cell] = index;
			} else if (index < best) nearest[cell] = index;
		}
	}
	return count;
}

/** `list` copied into one twice its length, for a source reaching more cells than any before. */
function grown(list: Int32Array): Int32Array {
	let next = new Int32Array(list.length * 2);
	next.set(list);
	return next;
}

/** The cell offsets within a reach, nearest first, and each one's distance in metres. */
interface ReachOffsets {
	rows: Int32Array;
	columns: Int32Array;
	distances: Float64Array;
}

const REACH_OFFSETS = new Map<number, ReachOffsets>();

/**
 * Every cell offset within `reach` metres of a cell, sorted by distance so a lower index is
 * never farther, worked out once per reach.
 */
function reachOffsets(reach: number): ReachOffsets {
	let known = REACH_OFFSETS.get(reach);
	if (known !== undefined) return known;
	let span = Math.ceil(reach / (CELL_TILES * 10)) + 1;
	let found: Array<{ row: number; column: number; distance: number }> = [];
	for (let row = -span; row <= span; row++) {
		for (let column = -span; column <= span; column++) {
			let distance = Math.hypot(column, row) * CELL_TILES * 10;
			if (distance <= reach) found.push({ row, column, distance });
		}
	}
	found.sort((a, b) => a.distance - b.distance);
	let offsets = {
		rows: Int32Array.from(found, (offset) => offset.row),
		columns: Int32Array.from(found, (offset) => offset.column),
		distances: Float64Array.from(found, (offset) => offset.distance),
	};
	REACH_OFFSETS.set(reach, offsets);
	return offsets;
}

const FADED_AMOUNTS = new Map<string, Float64Array>();

/**
 * What a source of this kind and strength adds at each offset of its reach, for every use in
 * `USES` order; sources share a table whenever their kind and strength match.
 */
function fadedAmounts(source: Source, offsets: ReachOffsets): Float64Array {
	let key = `${source.kind}|${source.strength}`;
	let known = FADED_AMOUNTS.get(key);
	if (known !== undefined) return known;
	let amounts = new Float64Array(offsets.distances.length * USES.length);
	for (let [index, distance] of offsets.distances.entries()) {
		for (let use = 0; use < USES.length; use++) {
			amounts[index * USES.length + use] = faded(source, distance, use);
		}
	}
	FADED_AMOUNTS.set(key, amounts);
	return amounts;
}

/**
 * What a source `distance` metres away adds to (or takes from) the use at `use` in `USES`,
 * fading to nothing at its reach, rounded to `STAMP_STEP`.
 */
function faded(source: Source, distance: number, use: number): number {
	let effect = LAND_VALUE_EFFECTS[source.kind];
	let weight = effect[USES[use] ?? "homes"];
	let fade = source.strength * Math.max(0, 1 - distance / effect.reach);
	if (weight === 0 || fade <= 0) return 0;
	return Math.round((weight * fade) / STAMP_STEP) * STAMP_STEP;
}

/** What a source adds to (or takes from) a cell for the use at `use` in `USES`. */
function amountAt(grid: Grid, source: Source, cell: number, use: number): number {
	let effect = LAND_VALUE_EFFECTS[source.kind];
	let span = Math.ceil(effect.reach / (CELL_TILES * 10)) + 1;
	let row = Math.floor(cell / grid.columns);
	let column = cell % grid.columns;
	if (row < source.top - span || row > source.bottom + span) return 0;
	if (column < source.left - span || column > source.right + span) return 0;
	let nearest = Infinity;
	for (let home of source.homes) {
		let rows = row - Math.floor(home / grid.columns);
		let columns = column - (home % grid.columns);
		nearest = Math.min(nearest, Math.hypot(columns, rows) * CELL_TILES * 10);
	}
	return nearest > effect.reach ? 0 : faded(source, nearest, use);
}

/**
 * The metres from each cell to the nearest cell holding a tile `wet` accepts, by a sweep over
 * cells, up to `limit` metres.
 */
function waterDistance(
	world: World,
	grid: Grid,
	wet: (x: number, y: number) => boolean,
	limit: number,
): Float32Array {
	let distance = new Float32Array(grid.columns * grid.rows).fill(Infinity);
	let queue: number[] = [];
	let { terrain } = world.layers;
	for (let y = 0; y < terrain.height; y++) {
		for (let x = 0; x < terrain.width; x++) {
			if (!wet(x, y)) continue;
			let cell = Math.floor(y / CELL_TILES) * grid.columns + Math.floor(x / CELL_TILES);
			if (distance[cell] === 0) continue;
			distance[cell] = 0;
			queue.push(cell);
		}
	}
	let step = CELL_TILES * 10;
	for (let head = 0; head < queue.length; head++) {
		let cell = queue[head] ?? 0;
		let here = distance[cell] ?? 0;
		if (here + step > limit) continue;
		let row = Math.floor(cell / grid.columns);
		let column = cell % grid.columns;
		for (let [dr, dc] of [
			[-1, 0],
			[1, 0],
			[0, -1],
			[0, 1],
		] as const) {
			let r = row + dr;
			let c = column + dc;
			if (r < 0 || r >= grid.rows || c < 0 || c >= grid.columns) continue;
			let next = r * grid.columns + c;
			if ((distance[next] ?? 0) <= here + step) continue;
			distance[next] = here + step;
			queue.push(next);
		}
	}
	return distance;
}

/**
 * Each district's base share from the jobs within reach at last week's peak-hour travel times,
 * growing as the 0.35 power of those jobs, so a city ten thousand times larger prices its
 * centre about sixteen times higher.
 */
function accessShares(world: World): number[] {
	let skims = travelSkims(world);
	let jobs = Array.from({ length: skims.minutes.length }, () => 0);
	for (let building of world.buildings()) {
		if (building.workers <= 0) continue;
		let district = districtOf(world, building);
		jobs[district] = (jobs[district] ?? 0) + building.workers;
	}
	let working = [...jobs.entries()].filter(([, count]) => count > 0);
	let buses = busSkims(world);
	let perKm = buses === null ? 0 : weekCarPerKm(world);
	return skims.minutes.map((row, from) => {
		let reach = 0;
		for (let [to, count] of working) {
			let car = { minutes: row[to] ?? Infinity, km: skims.km[from]?.[to] ?? 0, perKm };
			let minutes = cheaperMinutes(buses, from, to, car);
			if (Number.isFinite(minutes)) reach += count * Math.exp(-minutes / ACCESS_MINUTES);
		}
		return BASE_SHARE * (reach / BASE_JOBS) ** BASE_EXPONENT;
	});
}

/** The cell a tile lies in, or null off the map. */
function cellOf(grid: Grid, tile: Point): { index: number; row: number; column: number } | null {
	let column = Math.floor(tile.x / CELL_TILES);
	let row = Math.floor(tile.y / CELL_TILES);
	if (column < 0 || row < 0 || column >= grid.columns || row >= grid.rows) return null;
	return { index: row * grid.columns + column, row, column };
}

/** The cell index for a point, clamped onto the map. */
function cellIndex(grid: Grid, point: Point): number {
	let column = Math.min(grid.columns - 1, Math.max(0, Math.floor(point.x / CELL_TILES)));
	let row = Math.min(grid.rows - 1, Math.max(0, Math.floor(point.y / CELL_TILES)));
	return row * grid.columns + column;
}

/** Every tile of a rectangle. */
function rectPoints(rect: Rect): Point[] {
	let points: Point[] = [];
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		for (let x = rect.x; x < rect.x + rect.width; x++) points.push({ x, y });
	}
	return points;
}
