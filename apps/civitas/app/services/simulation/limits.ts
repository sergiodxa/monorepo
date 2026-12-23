/**
 * City limits: which territory each tile of the map belongs to, where a new city's own land
 * starts, who may act on a tile, and what crossing land the city does not own costs. One rule
 * serves every government, so the province governs its land and the nation all of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { TileLayer } from "./layer";
import type { AggregateCity } from "./region";
import type { CityLimits, Government, Territory } from "./types";
import type { World } from "./world";

import { ROAD, TERRAIN, ZONE } from "./catalog";
import { isSea } from "./elevation";
import { NEIGHBOURHOOD_BLOCK_TILES } from "./neighbourhoods";

/** Tiles along each side of the land a new city starts with: two blocks, 1.6 km². */
export const START_AREA_TILES = 2 * NEIGHBOURHOOD_BLOCK_TILES;

/** Square metres in one tile of 10 m. */
const TILE_AREA = 100;

/** What a square metre of plain farmland outside the city costs, in pesos: its price's floor. */
export const RURAL_LAND_PRICE = 1;

/** The share of a tile's land price a network pays to cross it without buying it. */
export const RIGHT_OF_WAY_SHARE = 0.2;

/**
 * The land a new city owns on a map of `width` by `height`: two blocks on the block grid around
 * the end of the regional highway, where the first town begins, kept within the map.
 */
export function startArea(width: number, height: number, highwayEnd: Point): Rect {
	let side = {
		width: Math.min(START_AREA_TILES, width),
		height: Math.min(START_AREA_TILES, height),
	};
	let snap = (value: number, room: number) => {
		let snapped = Math.floor(value / NEIGHBOURHOOD_BLOCK_TILES) * NEIGHBOURHOOD_BLOCK_TILES;
		return Math.max(0, Math.min(snapped, room));
	};
	return {
		x: snap(highwayEnd.x - NEIGHBOURHOOD_BLOCK_TILES / 2, width - side.width),
		y: snap(highwayEnd.y - NEIGHBOURHOOD_BLOCK_TILES, height - side.height),
		...side,
	};
}

/**
 * The territory that holds the land around the city: the one governing the nearest city around
 * it, as the province holds the suburbs, or else the city's own parent.
 */
export function surroundingTerritory(
	territories: Record<string, Territory>,
	city: string,
	aggregates: ReadonlyArray<AggregateCity>,
): string {
	let distance = (aggregate: AggregateCity) =>
		Math.hypot(aggregate.position.x, aggregate.position.y);
	let nearest = [...aggregates].sort((a, b) => distance(a) - distance(b))[0];
	let parent = nearest === undefined ? null : territories[nearest.territory]?.parent;
	return parent ?? territories[city]?.parent ?? city;
}

/** Whether a world's city has limits; an open world's whole map is the city's. */
export function hasLimits(world: World): boolean {
	return world.data.limits !== undefined;
}

/** The territory `tile` belongs to: the city's on every tile of an open world. */
export function territoryAt(world: World, tile: Point): string {
	let limits = world.data.limits;
	if (limits === undefined) return world.municipality;
	return limits.territories[world.layers.territory.get(tile)] ?? world.municipality;
}

/** Whether `tile` lies within the city's limits. */
export function insideLimits(world: World, tile: Point): boolean {
	return territoryAt(world, tile) === world.municipality;
}

/**
 * The dry land within the city's limits, in tiles, and how much of it has no building, zone or
 * road yet; null on an open map.
 */
export function landWithinLimits(world: World): { area: number; free: number } | null {
	if (!hasLimits(world)) return null;
	let cached = LAND_WITHIN_LIMITS.get(world);
	if (cached?.revision === world.revision) return { ...cached.land };
	let land = measureLandWithinLimits(world);
	LAND_WITHIN_LIMITS.set(world, { revision: world.revision, land });
	return { ...land };
}

/**
 * Each world's last measure of the land within its limits, with the map revision it was taken
 * at: every tile write and every building placed or removed moves the revision, so a measure at
 * the current revision still holds.
 */
const LAND_WITHIN_LIMITS = new WeakMap<
	World,
	{ revision: number; land: { area: number; free: number } }
>();

