/**
 * The delay the morning peak's assigned flows put on drivers, read once for the whole city so
 * the traffic view, the streets advisor, the commute figure and residents' opinion agree, and
 * the stretch that loses drivers the most minutes, which the streets advisor names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { streetLabel } from "./streets";
import { segmentTimes } from "./zones";

/** How far past what it carries the worst stretch must be loaded before the advisor names it. */
export const NAMED_LOAD = 1;

/** The city's peak-hour delay and the stretch behind most of it. */
export interface Congestion {
	/** Peak minutes driven over free-flow minutes, across every car on every segment: 1 is empty roads. */
	ratio: number;
	/** The stretch whose queue costs the peak the most car-minutes, or null when every road flows. */
	worst: WorstStretch | null;
}

/** The stretch the streets advisor names, as its report carries it. */
export interface WorstStretch {
	segment: string;
	street: string;
	/** Cars an hour in its busier direction. */
	cars: number;
	/** Cars an hour it carries each way before it queues. */
	capacity: number;
	/** Minutes a car loses crossing it, over its free-flow time. */
	minutes: number;
}

/** Each world's congestion, by the revision and traffic flows it was read for. */
const KEPT = new WeakMap<World, { at: number; flows: object; congestion: Congestion }>();

/**
 * The city's congestion under its last assigned peak hour, by direction where the flows keep
 * both and by the busier direction otherwise; a city with no traffic yet reads empty roads.
 */
export function congestion(world: World): Congestion {
	let at = world.revision;
	let flows = world.data.traffic?.flows ?? {};
	let kept = KEPT.get(world);
	if (kept !== undefined && kept.at === at && kept.flows === flows) return kept.congestion;
	let free = 0;
	let peak = 0;
	let worst: WorstStretch | null = null;
	let worstCost = 0;
	for (let segment of Object.values(world.data.roads.segments)) {
		let directions = flows[segment.id] ?? [segment.flow, 0];
		for (let cars of directions) {
			if (cars <= 0) continue;
			let times = segmentTimes(world, segment, cars);
			if (!Number.isFinite(times.peak) || !Number.isFinite(times.free)) continue;
			free += cars * times.free;
			peak += cars * times.peak;
			let cost = cars * (times.peak - times.free);
			if (cost <= worstCost || cars < times.capacity * NAMED_LOAD) continue;
			worstCost = cost;
			worst = {
				segment: segment.id,
				street: streetLabel(segment),
				cars: Math.round(cars),
				capacity: Math.round(times.capacity),
				minutes: Math.round((times.peak - times.free) * 10) / 10,
			};
		}
	}
	let result: Congestion = { ratio: free > 0 ? peak / free : 1, worst };
	KEPT.set(world, { at, flows, congestion: result });
	return result;
}
