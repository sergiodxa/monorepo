/**
 * Building lots: a zoned building holds its footprint and a yard, the zoned land around it no
 * building could use. Yards take only such dead land, within a reach of the footprint, so a
 * block's zoned land is all used while every tile a building could stand on stays free.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingType, Zone } from "./catalog";
import type { Point, Rect } from "./geometry";
import type { Building } from "./types";
import type { World } from "./world";

import { ROAD, TERRAIN, typesForZone, ZONE } from "./catalog";
import { compareIds } from "./graph";
import { CLASS_INCOME } from "./social-classes";
import { UTILITY_NETWORKS } from "./utility-networks";

/** What a yard is used for, by the category of the building it serves. */
export type YardKind = "garden" | "parking" | "loading";

/** Homes keep a garden, shops a car park and industry a loading yard. */
export function yardKind(type: Pick<BuildingType, "category">): YardKind {
	if (type.category === "commercial") return "parking";
	if (type.category === "industrial") return "loading";
	return "garden";
}

/** The yard's rectangles, none when the lot is the footprint. */
export function yardRects(building: Pick<Building, "yard">): Rect[] {
	let yard = building.yard ?? [];
	let rects: Rect[] = [];
	for (let index = 0; index + 3 < yard.length; index += 4) {
		rects.push({
			x: yard[index] ?? 0,
			y: yard[index + 1] ?? 0,
			width: yard[index + 2] ?? 0,
			height: yard[index + 3] ?? 0,
		});
	}
	return rects;
}

/** The lot's tiles, footprint and yard together. */
export function lotTiles(building: Pick<Building, "width" | "height" | "yard">): number {
	let tiles = building.width * building.height;
	for (let rect of yardRects(building)) tiles += rect.width * rect.height;
	return tiles;
}

/**
 * The lot's area in square metres for tiles `tileSize` metres across: the ground a cesspit soaks
 * into and a garden drains, footprint and yard together.
 */
export function lotArea(
	building: Pick<Building, "width" | "height" | "yard">,
	tileSize: number,
): number {
	return lotTiles(building) * tileSize ** 2;
}

/** The yard's tiles as row-major indexes on a map `width` tiles across. */
export function yardIndexes(building: Pick<Building, "yard">, width: number): number[] {
	let indexes: number[] = [];
	for (let rect of yardRects(building)) {
		for (let y = rect.y; y < rect.y + rect.height; y++) {
			for (let x = rect.x; x < rect.x + rect.width; x++) indexes.push(y * width + x);
		}
	}
	return indexes;
}

/**
 * Packs row-major tile indexes into yard rectangles: runs along each row, stacked while the next
 * row repeats the same run. The same tiles always pack the same way, in row order.
 */
export function encodeYard(indexes: Iterable<number>, width: number): number[] {
	let sorted = [...new Set(indexes)].sort((a, b) => a - b);
	let open = new Map<string, Rect>();
	let done: Rect[] = [];
	let row = -1;
	let runs: Rect[] = [];
	let closeRow = () => {
		let next = new Map<string, Rect>();
		for (let run of runs) {
			let key = `${run.x}:${run.width}`;
			let above = open.get(key);
			if (above !== undefined && above.y + above.height === run.y) {
				above.height += 1;
				next.set(key, above);
				open.delete(key);
			} else next.set(key, run);
		}
		done.push(...open.values());
		open = next;
		runs = [];
	};
	for (let index of sorted) {
		let x = index % width;
		let y = Math.floor(index / width);
		if (y !== row) {
			closeRow();
			row = y;
		}
		let last = runs.at(-1);
		if (last !== undefined && last.x + last.width === x) last.width += 1;
		else runs.push({ x, y, width: 1, height: 1 });
	}
	closeRow();
	done.push(...open.values());
	done.sort((a, b) => a.y - b.y || a.x - b.x);
	return done.flatMap((rect) => [rect.x, rect.y, rect.width, rect.height]);
}

/** How far a yard may reach past its footprint: one footprint side. */
export function yardReach(footprint: Pick<Rect, "width" | "height">): number {
	return Math.max(footprint.width, footprint.height);
}

/** The most tiles a yard may hold: twice the footprint, so a lot stays at most three times it. */
export function yardCap(footprint: Pick<Rect, "width" | "height">): number {
	return 2 * footprint.width * footprint.height;
}

