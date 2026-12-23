/**
 * Canals: water dug along a drawn path from the river, the estuary or another canal, a stage at a
 * time. A canal with one mouth is an inlet whose water stands still and fouls over months; a
 * second mouth makes it flow with the river and renews it. Planning here changes nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";
import type { World } from "./world";

import { DAY } from "./calendar";
import { ROAD, TERRAIN, VEGETATION } from "./catalog";
import { elevationAt, isSea, isWater, levelFor, SEA_LEVEL } from "./elevation";
import { HAULAGE_FACTOR, settleWalls } from "./ground-shaping";
import { segmentTiles } from "./road-graph";
import { streetLabel } from "./streets";

/** Tiles across a canal: a side canal takes 2, a new bed for the river up to 5. */
export const CANAL_WIDTHS = { least: 2, most: 5 } as const;

/** Dollars a metre of lined bank costs, paid for each side of the canal. */
export const CANAL_BANK_PER_METRE = 250;

/** Dollars the province charges for its permit to join new water to the river or estuary. */
export const CANAL_PERMIT_FEE = 20_000;

/** mg/L that the still water of an inlet settles towards: foul. */
export const STILL_BOD = 20;

/** Days over which an inlet's water goes about two thirds of the way to `STILL_BOD`. */
export const STILL_DAYS = 365;

/** A canal: its water tiles as `y × width + x`, its mouths on open water, and since when still. */
export interface Canal {
	id: string;
	tiles: number[];
	/** Ends joined to the river, the estuary or a lake; two or more let it flow. */
	mouths: number;
	/** When its water stopped flowing, for a canal with one mouth; absent once it flows. */
	stillSince?: number;
}

/** Why a canal cannot be dug along a path. */
export type CanalRefusal =
	| { reason: "too-short" | "out-of-map" | "no-water" | "nothing-to-dig" }
	| { reason: "street"; street: string; tile: Point }
	| { reason: "building"; building: string; tile: Point }
	| { reason: "outside"; tile: Point };

/** What digging a stage of canal would do, before it is paid for. */
export interface CanalPlan {
	/** Land tiles that become water. */
	tiles: Point[];
	/** Height in steps the new water stands at. */
	level: number;
	/** Ends of the stage on open water, and the canals it joins. */
	mouths: number;
	joins: string[];
	/** Whether the canal it makes has a single mouth, so its water stands still and fouls. */
	still: boolean;
	/** Whether its water is the sea's, which draws salt towards wells near it. */
	salty: boolean;
	/** m³ dug and hauled away, and metres of lined bank. */
	cut: number;
	bank: number;
	/** Dollars: earthworks, banks and the province's permit. */
	price: number;
}

/**
 * Plans a stage of canal `width` tiles across along `path`: refused when it leaves the map,
 * crosses a street, a building or land `governed` refuses, or neither end touches water. Its
 * water stands a step below the open water it joins, or level with a canal it extends.
 */