/** Counts the dry land within the city's limits, tile by tile, and the tiles of it still free. */
function measureLandWithinLimits(world: World): { area: number; free: number } {
	let { terrain, transport, zoning } = world.layers;
	let area = 0;
	let free = 0;
	world.layers.territory.eachNonFill((x, y, value) => {
		if (value !== 0) return;
		let tile = { x, y };
		if (terrain.get(tile) === TERRAIN.water) return;
		area++;
		if (zoning.get(tile) !== ZONE.none || transport.get(tile) !== ROAD.none) return;
		if (world.buildingAt(tile) === undefined) free++;
	});
	return { area, free };
}

/** A compass point, as advisors name where something lies. */
export type Direction =
	| "north"
	| "north-east"
	| "east"
	| "south-east"
	| "south"
	| "south-west"
	| "west"
	| "north-west";

/** The compass points clockwise from east, in steps of 45°, with south down the map. */
const DIRECTIONS: ReadonlyArray<Direction> = [
	"east",
	"south-east",
	"south",
	"south-west",
	"west",
	"north-west",
	"north",
	"north-east",
];

/** Where the sea lies from a city with no shore of its own: its direction and distance. */
export interface InlandCoast {
	direction: Direction;
	/** From the edge of the city's land to the nearest sea, to one decimal. */
	kilometres: number;
}

/** The coast found for a world, kept until its land changes hands or its ground changes. */
const COASTS = new WeakMap<World, { revision: string; coast: InlandCoast | null }>();

/**
 * Which way and how far the sea lies when the city owns no tile beside it; null on an open
 * map, when the city has its own shore, or when the map has no sea.
 */
export function inlandCoast(world: World): InlandCoast | null {
	if (!hasLimits(world)) return null;
	let revision = `${world.territoryRevision}:${world.groundRevision}`;
	let cached = COASTS.get(world);
	if (cached !== undefined && cached.revision === revision) return cached.coast;
	let coast = findCoast(world);
	COASTS.set(world, { revision, coast });
	return coast;
}

/** Tiles between the sea tiles a coast search samples, ample for a distance in tenths of a km. */
const COAST_STRIDE = 4;

/** The nearest sea to the city's land, or null when the city touches it or none exists. */
function findCoast(world: World): InlandCoast | null {
	let city: Array<{ x: number; y: number }> = [];
	let shore = false;
	world.layers.territory.eachNonFill((x, y, value) => {
		if (value !== 0 || shore) return;
		city.push({ x, y });
		for (let [dx, dy] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		] as const) {
			if (isSea(world, { x: x + dx, y: y + dy })) shore = true;
		}
	});
	if (shore || city.length === 0) return null;
	let { width, height } = world.data.config;
	let best: { distance: number; from: Point; to: Point } | null = null;
	let edge = city.filter(
		(tile) =>
			!insideLimits(world, { x: tile.x + 1, y: tile.y }) ||
			!insideLimits(world, { x: tile.x - 1, y: tile.y }) ||
			!insideLimits(world, { x: tile.x, y: tile.y + 1 }) ||
			!insideLimits(world, { x: tile.x, y: tile.y - 1 }),
	);
	for (let y = 0; y < height; y += COAST_STRIDE) {
		for (let x = 0; x < width; x += COAST_STRIDE) {
			if (!isSea(world, { x, y })) continue;
			for (let from of edge) {
				let distance = Math.hypot(x - from.x, y - from.y);
				if (best === null || distance < best.distance) best = { distance, from, to: { x, y } };
			}
		}
	}
	if (best === null) return null;
	let angle = Math.atan2(best.to.y - best.from.y, best.to.x - best.from.x);
	let sector = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
	return {
		direction: DIRECTIONS[sector] ?? "east",
		kilometres: Math.round((best.distance * TILE_AREA ** 0.5) / 100) / 10,
	};
}

/** Kilometres from the city's first land where neighbouring municipalities' outskirts begin. */
export const NEIGHBOUR_BAND_KM = 3;

/** Kilometres from the city's first land where a neighbour's built-up core begins. */
export const NEIGHBOUR_CORE_KM = 6;

/** Kilometres within which a city around the playable one borders it on the map. */
const NEIGHBOUR_REACH_KM = 60;

/** Metres along one tile's side. */
const TILE_METRES = 10;

/**
 * Gives each neighbouring city the dry land in its direction beyond `NEIGHBOUR_BAND_KM` from
 * `centre`, whichever city lies closest in angle, so the province keeps a ring of open land
 * around the city and its neighbours the land past it. Returns whether any band was laid.
 */