/**
 * How far a yard may reach into a block core no nearer lot could take: four footprint sides, so
 * the lots around a deep block meet in its middle as back gardens.
 */
export function coreReach(footprint: Pick<Rect, "width" | "height">): number {
	return 4 * Math.max(footprint.width, footprint.height);
}

/** The most tiles a yard reaching into a block core may hold: five footprints, a lot of six. */
export function coreCap(footprint: Pick<Rect, "width" | "height">): number {
	return 5 * footprint.width * footprint.height;
}

/** Whether `type` is raised by developers on zoned land, the only buildings with yards. */
export function keepsYard(type: BuildingType | undefined): type is BuildingType {
	return type !== undefined && type.developer === "zone" && (type.zones?.length ?? 0) > 0;
}

/** The yard tiles each building gains, by building. */
export type Claims = Map<Building, number[]>;

/**
 * Tiles past a claim's window that a block core may still run on to: once dead land is left
 * over, the claim looks again this far around, the core reach of a three-tile footprint.
 */
const CORE_MARGIN = 12;

/**
 * Gives the dead zoned land in `area` to the lots beside it: tiles of `zone`, free of roads,
 * water, lines, buildings and yards, that no footprint of the zone's types with a street beside
 * it could cover. Each goes to the nearest lot within its reach and cap, `first` winning ties;
 * land left over, or running on past the window, is a block core the lots around reach into.
 */
export function claimYards(world: World, zone: Zone, area: Rect, first: Building | null): Claims {
	let near = claimWithin(world, zone, area, first, false);
	if (!near.spills) return near.claims;
	return claimWithin(world, zone, grow(area, CORE_MARGIN), first, true).claims;
}

/** A claim over one window, and whether dead land is left over in it or runs on past it. */
interface WindowClaim {
	claims: Claims;
	spills: boolean;
}

/**
 * Claims `area`'s dead land in passes: every lot within its yard reach and cap first, then, with
 * `core`, every lot again within its core reach and cap, from the lots as the first pass left them.
 */
function claimWithin(
	world: World,
	zone: Zone,
	area: Rect,
	first: Building | null,
	core: boolean,
): WindowClaim {
	let claims: Claims = new Map();
	let land = deadLand(world, zone, area);
	if (land === null) return { claims, spills: false };
	let { inner, outer, grid, dead } = land;
	let mapWidth = world.bounds.width;
	let local = (x: number, y: number) => (y - outer.y) * grid.width + (x - outer.x);
	let owners = ownersAround(world, zone, inner, first, grid.yardOwners);
	let claimed = new Uint8Array(grid.width * grid.height);
	let around = clip(grow(inner, 1), world.bounds);
	let passes = core ? [yardLimits, coreLimits] : [yardLimits];
	for (let limits of passes) {
		let states = owners.map((building) => {
			let scale = gardenScale(world, building);
			let { reach, cap } = limits(building);
			reach = Math.round(reach * scale);
			cap = Math.round(cap * scale);
			let held = lotTiles(building) - building.width * building.height;
			return {
				building,
				box: grow(building, reach),
				room: cap - held - (claims.get(building)?.length ?? 0),
			};
		});
		let queue: number[] = [];
		let queueOwner: number[] = [];
		for (let [order, { building }] of states.entries()) {
			let tiles = [
				...rectIndexes(building, mapWidth),
				...yardIndexes(building, mapWidth),
				...(claims.get(building) ?? []),
			];
			for (let index of tiles) {
				if (contains(around, index % mapWidth, Math.floor(index / mapWidth))) queue.push(index);
				queueOwner.push(order);
			}
		}
		let open = limits === coreLimits ? realCores(land, claimed, queue, queueOwner, mapWidth) : null;
		for (let head = 0; head < queue.length; head++) {
			let index = queue[head] ?? 0;
			let order = queueOwner[head] ?? 0;
			let state = states[order];
			if (state === undefined) continue;
			let x = index % mapWidth;
			let y = Math.floor(index / mapWidth);
			for (let [dx, dy] of STEPS) {
				let nx = x + dx;
				let ny = y + dy;
				if (!contains(inner, nx, ny) || state.room <= 0 || !contains(state.box, nx, ny)) continue;
				let near = local(nx, ny);
				if (dead[near] !== 1 || claimed[near] === 1) continue;
				if (open !== null && open[near] !== 1) continue;
				claimed[near] = 1;
				state.room -= 1;
				let next = ny * mapWidth + nx;
				let list = claims.get(state.building) ?? [];
				list.push(next);
				claims.set(state.building, list);
				queue.push(next);
				queueOwner.push(order);
			}
		}
	}
	return { claims, spills: !core && spills(land, claimed) };
}

