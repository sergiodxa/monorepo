/**
 * Land the city may buy beyond its limits: the province's land cut along the 64-tile block grid
 * and water into parcels of at most 41 ha, each on offer while it touches the limits and priced
 * from what land is worth at the city's edge. Parcels are derived, so saves only keep the limits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { LayerData } from "./layer";
import type { Government } from "./types";
import type { World } from "./world";

import { MONTH } from "./calendar";
import { ROAD, TERRAIN } from "./catalog";
import { landValueAt } from "./land-value";
import { TileLayer } from "./layer";
import { governs, hasLimits, inNeighbourCore, landHolder, RURAL_LAND_PRICE } from "./limits";
import { toCentavos } from "./money";
import { NEIGHBOURHOOD_BLOCK_TILES } from "./neighbourhoods";

/** Square metres in one tile of 10 m. */
const TILE_AREA = 100;

/** The return a buyer asks of land, a year, which turns a monthly rent into a price. */
const LAND_DISCOUNT_RATE = 0.08;

/** The share of the city edge's location rent a large city's raw land fetches before it is built. */
export const RAW_LAND_SHARE = 0.25;

/** Residents at which raw land fetches its full share; a smaller town's land is still farmland. */
export const DEVELOPMENT_RESIDENTS = 8_000;

/** Metres from the city's edge over which raw land loses half its price. */
export const PRICE_HALVING_METRES = 1_000;

/** How many tiles along the edge a parcel samples for the rent at the city's edge. */
const EDGE_SAMPLES = 8;

/** Who sells a parcel and how: the province sells at once, a municipality cedes by agreement. */
export type ParcelSeller = "province" | "municipality";

/** A parcel of land beyond the city's limits that it may buy. */
export interface ParcelOffer {
	/** `parcel-<x>-<y>`, the parcel's first tile in row order; stable while the land stays unsold. */
	id: string;
	territory: string;
	/** The government paid for it. */
	seller: string;
	sellerKind: ParcelSeller;
	/** Each tile as `y × width + x`. */
	tiles: number[];
	bounds: Rect;
	/** Land in m², water left out. */
	area: number;
	/** Whole centavos. */
	price: number;
	features: { water: boolean; highwayFrontage: boolean };
	/** What already stands on it; each road and building keeps its owner. */
	standing: { roads: number; buildings: number };
}

/** What the player's city may buy, with each tile's parcel for a page to look up under a pointer. */
export interface ParcelsOffered {
	offers: ParcelOffer[];
	/** Per tile, 0 off every parcel and `n` on `offers[n − 1]`. */
	index: LayerData;
}

/**
 * The parcels on offer to the player's city with their tile index; none on an open map or
 * before a player government exists.
 */
export function offeredParcels(world: World): ParcelsOffered {
	let { width, height } = world.data.config;
	let government = world.data.governments[world.data.player.government];
	let offers = government === undefined ? [] : parcelsOnOffer(world, government);
	let index = new TileLayer(width, height);
	offers.forEach((offer, position) => {
		for (let tile of offer.tiles) {
			index.set({ x: tile % width, y: Math.floor(tile / width) }, position + 1);
		}
	});
	return { offers, index: index.toJSON() };
}

/**
 * What the offer depends on: the land changing hands, the ground, and the month, since prices
 * follow the rent at the city's edge. A page needs the offer again only when this changes.
 */
export function offerSignature(world: World): string {
	let month = Math.floor(world.data.time / MONTH);
	return `${world.territoryRevision}:${world.groundRevision}:${month}`;
}

/** The parcels a world last derived, kept until its limits or ground change. */
interface ParcelCache {
	revision: string;
	parcels: ParcelOffer[];
}

const PARCELS = new WeakMap<World, ParcelCache>();

/**
 * The parcels on offer to `government`: land it does not govern, touching its limits, ceded by
 * the province for its own land or for a neighbouring city's outskirts. Empty in an open world, where the whole map is the city's already.
 */
export function parcelsOnOffer(world: World, government: Government): ParcelOffer[] {
	if (!hasLimits(world)) return [];
	let all = parcelsOf(world);
	return all.filter((parcel) => {
		if (parcel.seller === government.id) return false;
		return !governs(world, government, parcel.territory);
	});
}

/** The parcel `id` on offer to `government`, or undefined when none is. */
export function parcelOnOffer(
	world: World,
	government: Government,
	id: string,
): ParcelOffer | undefined {
	return parcelsOnOffer(world, government).find((parcel) => parcel.id === id);
}

/** Every parcel touching the city's limits, derived again only when the limits or ground change. */
function parcelsOf(world: World): ParcelOffer[] {
	let revision = `${world.groundRevision}:${world.revision}`;
	let cached = PARCELS.get(world);
	if (cached !== undefined && cached.revision === revision) return cached.parcels;
	let parcels = deriveParcels(world);
	PARCELS.set(world, { revision, parcels });
	return parcels;
}

