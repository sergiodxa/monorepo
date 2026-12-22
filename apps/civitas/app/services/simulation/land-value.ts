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
import type { World } from "./world";

import { YEAR } from "./calendar";
import { ROAD, TERRAIN, ZONE } from "./catalog";
import { AIR_CELL_TILES } from "./environment";
import { exposureInCell, PM25_BACKGROUND, pollutionOf, SOURCE_KINDS } from "./pollution";
import { pavementState } from "./reliability";
import { pavementCondition } from "./road-wear";
import { districtOf, travelSkims } from "./zones";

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
	| "potholes";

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
};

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

/** One thing nearby, as it was stamped. */
interface Source {
	kind: LandEffectKind;
	/** The building, road segment or flood that makes it. */
	source?: string;
	tiles: Point[];
	strength: number;
	/** Each stamped cell with what it added, per use in `USES` order. */
	stamp: Map<number, [number, number, number]>;
}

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
	water: { revision: number; distance: Float32Array };
	shares: number[];
	pollution: Pollution | null;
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
		let added = source.stamp.get(cell);
		let amount = added?.[column] ?? 0;
		if (amount === 0) continue;
		effects.push({
			kind: source.kind,
			...(source.source === undefined ? {} : { source: source.source }),
			amount,
		});
	}
	let water = waterAmount(grid, cell, use);
	if (water !== 0) effects.push({ kind: "water-edge", amount: water });
	let nuisance = nuisances(grid, cell, use);
	if (nuisance.noise !== 0) {
		effects.push({ kind: "noise", source: loudest(grid, cell, "noise"), amount: nuisance.noise });
	}
	if (nuisance.air !== 0) {
		effects.push({ kind: "air", source: loudest(grid, cell, "pm25"), amount: nuisance.air });
	}
	effects.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
	let { raise, lower } = capped(grid, cell, use);
	let value = base * (1 + raise) * (1 - lower);
	let perSquareMeter = value * world.data.config.prices.rentPerSquareMeter;
	return { base, raise, lower, value, perSquareMeter, effects };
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
			let { raise, lower } = capped(grid, cell, use);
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
	let { raise, lower } = capped(grid, cellIndex(grid, point), use);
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
function capped(grid: Grid, cell: number, use: LandUse): { raise: number; lower: number } {
	let column = USES.indexOf(use);
	let raises = (grid.raise[cell * 3 + column] ?? 0) + Math.max(0, waterAmount(grid, cell, use));
	let nuisance = nuisances(grid, cell, use);
	let lowers = (grid.lower[cell * 3 + column] ?? 0) - nuisance.noise - nuisance.air;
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

/** What being near water adds to a cell for `use`, from the distance field. */
function waterAmount(grid: Grid, cell: number, use: LandUse): number {
	let effect = LAND_VALUE_EFFECTS["water-edge"];
	let distance = grid.water.distance[cell] ?? Infinity;
	return effect[use] * Math.max(0, 1 - distance / effect.reach);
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
			water: { revision: -1, distance: new Float32Array(columns * rows) },
			shares: [],
			pollution: null,
		};
		GRIDS.set(world, grid);
	}
	let now = `${world.data.time}:${world.revision}`;
	if (grid.readAt === now) return grid;
	grid.readAt = now;
	let next = sourcesOf(world);
	for (let [key, source] of grid.sources) {
		if (next.has(key)) continue;
		unstamp(grid, source);
		grid.sources.delete(key);
	}
	for (let [key, source] of next) {
		if (grid.sources.has(key)) continue;
		stamp(grid, source);
		grid.sources.set(key, source);
	}
	if (grid.water.revision !== world.groundRevision) {
		grid.water = { revision: world.groundRevision, distance: waterDistance(world, grid) };
	}
	grid.shares = accessShares(world);
	grid.pollution = pollutionOf(world);
	return grid;
}