/** A lot's limits in one pass of a claim. */
interface Limits {
	reach: number;
	cap: number;
}

/**
 * How much further a garden may reach, and how much more it may hold, where the better-off live:
 * one plus the share of residents within `GARDEN_RADIUS` tiles whose class earns at least
 * `WELL_OFF_INCOME` baskets. Car parks and loading yards keep one.
 */
export function gardenScale(world: World, building: Building): number {
	let type = world.content.buildings[building.type];
	if (type === undefined || yardKind(type) !== "garden") return 1;
	let area = clip(grow(building, GARDEN_RADIUS), world.bounds);
	let seen = new Set<string>();
	let residents = 0;
	let wellOff = 0;
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			let near = world.buildingAt({ x, y });
			if (near === undefined || seen.has(near.id)) continue;
			seen.add(near.id);
			for (let [index, count] of (near.classes ?? []).entries()) {
				residents += count;
				if ((CLASS_INCOME[index] ?? 0) >= WELL_OFF_INCOME) wellOff += count;
			}
		}
	}
	return residents > 0 ? 1 + wellOff / residents : 1;
}

/** How far around a garden its street's residents are counted, in tiles. */
const GARDEN_RADIUS = 6;

/** The income, in baskets, from which a class counts as better-off for its gardens. */
const WELL_OFF_INCOME = 1.3;

/** The limits of a claim's first pass, the yard every lot may hold. */
function yardLimits(building: Building): Limits {
	return { reach: yardReach(building), cap: yardCap(building) };
}

/** The limits of a claim's core pass, the back garden a lot may run into a block core. */
function coreLimits(building: Building): Limits {
	return { reach: coreReach(building), cap: coreCap(building) };
}

/**
 * Whether the window's dead land is left unclaimed or runs on past the window: a dead tile no lot
 * took, or a dead tile just outside the window beside dead land inside it.
 */
function spills(land: DeadLand, claimed: Uint8Array): boolean {
	let { inner, outer, grid, dead, edge } = land;
	for (let index = 0; index < dead.length; index++) {
		if (dead[index] === 1 && claimed[index] === 0) return true;
	}
	let at = (x: number, y: number) => (y - outer.y) * grid.width + (x - outer.x);
	for (let y = inner.y - 1; y <= inner.y + inner.height; y++) {
		for (let x = inner.x - 1; x <= inner.x + inner.width; x++) {
			if (contains(inner, x, y) || !contains(outer, x, y) || edge[at(x, y)] !== 1) continue;
			for (let [dx, dy] of STEPS) {
				if (contains(inner, x + dx, y + dy) && dead[at(x + dx, y + dy)] === 1) return true;
			}
		}
	}
	return false;
}

/** A window's dead land: 1 on each free tile of the zone no footprint could cover. */
interface DeadLand {
	/** The window asked about, on the map. */
	inner: Rect;
	/** The window read, wide enough to weigh every footprint over `inner`. */
	outer: Rect;
	grid: Grid;
	/** Over `outer`, set only inside `inner`. */
	dead: Uint8Array;
	/** Over `outer`, set on the dead tiles of the ring just outside `inner`. */
	edge: Uint8Array;
}

/**
 * The tiles of `zone` in `area` that are free of roads, water, lines, buildings and yards and
 * that no footprint of the zone's types could cover with a street beside it. Null for a zone no
 * type builds on.
 */