/** Whether `index` is land of the city's own territory. */
function isCity(world: World, index: number): boolean {
	let { width } = world.data.config;
	return world.layers.territory.get({ x: index % width, y: Math.floor(index / width) }) === 0;
}

/**
 * Cuts the land beside the limits into parcels: within each block next to the city, each
 * 4-connected run of dry land of one territory is a parcel when it touches a tile of the city.
 */
function deriveParcels(world: World): ParcelOffer[] {
	let { width, height } = world.data.config;
	let { territory, terrain } = world.layers;
	let block = NEIGHBOURHOOD_BLOCK_TILES;
	let columns = Math.ceil(width / block);
	let rows = Math.ceil(height / block);
	let near = new Set<number>();
	territory.eachNonFill((x, y, value) => {
		if (value !== 0) return;
		let column = Math.floor(x / block);
		let row = Math.floor(y / block);
		for (let dy = -1; dy <= 1; dy++) {
			for (let dx = -1; dx <= 1; dx++) {
				let c = column + dx;
				let r = row + dy;
				if (c >= 0 && r >= 0 && c < columns && r < rows) near.add(r * columns + c);
			}
		}
	});
	let seen = new Uint8Array(width * height);
	let parcels: ParcelOffer[] = [];
	for (let key of [...near].sort((a, b) => a - b)) {
		let x0 = (key % columns) * block;
		let y0 = Math.floor(key / columns) * block;
		let x1 = Math.min(width, x0 + block);
		let y1 = Math.min(height, y0 + block);
		let inBlock = (x: number, y: number) => x >= x0 && y >= y0 && x < x1 && y < y1;
		let open = (x: number, y: number) =>
			inBlock(x, y) &&
			territory.get({ x, y }) !== 0 &&
			terrain.get({ x, y }) !== TERRAIN.water &&
			seen[y * width + x] === 0;
		for (let y = y0; y < y1; y++) {
			for (let x = x0; x < x1; x++) {
				if (!open(x, y)) continue;
				let owner = territory.get({ x, y });
				let tiles = flood(
					x,
					y,
					(px, py) => open(px, py) && territory.get({ x: px, y: py }) === owner,
				);
				for (let key of tiles) seen[Math.floor(key / KEY_ROW) * width + (key % KEY_ROW)] = 1;
				let parcel = offerOf(world, tiles);
				if (parcel !== null) parcels.push(parcel);
			}
		}
	}
	return parcels;
}

/** Keys of every tile 4-connected to (`x`, `y`) that `open` accepts, as `y × 1 000 000 + x`. */
function flood(x: number, y: number, open: (x: number, y: number) => boolean): number[] {
	let found = new Map<string, Point>();
	let queue: Point[] = [{ x, y }];
	found.set(`${x},${y}`, { x, y });
	while (queue.length > 0) {
		let point = queue.pop() as Point;
		for (let [dx, dy] of STEPS) {
			let next = { x: point.x + dx, y: point.y + dy };
			let key = `${next.x},${next.y}`;
			if (found.has(key) || !open(next.x, next.y)) continue;
			found.set(key, next);
			queue.push(next);
		}
	}
	return [...found.values()].map((point) => point.y * KEY_ROW + point.x);
}

/** Keys a flood gives a tile per row, wider than any map. */
const KEY_ROW = 1_000_000;

/** North, west, east and south. */
const STEPS: ReadonlyArray<readonly [number, number]> = [
	[0, -1],
	[-1, 0],
	[1, 0],
	[0, 1],
];

/**
 * The offer for a run of land, from keys of `y × 1 000 000 + x`: null when it touches no tile of
 * the city or no government holds it.
 */
function offerOf(world: World, keys: number[]): ParcelOffer | null {
	let { width } = world.data.config;
	let points = keys.map((key) => ({ x: key % KEY_ROW, y: Math.floor(key / KEY_ROW) }));
	let edge: Point[] = [];
	let water = false;
	let highwayFrontage = false;
	let roads = 0;
	let buildings = new Set<string>();
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	for (let point of points) {
		minX = Math.min(minX, point.x);
		minY = Math.min(minY, point.y);
		maxX = Math.max(maxX, point.x);
		maxY = Math.max(maxY, point.y);
		let road = world.layers.transport.get(point);
		if (road !== ROAD.none) roads++;
		if (road === ROAD.highway || road === ROAD.freeway) highwayFrontage = true;
		let building = world.buildingAt(point);
		if (building !== undefined) buildings.add(building.id);
		for (let [dx, dy] of STEPS) {
			let next = { x: point.x + dx, y: point.y + dy };
			if (!world.layers.territory.inBounds(next)) continue;
			if (world.layers.terrain.get(next) === TERRAIN.water) water = true;
			if (isCity(world, next.y * width + next.x)) edge.push(next);
		}
	}
	if (edge.length === 0) return null;
	if (points.some((point) => inNeighbourCore(world, point))) return null;
	let territory = world.data.limits?.territories[world.layers.territory.get(points[0] as Point)];
	if (territory === undefined) return null;
	let holder = landHolder(world, territory);
	if (holder === null) return null;
	let first = points.reduce((best, point) =>
		point.y < best.y || (point.y === best.y && point.x < best.x) ? point : best,
	);
	let tiles = points.map((point) => point.y * width + point.x).sort((a, b) => a - b);
	return {
		id: `parcel-${first.x}-${first.y}`,
		territory,
		seller: holder.id,
		sellerKind: neighbourOf(world, territory) ? "municipality" : "province",
		tiles,
		bounds: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 },
		area: points.length * TILE_AREA,
		price: toCentavos(parcelPrice(world, points, edge)),
		features: { water, highwayFrontage },
		standing: { roads, buildings: buildings.size },
	};
}

