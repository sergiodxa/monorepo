/**
 * Potholes on the city's roads, read from each segment's pavement condition: how much a worn
 * segment slows and narrows traffic, and what the cars driving it pay in repairs. Conditions are
 * read in bands, so travel times change in steps and the skims cache holds between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Potholes } from "./reliability";
import type { RoadSegment } from "./road-graph";
import type { World } from "./world";

import { conditionAt, FULL_CONDITION, potholesAt } from "./reliability";

/** The width of a condition band, in thousandths. */
const CONDITION_BAND = 50;

/**
 * Vehicle trips a month for each vehicle of peak-hour flow: both directions, with the peak hour
 * carrying a tenth of a day's traffic, over thirty days.
 */
const PEAK_FLOW_TO_MONTHLY_TRIPS = 600;

/** A segment's pavement condition now, rounded down to its band; full before its first month. */
export function pavementCondition(world: World, segment: RoadSegment): number {
	if (segment.condition === undefined) return FULL_CONDITION;
	let condition = conditionAt(segment.condition, world.data.time);
	return Math.floor(condition / CONDITION_BAND) * CONDITION_BAND;
}

/**
 * The tile-to-tile steps a segment runs, at least one: its length in tiles, read from the road
 * graph, since its `via` holds only the turns.
 */
export function segmentSteps(world: World, segment: RoadSegment): number {
	return Math.max(1, world.network().tilesOf(segment.id).length - 1);
}

/** The potholes on a segment now. */
export function potholesOf(world: World, segment: RoadSegment): Potholes {
	return potholesAt(pavementCondition(world, segment));
}

/** Vehicle-km driven along a segment in a month at its last peak-hour flow. */
export function monthlyVehicleKm(world: World, segment: RoadSegment): number {
	let km = (segmentSteps(world, segment) * world.data.config.tileSizeMeters) / 1_000;
	return segment.flow * PEAK_FLOW_TO_MONTHLY_TRIPS * km;
}

/** What potholes cost the cars driving a segment in a month, in currency units. */
export function segmentCarDamage(world: World, segment: RoadSegment): number {
	return monthlyVehicleKm(world, segment) * potholesOf(world, segment).costPerKm;
}

/** What potholes cost the cars driving the city's roads in a month, in currency units. */
export function carDamage(world: World): number {
	let total = 0;
	for (let segment of Object.values(world.data.roads.segments)) {
		total += segmentCarDamage(world, segment);
	}
	return total;
}

/**
 * The extra car repairs a km driven in the city costs on average, weighted by traffic, in
 * currency units; 0 on a network with no traffic.
 */
export function networkPotholeCostPerKm(world: World): number {
	let km = 0;
	let damage = 0;
	for (let segment of Object.values(world.data.roads.segments)) {
		let driven = monthlyVehicleKm(world, segment);
		km += driven;
		damage += driven * potholesOf(world, segment).costPerKm;
	}
	return km > 0 ? damage / km : 0;
}