function deadLand(world: World, zone: Zone, area: Rect): DeadLand | null {
	let shapes = footprintShapes(zone, world.content.buildings);
	if (shapes.length === 0) return null;
	let inner = clip(area, world.bounds);
	let margin = Math.max(...shapes.map((shape) => Math.max(shape.width, shape.height))) + 2;
	let outer = clip(grow(inner, margin), world.bounds);
	let grid = readGrid(world, zone, outer);
	let buildable = coverable(grid, shapes);
	let dead = new Uint8Array(grid.width * grid.height);
	let edge = new Uint8Array(grid.width * grid.height);
	let ring = clip(grow(inner, 1), world.bounds);
	for (let y = ring.y; y < ring.y + ring.height; y++) {
		for (let x = ring.x; x < ring.x + ring.width; x++) {
			let index = (y - outer.y) * grid.width + (x - outer.x);
			if (grid.free[index] !== 1 || buildable[index] !== 0) continue;
			if (contains(inner, x, y)) dead[index] = 1;
			else edge[index] = 1;
		}
	}
	return { inner, outer, grid, dead, edge };
}

/**
 * The zoned tiles in `area` no building could ever use and no lot holds, by zone: land a yard
 * could still take once a lot comes within reach. Reads the world only.
 */
export function unusedLand(world: World, area: Rect = world.bounds): Map<Zone, number> {
	let counts = new Map<Zone, number>();
	for (let zone of Object.values(ZONE)) {
		if (zone === ZONE.none) continue;
		let land = deadLand(world, zone, area);
		if (land === null) continue;
		let count = land.dead.reduce((sum, value) => sum + value, 0);
		if (count > 0) counts.set(zone, count);
	}
	return counts;
}

/**
 * The block green: zoned land no building could use and no lot holds, such as a strip between
 * two streets or a core too deep for the lots around it. The owners around keep it at no cost to
 * the city. One per map tile, set where green; read again only after the map changes.
 */
export function blockGreen(world: World): Uint8Array {
	let cached = BLOCK_GREENS.get(world);
	if (cached?.revision === world.revision) return cached.tiles;
	let tiles = new Uint8Array(world.bounds.width * world.bounds.height);
	for (let zone of Object.values(ZONE)) {
		if (zone === ZONE.none) continue;
		let land = deadLand(world, zone, world.bounds);
		if (land === null) continue;
		for (let index = 0; index < land.dead.length; index++) {
			if (land.dead[index] === 1) tiles[index] = 1;
		}
	}
	BLOCK_GREENS.set(world, { revision: world.revision, tiles });
	return tiles;
}

/** Whether `point` is block green, as `blockGreen` maps it. */
export function blockGreenAt(world: World, point: Point): boolean {
	if (!contains(world.bounds, point.x, point.y)) return false;
	return blockGreen(world)[point.y * world.bounds.width + point.x] === 1;
}

/**
 * The block green's connected pieces, largest first, each with its size in tiles and one of its
 * tiles; ties fall to the piece whose first tile comes first in row order.
 */
export function blockGreenPieces(world: World): Array<{ tiles: number; at: Point }> {
	let green = blockGreen(world);
	let width = world.bounds.width;
	let seen = new Uint8Array(green.length);
	let pieces: Array<{ tiles: number; at: Point }> = [];
	for (let start = 0; start < green.length; start++) {
		if (green[start] !== 1 || seen[start] === 1) continue;
		seen[start] = 1;
		let stack = [start];
		let tiles = 0;
		while (stack.length > 0) {
			let index = stack.pop() ?? 0;
			tiles += 1;
			let x = index % width;
			let y = Math.floor(index / width);
			for (let [dx, dy] of STEPS) {
				if (!contains(world.bounds, x + dx, y + dy)) continue;
				let next = (y + dy) * width + x + dx;
				if (green[next] !== 1 || seen[next] === 1) continue;
				seen[next] = 1;
				stack.push(next);
			}
		}
		pieces.push({ tiles, at: { x: start % width, y: Math.floor(start / width) } });
	}
	return pieces.sort((a, b) => b.tiles - a.tiles);
}

/** The block green's map tile indexes, in row order, as the page's view carries it. */
export function blockGreenTiles(world: World): number[] {
	let tiles: number[] = [];
	for (let [index, green] of blockGreen(world).entries()) if (green === 1) tiles.push(index);
	return tiles;
}

/** Reports the block green to the page when it differs from the last report for this world. */
export function reportBlockGreen(world: World) {
	if (!world.changes.enabled) return;
	let tiles = blockGreenTiles(world);
	let key = tiles.join(",");
	if (REPORTED_BLOCK_GREEN.get(world) === key) return;
	REPORTED_BLOCK_GREEN.set(world, key);
	world.changes.push({ type: "block-green", tiles });
}