/** Whether `territory` is a neighbouring city's, whose land the province cedes on its behalf. */
function neighbourOf(world: World, territory: string): boolean {
	return world.data.aggregates[territory] !== undefined;
}

/**
 * What the land under `footprint` costs in pesos, priced as a parcel: the rent its own site or
 * the nearest home earns, capitalised at the share raw land fetches in a city this size and
 * halving every `PRICE_HALVING_METRES` from that home; farmland's price in a young town.
 */
export function siteLandPrice(world: World, footprint: Rect): number {
	let centre = {
		x: footprint.x + Math.floor(footprint.width / 2),
		y: footprint.y + Math.floor(footprint.height / 2),
	};
	let rent = landValueAt(world, centre, "homes").perSquareMeter;
	let nearest = nearestHome(world, centre);
	if (nearest !== null) {
		let metres =
			Math.hypot(nearest.x - centre.x, nearest.y - centre.y) * world.data.config.tileSizeMeters;
		let edge = landValueAt(world, nearest, "homes").perSquareMeter;
		rent = Math.max(rent, edge * 0.5 ** (metres / PRICE_HALVING_METRES));
	}
	let growth = Math.min(1, world.data.stats.population / DEVELOPMENT_RESIDENTS);
	let raw = ((rent * 12) / LAND_DISCOUNT_RATE) * RAW_LAND_SHARE * growth;
	let share = world.data.config.settings.landPurchase === "half" ? 0.5 : 1;
	let area = footprint.width * footprint.height * world.data.config.tileSizeMeters ** 2;
	return Math.max(RURAL_LAND_PRICE, raw) * area * share;
}

/** The centre tile of the home nearest `point`, null in a city with nobody living in it. */
function nearestHome(world: World, point: Point): Point | null {
	let best: Point | null = null;
	let distance = Infinity;
	for (let building of world.buildings()) {
		if (building.residents <= 0) continue;
		let centre = {
			x: building.x + Math.floor(building.width / 2),
			y: building.y + Math.floor(building.height / 2),
		};
		let apart = (centre.x - point.x) ** 2 + (centre.y - point.y) ** 2;
		if (apart < distance) {
			distance = apart;
			best = centre;
		}
	}
	return best;
}

/**
 * What a parcel costs in pesos: per m², the larger of the farmland floor and the rent the city's
 * edge earns capitalised at `LAND_DISCOUNT_RATE`, at the share raw land fetches in a city this
 * size, halving every `PRICE_HALVING_METRES` from the edge; half of it under the half-price rule.
 */
export function parcelPrice(
	world: World,
	tiles: ReadonlyArray<Point>,
	edge: ReadonlyArray<Point>,
): number {
	let step = Math.max(1, Math.floor(edge.length / EDGE_SAMPLES));
	let rent = 0;
	for (let index = 0; index < edge.length; index += step) {
		let point = edge[index] as Point;
		rent = Math.max(rent, landValueAt(world, point, "homes").perSquareMeter);
	}
	let centre = tiles.reduce((sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }), {
		x: 0,
		y: 0,
	});
	centre = { x: centre.x / tiles.length, y: centre.y / tiles.length };
	let nearest = Math.min(
		...edge.map((point) => Math.hypot(point.x - centre.x, point.y - centre.y)),
	);
	let metres = nearest * Math.sqrt(TILE_AREA);
	let growth = Math.min(1, world.data.stats.population / DEVELOPMENT_RESIDENTS);
	let raw = ((rent * 12) / LAND_DISCOUNT_RATE) * RAW_LAND_SHARE * growth;
	let perSquareMeter = Math.max(RURAL_LAND_PRICE, raw * 0.5 ** (metres / PRICE_HALVING_METRES));
	let share = world.data.config.settings.landPurchase === "half" ? 0.5 : 1;
	return perSquareMeter * tiles.length * TILE_AREA * share;
}