export function layNeighbourBands(
	territory: TileLayer,
	terrain: TileLayer,
	limits: CityLimits,
	centre: Point,
	aggregates: ReadonlyArray<AggregateCity>,
): boolean {
	let near = aggregates.filter(
		(aggregate) => Math.hypot(aggregate.position.x, aggregate.position.y) <= NEIGHBOUR_REACH_KM,
	);
	if (near.length === 0) return false;
	let angles = near.map((aggregate) => ({
		index: territoryIndex(limits, aggregate.territory),
		angle: Math.atan2(aggregate.position.y, aggregate.position.x),
	}));
	let band = (NEIGHBOUR_BAND_KM * 1000) / TILE_METRES;
	for (let y = 0; y < territory.height; y++) {
		for (let x = 0; x < territory.width; x++) {
			let dx = x - centre.x;
			let dy = y - centre.y;
			if (Math.hypot(dx, dy) < band) continue;
			if (terrain.get({ x, y }) === TERRAIN.water) continue;
			let angle = Math.atan2(dy, dx);
			let nearest = angles.reduce((best, each) =>
				angleBetween(each.angle, angle) < angleBetween(best.angle, angle) ? each : best,
			);
			territory.set({ x, y }, nearest.index);
		}
	}
	return true;
}

/** The angle between two directions, in radians from 0 to π. */
function angleBetween(a: number, b: number): number {
	let gap = Math.abs(a - b) % (2 * Math.PI);
	return gap > Math.PI ? 2 * Math.PI - gap : gap;
}

/** Whether `tile` lies in a neighbouring municipality's built-up core, which it never cedes. */
export function inNeighbourCore(world: World, tile: Point): boolean {
	let centre = world.data.limits?.centre;
	if (centre === undefined) return false;
	let kind = world.data.territories[territoryAt(world, tile)]?.kind;
	if (kind !== "aggregate-city") return false;
	let core = (NEIGHBOUR_CORE_KM * 1000) / TILE_METRES;
	return Math.hypot(tile.x - centre.x, tile.y - centre.y) >= core;
}

/** The index `territory` holds in the territory layer, added to the limits when it is new. */
export function territoryIndex(limits: CityLimits, territory: string): number {
	let index = limits.territories.indexOf(territory);
	if (index >= 0) return index;
	limits.territories.push(territory);
	return limits.territories.length - 1;
}

/**
 * Whether `government` governs land of `territory`: its own territory and every territory whose
 * chain of parents reaches it.
 */
export function governs(world: World, government: Government, territory: string): boolean {
	let seen = new Set<string>();
	for (let id: string | null = territory; id !== null && !seen.has(id);) {
		if (id === government.jurisdiction) return true;
		seen.add(id);
		id = world.data.territories[id]?.parent ?? null;
	}
	return false;
}

/**
 * The government that is paid for land of `territory`: the one governing it, or the nearest
 * territory above it that has one; null where no government holds it.
 */
export function landHolder(world: World, territory: string): Government | null {
	let governments = Object.values(world.data.governments);
	let seen = new Set<string>();
	for (let id: string | null = territory; id !== null && !seen.has(id);) {
		let holder = governments.find((government) => government.jurisdiction === id);
		if (holder !== undefined) return holder;
		seen.add(id);
		id = world.data.territories[id]?.parent ?? null;
	}
	return null;
}

/** What one tile of land outside the city costs, in pesos, at the game's purchase price. */
export function tileLandPrice(world: World): number {
	let share = world.data.config.settings.landPurchase === "half" ? 0.5 : 1;
	return RURAL_LAND_PRICE * TILE_AREA * share;
}

/**
 * What a network crossing `tiles` outside the government's jurisdiction pays each land holder
 * for the right of way, in pesos; tiles it governs cost nothing.
 */
export function rightOfWay(
	world: World,
	government: Government,
	tiles: Iterable<Point>,
): Map<string, number> {
	let owed = new Map<string, number>();
	let price = tileLandPrice(world) * RIGHT_OF_WAY_SHARE;
	for (let tile of tiles) {
		let territory = territoryAt(world, tile);
		if (governs(world, government, territory)) continue;
		let holder = landHolder(world, territory);
		if (holder === null || holder.id === government.id) continue;
		owed.set(holder.id, (owed.get(holder.id) ?? 0) + price);
	}
	return owed;
}