/** The block green last reported for each world, so a month reports it only when it changed. */
const REPORTED_BLOCK_GREEN = new WeakMap<World, string>();

/** Each world's block green, with the map revision it was read at. */
const BLOCK_GREENS = new WeakMap<World, { revision: number; tiles: Uint8Array }>();

/**
 * The dead land still unclaimed in pieces that at least `CORE_NEIGHBOURS` lots border, set to
 * one per grid tile: a block's core reached from all around comes out as back gardens, and a
 * lawn beside one or two houses stays block green rather than one house's huge garden.
 */
function realCores(
	land: DeadLand,
	claimed: Uint8Array,
	seeds: ReadonlyArray<number>,
	seedOwners: ReadonlyArray<number>,
	mapWidth: number,
): Uint8Array {
	let { inner, outer, grid, dead } = land;
	let piece = new Int32Array(dead.length).fill(-1);
	let pieces = 0;
	let free = (x: number, y: number) => {
		if (!contains(inner, x, y)) return -1;
		let index = (y - outer.y) * grid.width + (x - outer.x);
		return dead[index] === 1 && claimed[index] !== 1 ? index : -1;
	};
	for (let y = inner.y; y < inner.y + inner.height; y++) {
		for (let x = inner.x; x < inner.x + inner.width; x++) {
			let start = free(x, y);
			if (start < 0 || (piece[start] ?? -1) >= 0) continue;
			piece[start] = pieces;
			let stack = [start];
			while (stack.length > 0) {
				let index = stack.pop() ?? 0;
				let px = outer.x + (index % grid.width);
				let py = outer.y + Math.floor(index / grid.width);
				for (let [dx, dy] of STEPS) {
					let next = free(px + dx, py + dy);
					if (next < 0 || (piece[next] ?? -1) >= 0) continue;
					piece[next] = pieces;
					stack.push(next);
				}
			}
			pieces += 1;
		}
	}
	let bordering = Array.from({ length: pieces }, () => new Set<number>());
	for (let [at, index] of seeds.entries()) {
		let order = seedOwners[at] ?? 0;
		let x = index % mapWidth;
		let y = Math.floor(index / mapWidth);
		for (let [dx, dy] of STEPS) {
			let next = free(x + dx, y + dy);
			if (next >= 0) bordering[piece[next] ?? 0]?.add(order);
		}
	}
	let open = new Uint8Array(dead.length);
	for (let index = 0; index < piece.length; index++) {
		let id = piece[index] ?? -1;
		if (id >= 0 && (bordering[id]?.size ?? 0) >= CORE_NEIGHBOURS) open[index] = 1;
	}
	return open;
}

/** The fewest lots that must border leftover dead land for the core pass to share it out. */
const CORE_NEIGHBOURS = 3;

/** The four neighbours of a tile, in a fixed order so claims replay alike. */
const STEPS: ReadonlyArray<readonly [number, number]> = [
	[0, -1],
	[-1, 0],
	[1, 0],
	[0, 1],
];

/**
 * Settles every zone's dead land into the lots beside it, across the whole map: what a save from
 * before lots gets on loading. Buildings stay where they stand; only land none could use moves.
 */
export function settleLots(world: World) {
	for (let zone of Object.values(ZONE)) {
		if (zone === ZONE.none) continue;
		applyClaims(world, claimWithin(world, zone, world.bounds, null, true).claims);
	}
}

/** Adds each building's claimed tiles to its yard. */
export function applyClaims(world: World, claims: Claims) {
	let width = world.data.config.width;
	for (let [building, tiles] of claims) {
		world.setYard(building, [...yardIndexes(building, width), ...tiles]);
	}
}

/** A zoned footprint's width and height. */
interface Shape {
	width: number;
	height: number;
}

/** The distinct footprints the zone's types stand on. */
function footprintShapes(zone: Zone, content: Readonly<Record<string, BuildingType>>): Shape[] {
	let shapes = new Map<string, Shape>();
	for (let type of typesForZone(zone, content)) {
		if (!keepsYard(type)) continue;
		shapes.set(`${type.width}x${type.height}`, { width: type.width, height: type.height });
	}
	return [...shapes.values()];
}

