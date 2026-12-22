/**
 * Regional supply: water the government above the city sells it by aqueduct under a bulk-water
 * agreement, received at a station whose trunk main runs in from the map's edge. Holds the
 * offer's terms, who sells, how a regional drought cuts deliveries, and the trunk main's route.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { Government } from "./types";
import type { World } from "./world";

import { toCalendar } from "./calendar";
import { landHolder } from "./limits";

/** What the seller charges for each m³ it delivers. */
export const BULK_WATER_PRICE = 0.6;

/** The most a regional drought cuts deliveries by, as a share of what the city draws. */
export const BULK_WATER_DROUGHT_CUT = 0.2;

/** The daily volumes the seller offers, matching the two sizes of reception station. */
export const BULK_WATER_CAPACITIES = [50_000, 200_000] as const;

/** The longest agreement the seller signs, in years. */
export const BULK_WATER_MAX_YEARS = 30;

/**
 * A month's rainfall at or below this share of its normal is a full regional drought, cutting
 * deliveries by the whole of the agreed cut; wetter months cut less, down to none at normal rain.
 */
const FULL_DROUGHT_RAIN = 0.5;

/** The terms of a bulk-water agreement: who buys and sells, how much a day, at what price. */
export interface BulkWaterTerms {
	buyer: string;
	seller: string;
	/** m³ a day the seller delivers at most. */
	capacity: number;
	/** Currency units per m³ delivered. */
	pricePerCubicMetre: number;
	/** The most a regional drought cuts deliveries by, as a share. */
	droughtCut: number;
	years: number;
}

/**
 * The government that sells `government` its regional water: the one holding the territory its
 * own jurisdiction sits in: a municipality's province, a capital's nation; null for none.
 */
export function waterSeller(world: World, government: Government): Government | null {
	let parent = world.data.territories[government.jurisdiction]?.parent ?? null;
	return parent === null ? null : landHolder(world, parent);
}

/**
 * The share of agreed water a regional drought leaves this month: all of it at normal rain or
 * more, falling evenly to `1 - cut` at `FULL_DROUGHT_RAIN` of the month's normal or less.
 */
export function droughtShare(world: World, cut: number): number {
	let month = toCalendar(world.data.time).month - 1;
	let normal = world.data.config.climate.months[month]?.rainfall ?? 0;
	if (normal <= 0) return 1;
	let rain = world.data.weather.rainfall / normal;
	let dryness = Math.min(1, Math.max(0, (1 - rain) / (1 - FULL_DROUGHT_RAIN)));
	return 1 - cut * dryness;
}

/**
 * The tiles a trunk main is buried along from a station on `footprint` to the nearest edge of
 * the map, leaving from the footprint's side nearest it; the first edge in the order west,
 * east, north, south wins a tie.
 */
export function trunkRoute(world: World, footprint: Rect): Point[] {
	let { width, height } = world.layers.terrain;
	let gaps = [
		{ side: "west", gap: footprint.x },
		{ side: "east", gap: width - (footprint.x + footprint.width) },
		{ side: "north", gap: footprint.y },
		{ side: "south", gap: height - (footprint.y + footprint.height) },
	];
	let nearest = gaps.reduce((best, each) => (each.gap < best.gap ? each : best));
	let midX = footprint.x + Math.floor(footprint.width / 2);
	let midY = footprint.y + Math.floor(footprint.height / 2);
	let route: Point[] = [];
	for (let step = 1; step <= nearest.gap; step++) {
		if (nearest.side === "west") route.push({ x: footprint.x - step, y: midY });
		if (nearest.side === "east")
			route.push({ x: footprint.x + footprint.width - 1 + step, y: midY });
		if (nearest.side === "north") route.push({ x: midX, y: footprint.y - step });
		if (nearest.side === "south")
			route.push({ x: midX, y: footprint.y + footprint.height - 1 + step });
	}
	return route;
}