export function planCanal(
	world: World,
	path: ReadonlyArray<Point>,
	width: number,
	governed: (tile: Point) => boolean,
): { plan: CanalPlan } | { refusal: CanalRefusal } {
	let first = path[0];
	let last = path[path.length - 1];
	if (first === undefined || last === undefined || path.length < 2) {
		return { refusal: { reason: "too-short" } };
	}
	let across = Math.max(CANAL_WIDTHS.least, Math.min(CANAL_WIDTHS.most, Math.round(width)));
	let { width: mapWidth } = world.data.config;
	let swept = sweep(path, across);
	if (swept.some((tile) => !world.layers.terrain.inBounds(tile))) {
		return { refusal: { reason: "out-of-map" } };
	}
	let dug = swept.filter((tile) => !isWater(world, tile));
	if (dug.length === 0) return { refusal: { reason: "nothing-to-dig" } };
	for (let tile of dug) {
		let refusal = blockedAt(world, tile, governed);
		if (refusal !== null) return { refusal };
	}
	let owners = canalOwners(world);
	let ends = [brush(first, across), brush(last, across)].map((end) =>
		contactsOf(world, end, owners),
	);
	let contacts = ends.flat();
	if (contacts.length === 0) return { refusal: { reason: "no-water" } };
	let step = world.data.config.elevationStep;
	let level = Infinity;
	let joins = new Set<string>();
	let mouths = 0;
	let salty = false;
	for (let end of ends) {
		if (end.some((contact) => contact.canal === null)) mouths += 1;
	}
	for (let contact of contacts) {
		let water = levelFor(elevationAt(world, contact.tile), step);
		if (contact.canal !== null) joins.add(contact.canal);
		level = Math.min(level, contact.canal === null ? Math.max(SEA_LEVEL, water - 1) : water);
		if (isSea(world, contact.tile)) salty = true;
	}
	let canals = world.data.canals ?? [];
	let joined = canals.filter((canal) => joins.has(canal.id));
	let total = mouths + joined.reduce((sum, canal) => sum + canal.mouths, 0);
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let cut = 0;
	for (let tile of dug) {
		cut += Math.abs(levelFor(elevationAt(world, tile), step) - level) * step * tileArea;
	}
	let inCanal = new Set(dug.map((tile) => tile.y * mapWidth + tile.x));
	let bank = 0;
	for (let tile of dug) {
		for (let [dx, dy] of SIDES) {
			let side = { x: tile.x + dx, y: tile.y + dy };
			if (inCanal.has(side.y * mapWidth + side.x) || isWater(world, side)) continue;
			bank += world.data.config.tileSizeMeters;
		}
	}
	let { earthworks } = world.data.config.prices;
	let price = cut * earthworks * HAULAGE_FACTOR + bank * CANAL_BANK_PER_METRE + CANAL_PERMIT_FEE;
	let plan = {
		tiles: dug,
		level: level === Infinity ? SEA_LEVEL : level,
		mouths,
		joins: [...joins].sort(),
		still: total < 2,
		salty: salty || level === SEA_LEVEL,
		cut,
		bank,
		price,
	};
	return { plan };
}

/**
 * Digs a planned stage: its tiles become water at the plan's level, and it joins the canals it
 * touches into one, whose mouths add up; a canal left with one mouth is still from now, or
 * since the stillest it joined.
 */
export function digCanal(world: World, plan: CanalPlan) {
	let { width } = world.data.config;
	for (let tile of plan.tiles) {
		world.setTile("terrain", tile, TERRAIN.water);
		world.setTile("elevation", tile, plan.level);
		world.setTile("vegetation", tile, VEGETATION.none);
	}
	settleWalls(world, plan.tiles);
	let canals = world.data.canals ?? [];
	let joined = canals.filter((canal) => plan.joins.includes(canal.id));
	let rest = canals.filter((canal) => !plan.joins.includes(canal.id));
	let mouths = plan.mouths + joined.reduce((sum, canal) => sum + canal.mouths, 0);
	let canal: Canal = {
		id: joined[0]?.id ?? world.nextId("canal"),
		tiles: [
			...joined.flatMap((each) => each.tiles),
			...plan.tiles.map((tile) => tile.y * width + tile.x),
		],
		mouths,
	};
	if (mouths < 2) {
		let since = joined.map((each) => each.stillSince ?? world.data.time);
		canal.stillSince = Math.min(world.data.time, ...since);
	}
	world.data.canals = [...rest, canal];
}

/**
 * mg/L of a canal's water: the water at its mouth while it flows, and for a still one rising
 * from it towards `STILL_BOD` with the days it has stood; null for a canal that flows.
 */
export function stillBod(world: World, canal: Canal, mouth: number): number | null {
	if (canal.stillSince === undefined) return null;
	let days = Math.max(0, world.data.time - canal.stillSince) / DAY;
	let settled = 1 - Math.exp(-days / STILL_DAYS);
	return mouth + (Math.max(mouth, STILL_BOD) - mouth) * settled;
}

/** Still canal tiles read from each list of canals, which digging replaces. */
const STILL_TILES = new WeakMap<ReadonlyArray<Canal>, ReadonlyMap<number, Canal>>();

/** Every still canal's tiles, as `y × width + x`, by the canal they belong to. */
export function stillTiles(world: World): ReadonlyMap<number, Canal> {
	let canals = world.data.canals;
	if (canals === undefined) return new Map();
	let cached = STILL_TILES.get(canals);
	if (cached !== undefined) return cached;
	let tiles = new Map<number, Canal>();
	for (let canal of canals) {
		if (canal.stillSince === undefined) continue;
		for (let tile of canal.tiles) tiles.set(tile, canal);
	}
	STILL_TILES.set(canals, tiles);
	return tiles;
}