/** What `claimYards` reads of the ground in a window: free land of the zone, and streets. */
interface Grid {
	width: number;
	height: number;
	free: Uint8Array;
	road: Uint8Array;
	/** Each yard tile's building in the window, by its map index. */
	yardOwners: Map<number, Building>;
}

/**
 * Reads the window's tiles. A small window asks the world tile by tile; a large one walks the
 * buildings and lines instead, so settling a whole map costs its buildings rather than lookups.
 */
function readGrid(world: World, zone: Zone, rect: Rect): Grid {
	let { width, height } = rect;
	let free = new Uint8Array(width * height);
	let road = new Uint8Array(width * height);
	let { zoning, transport, terrain } = world.layers;
	let mapWidth = world.data.config.width;
	for (let y = rect.y; y < rect.y + height; y++) {
		for (let x = rect.x; x < rect.x + width; x++) {
			let index = (y - rect.y) * width + (x - rect.x);
			let point = { x, y };
			if (transport.get(point) !== ROAD.none) {
				road[index] = 1;
				continue;
			}
			if (zoning.get(point) === zone && terrain.get(point) !== TERRAIN.water) free[index] = 1;
		}
	}
	let block = (x: number, y: number) => {
		if (contains(rect, x, y)) free[(y - rect.y) * width + (x - rect.x)] = 0;
	};
	let yardOwners = new Map<number, Building>();
	let large = width * height > 4 * world.buildingCount();
	if (large) {
		for (let building of world.buildings()) {
			if (!overlapsRect(grow(building, 1), rect)) continue;
			for (let index of rectIndexes(building, mapWidth)) {
				block(index % mapWidth, Math.floor(index / mapWidth));
			}
			for (let index of yardIndexes(building, mapWidth)) {
				let x = index % mapWidth;
				let y = Math.floor(index / mapWidth);
				block(x, y);
				if (contains(rect, x, y)) yardOwners.set(index, building);
			}
		}
		for (let network of UTILITY_NETWORKS) {
			world.utilityLayer(network).eachNonFill((x, y) => block(x, y));
		}
	} else {
		for (let y = rect.y; y < rect.y + height; y++) {
			for (let x = rect.x; x < rect.x + width; x++) {
				let point = { x, y };
				if (free[(y - rect.y) * width + (x - rect.x)] === 0) continue;
				let yard = world.yardAt(point);
				if (yard !== undefined) yardOwners.set(y * mapWidth + x, yard);
				if (world.buildingAt(point) !== undefined || yard !== undefined || world.hasLine(point))
					block(x, y);
			}
		}
	}
	return { width, height, free, road, yardOwners };
}

/**
 * Marks every tile of the grid some footprint shape could cover while standing wholly on free
 * land with a street along one side. Prefix sums make each placement a constant-time check.
 */
function coverable(grid: Grid, shapes: ReadonlyArray<Shape>): Uint8Array {
	let { width, height } = grid;
	let free = prefixSums(grid.free, width, height);
	let road = prefixSums(grid.road, width, height);
	let stride = width + 1;
	let sum = (table: Int32Array, x: number, y: number, w: number, h: number) => {
		if (w <= 0 || h <= 0) return 0;
		let x0 = Math.max(0, x);
		let y0 = Math.max(0, y);
		let x1 = Math.min(width, x + w);
		let y1 = Math.min(height, y + h);
		if (x0 >= x1 || y0 >= y1) return 0;
		return (
			(table[y1 * stride + x1] ?? 0) -
			(table[y0 * stride + x1] ?? 0) -
			(table[y1 * stride + x0] ?? 0) +
			(table[y0 * stride + x0] ?? 0)
		);
	};
	let marks = new Int32Array(stride * (height + 1));
	for (let shape of shapes) {
		for (let y = 0; y + shape.height <= height; y++) {
			for (let x = 0; x + shape.width <= width; x++) {
				if (sum(free, x, y, shape.width, shape.height) !== shape.width * shape.height) continue;
				let street =
					sum(road, x, y - 1, shape.width, 1) +
					sum(road, x, y + shape.height, shape.width, 1) +
					sum(road, x - 1, y, 1, shape.height) +
					sum(road, x + shape.width, y, 1, shape.height);
				if (street === 0) continue;
				marks[y * stride + x] = (marks[y * stride + x] ?? 0) + 1;
				marks[y * stride + x + shape.width] = (marks[y * stride + x + shape.width] ?? 0) - 1;
				let below = (y + shape.height) * stride;
				marks[below + x] = (marks[below + x] ?? 0) - 1;
				marks[below + x + shape.width] = (marks[below + x + shape.width] ?? 0) + 1;
			}
		}
	}
	let covered = new Uint8Array(width * height);
	let row = new Int32Array(stride);
	for (let y = 0; y < height; y++) {
		let running = 0;
		for (let x = 0; x < width; x++) {
			running += marks[y * stride + x] ?? 0;
			row[x] = (row[x] ?? 0) + running;
			if ((row[x] ?? 0) > 0) covered[y * width + x] = 1;
		}
	}
	return covered;
}

