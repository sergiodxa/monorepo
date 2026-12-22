/**
 * City limits: which territory each tile of the map belongs to, where a new city's own land
 * starts, who may act on a tile, and what crossing land the city does not own costs. One rule
 * serves every government, so the province governs its land and the nation all of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { AggregateCity } from "./region";
import type { CityLimits, Government, Territory } from "./types";
import type { World } from "./world";

import { NEIGHBOURHOOD_BLOCK_TILES } from "./neighbourhoods";

/** Tiles along each side of the land a new city starts with: two blocks, 1.6 km². */
export const START_AREA_TILES = 2 * NEIGHBOURHOOD_BLOCK_TILES;

/** Square metres in one tile of 10 m. */
const TILE_AREA = 100;

/** What a square metre of land outside the city costs at least, in pesos: peri-urban farmland. */
export const RURAL_LAND_PRICE = 3;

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