/**
 * Metres from `point` to the nearest canal water at sea level, which carries the sea's salt as
 * far inland as it reaches; null with no such canal.
 */
export function seaCanalMetres(world: World, point: Point): number | null {
	let { width, tileSizeMeters } = world.data.config;
	let nearest = Infinity;
	for (let canal of world.data.canals ?? []) {
		for (let index of canal.tiles) {
			let tile = { x: index % width, y: Math.floor(index / width) };
			if (!isSea(world, tile)) continue;
			let distance = Math.hypot(tile.x + 0.5 - point.x, tile.y + 0.5 - point.y);
			nearest = Math.min(nearest, distance * tileSizeMeters);
		}
	}
	return nearest === Infinity ? null : nearest;
}

/** The four sides of a tile. */
const SIDES = [
	[0, -1],
	[1, 0],
	[0, 1],
	[-1, 0],
] as const;

/** The tiles a canal `across` wide covers along `path`, each once, in the order dug. */
function sweep(path: ReadonlyArray<Point>, across: number): Point[] {
	let seen = new Set<string>();
	let tiles: Point[] = [];
	let add = (centre: Point) => {
		for (let tile of brush(centre, across)) {
			let key = `${tile.x},${tile.y}`;
			if (seen.has(key)) continue;
			seen.add(key);
			tiles.push(tile);
		}
	};
	for (let index = 1; index < path.length; index++) {
		let from = path[index - 1];
		let to = path[index];
		if (from === undefined || to === undefined) continue;
		let steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1) * 2;
		for (let step = 0; step <= steps; step++) {
			let along = step / steps;
			add({
				x: Math.round(from.x + (to.x - from.x) * along),
				y: Math.round(from.y + (to.y - from.y) * along),
			});
		}
	}
	return tiles;
}

/** The square of tiles `across` wide centred on `centre`. */
function brush(centre: Point, across: number): Point[] {
	let offset = Math.floor((across - 1) / 2);
	let tiles: Point[] = [];
	for (let dy = 0; dy < across; dy++) {
		for (let dx = 0; dx < across; dx++) {
			tiles.push({ x: centre.x - offset + dx, y: centre.y - offset + dy });
		}
	}
	return tiles;
}

/** What keeps a canal off a tile: a street, named, a building, or land not governed. */
function blockedAt(
	world: World,
	tile: Point,
	governed: (tile: Point) => boolean,
): CanalRefusal | null {
	if (world.layers.transport.get(tile) !== ROAD.none) {
		return { reason: "street", street: streetAt(world, tile), tile };
	}
	let building = world.buildingAt(tile);
	if (building !== undefined) return { reason: "building", building: building.type, tile };
	if (!governed(tile)) return { reason: "outside", tile };
	return null;
}

/** The label of the street on `tile`, or "" when none of the city's streets covers it. */
function streetAt(world: World, tile: Point): string {
	let { roads } = world.data;
	for (let segment of Object.values(roads.segments)) {
		let covers = segmentTiles(roads, segment).some(
			(each) => each.x === tile.x && each.y === tile.y,
		);
		if (covers) return streetLabel(segment);
	}
	return "";
}

/** Each canal's tiles as `y × width + x`, mapped to the canal's id. */
function canalOwners(world: World): Map<number, string> {
	let owners = new Map<number, string>();
	for (let canal of world.data.canals ?? []) {
		for (let tile of canal.tiles) owners.set(tile, canal.id);
	}
	return owners;
}

/**
 * The water an end of a stage touches, on it or beside it: each tile with the canal it belongs
 * to, or null for open water.
 */
function contactsOf(
	world: World,
	end: ReadonlyArray<Point>,
	owners: ReadonlyMap<number, string>,
): Array<{ tile: Point; canal: string | null }> {
	let { width } = world.data.config;
	let seen = new Set<number>();
	let contacts: Array<{ tile: Point; canal: string | null }> = [];
	for (let tile of end) {
		for (let [dx, dy] of [[0, 0], ...SIDES]) {
			let near = { x: tile.x + dx, y: tile.y + dy };
			let key = near.y * width + near.x;
			if (seen.has(key) || !isWater(world, near)) continue;
			seen.add(key);
			contacts.push({ tile: near, canal: owners.get(key) ?? null });
		}
	}
	return contacts;
}