/** A summed-area table over `cells`, one row and column wider, so any rectangle sums in four reads. */
function prefixSums(cells: Uint8Array, width: number, height: number): Int32Array {
	let stride = width + 1;
	let table = new Int32Array(stride * (height + 1));
	for (let y = 0; y < height; y++) {
		let running = 0;
		for (let x = 0; x < width; x++) {
			running += cells[y * width + x] ?? 0;
			table[(y + 1) * stride + x + 1] = (table[y * stride + x + 1] ?? 0) + running;
		}
	}
	return table;
}

/**
 * The zone's developer buildings whose lot touches `area` or the ring around it, `first` ahead
 * of the rest, the rest by id, so ties between lots always fall the same way.
 */
function ownersAround(
	world: World,
	zone: Zone,
	area: Rect,
	first: Building | null,
	yardOwners: ReadonlyMap<number, Building>,
): Building[] {
	let content = world.content.buildings;
	let found = new Set<Building>();
	let ring = clip(grow(area, 1), world.bounds);
	let large = ring.width * ring.height > 4 * world.buildingCount();
	if (large) {
		for (let building of world.buildings()) {
			if (overlapsRect(building, ring)) found.add(building);
			else if (yardRects(building).some((rect) => overlapsRect(rect, ring))) found.add(building);
		}
	} else {
		for (let y = ring.y; y < ring.y + ring.height; y++) {
			for (let x = ring.x; x < ring.x + ring.width; x++) {
				let building = world.buildingAt({ x, y }) ?? world.yardAt({ x, y });
				if (building !== undefined) found.add(building);
			}
		}
	}
	for (let building of yardOwners.values()) found.add(building);
	let owners = [...found].filter((building) => {
		let type = content[building.type];
		return keepsYard(type) && (type.zones ?? []).includes(zone);
	});
	owners.sort((a, b) => compareIds(a.id, b.id));
	if (first === null || !owners.includes(first)) return owners;
	return [first, ...owners.filter((building) => building !== first)];
}

/** The row-major indexes of `rect`'s tiles on a map `width` tiles across. */
export function rectIndexes(rect: Rect, width: number): number[] {
	let indexes: number[] = [];
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		for (let x = rect.x; x < rect.x + rect.width; x++) indexes.push(y * width + x);
	}
	return indexes;
}

/** `rect` grown by `by` tiles on every side. */
function grow(rect: Rect, by: number): Rect {
	return {
		x: rect.x - by,
		y: rect.y - by,
		width: rect.width + 2 * by,
		height: rect.height + 2 * by,
	};
}

/** The part of `rect` inside `bounds`, empty when they miss. */
function clip(rect: Rect, bounds: Rect): Rect {
	let x = Math.max(rect.x, bounds.x);
	let y = Math.max(rect.y, bounds.y);
	let right = Math.min(rect.x + rect.width, bounds.x + bounds.width);
	let bottom = Math.min(rect.y + rect.height, bounds.y + bounds.height);
	return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
}

/** Whether the tile at `x`, `y` lies in `rect`. */
function contains(rect: Rect, x: number, y: number): boolean {
	return x >= rect.x && y >= rect.y && x < rect.x + rect.width && y < rect.y + rect.height;
}

/** Whether two rectangles share a tile. */
function overlapsRect(a: Rect, b: Rect): boolean {
	return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}