/** Every source in the world now, keyed so an unchanged one keeps its key from day to day. */
function sourcesOf(world: World): Map<string, Source> {
	let sources = new Map<string, Source>();
	let add = (kind: LandEffectKind, tiles: Point[], strength: number, source?: string) => {
		if (strength <= 0 || tiles.length === 0) return;
		let key = `${kind}|${source ?? ""}|${strength.toFixed(2)}|${tiles[0]?.x},${tiles[0]?.y},${tiles.length}`;
		sources.set(key, {
			kind,
			...(source === undefined ? {} : { source }),
			tiles,
			strength,
			stamp: new Map(),
		});
	};
	for (let building of world.buildings()) {
		if (building.status !== "operating") continue;
		let type = world.content.buildings[building.type];
		if (type === undefined) continue;
		let tiles = rectPoints(building);
		if (type.category === "park") add("park", tiles, 1, building.id);
		if (type.category === "education" || type.category === "health") {
			add("school-or-clinic", tiles, 1, building.id);
		}
	}
	let since = world.data.time - FLOOD_MEMORY_YEARS * YEAR;
	for (let flood of world.data.floods) {
		if (flood.start < since) continue;
		for (let { id } of flood.buildings) {
			let building = world.data.buildings[id];
			if (building !== undefined) add("flooded", rectPoints(building), 1, id);
		}
	}
	let network = world.network();
	for (let segment of Object.values(world.data.roads.segments)) {
		let tiles = network.tilesOf(segment.id);
		let first = tiles[0];
		if (first === undefined) continue;
		let road = world.layers.transport.get(first);
		if (road === ROAD.highway || road === ROAD.freeway) {
			add("highway-access", tiles, 1, segment.id);
		} else {
			let busy = Math.min(1, Math.round((segment.flow / BUSY_FLOW) * 4) / 4);
			add("busy-street", tiles, busy, segment.id);
		}
		let pavement = pavementState(pavementCondition(world, segment));
		if (pavement !== "smooth") add("potholes", tiles, pavement === "broken" ? 1 : 0.5, segment.id);
	}
	return sources;
}

/** Adds a source's effect to every cell within its reach, remembering what it added. */
function stamp(grid: Grid, source: Source) {
	let effect = LAND_VALUE_EFFECTS[source.kind];
	let nearest = nearestDistances(grid, source.tiles, effect.reach);
	for (let [cell, distance] of nearest) {
		let fade = source.strength * Math.max(0, 1 - distance / effect.reach);
		if (fade <= 0) continue;
		let added: [number, number, number] = [
			effect.homes * fade,
			effect.commerce * fade,
			effect.industry * fade,
		];
		source.stamp.set(cell, added);
		add(grid, cell, added, 1);
	}
}

/** Takes back exactly what `stamp` added. */
function unstamp(grid: Grid, source: Source) {
	for (let [cell, added] of source.stamp) add(grid, cell, added, -1);
	source.stamp.clear();
}

/** Adds (or with `sign` −1 removes) one cell's amounts into the raise and lower arrays. */
function add(grid: Grid, cell: number, added: [number, number, number], sign: number) {
	for (let [column, amount] of added.entries()) {
		let target = amount >= 0 ? grid.raise : grid.lower;
		target[cell * 3 + column] = (target[cell * 3 + column] ?? 0) + sign * Math.abs(amount);
	}
}

/** For every cell within `reach` metres of any of `tiles`, its distance to the nearest one. */
function nearestDistances(grid: Grid, tiles: Point[], reach: number): Map<number, number> {
	let nearest = new Map<number, number>();
	let span = Math.ceil(reach / (CELL_TILES * 10)) + 1;
	let seen = new Set<number>();
	for (let tile of tiles) {
		let home = cellOf(grid, tile);
		if (home === null || seen.has(home.index)) continue;
		seen.add(home.index);
		for (let row = home.row - span; row <= home.row + span; row++) {
			if (row < 0 || row >= grid.rows) continue;
			for (let column = home.column - span; column <= home.column + span; column++) {
				if (column < 0 || column >= grid.columns) continue;
				let distance = Math.hypot(column - home.column, row - home.row) * CELL_TILES * 10;
				if (distance > reach) continue;
				let cell = row * grid.columns + column;
				let best = nearest.get(cell);
				if (best === undefined || distance < best) nearest.set(cell, distance);
			}
		}
	}
	return nearest;
}

/** The metres from each cell to the nearest cell holding water, by a sweep over cells. */
function waterDistance(world: World, grid: Grid): Float32Array {
	let distance = new Float32Array(grid.columns * grid.rows).fill(Infinity);
	let queue: number[] = [];
	let { terrain } = world.layers;
	for (let y = 0; y < terrain.height; y++) {
		for (let x = 0; x < terrain.width; x++) {
			if (terrain.get({ x, y }) !== TERRAIN.water) continue;
			let cell = Math.floor(y / CELL_TILES) * grid.columns + Math.floor(x / CELL_TILES);
			if (distance[cell] === 0) continue;
			distance[cell] = 0;
			queue.push(cell);
		}
	}
	let step = CELL_TILES * 10;
	let limit = LAND_VALUE_EFFECTS["water-edge"].reach;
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
	return skims.minutes.map((row) => {
		let reach = 0;
		for (let [to, count] of working) {
			let minutes = row[to] ?? Infinity;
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
