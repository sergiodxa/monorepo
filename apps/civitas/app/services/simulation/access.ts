/**
 * Access to services by travel and capacity: zones that hold demand, road distances from a
 * provider's entrances, and a deterministic allocation that fills the cheapest trips first.
 * Schools and hospitals both use it, so a full facility next door serves no one more.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";

import { neighbors, rectTiles } from "./geometry";

/**
 * Tiles along each side of a demand zone until the mobility model's zones replace them: 8
 * tiles of 10 m make an 80 m block, small enough that walking within it costs little.
 */
export const ACCESS_ZONE_TILES = 8;

/** A walking pace of 4.8 km/h, the speed of a trip to a school or clinic on foot. */
export const WALKING_METERS_PER_MINUTE = 80;

/** The distance of a tile no source reaches by road. */
export const UNREACHED = -1;

/** An area whose residents travel to services together. */
export interface AccessZone {
	id: string;
	area: Rect;
}

/** People in one place who need a service, in whole people or episodes. */
export interface Origin {
	id: string;
	demand: number;
}

/** A provider that can serve a whole number of people or episodes. */
export interface Destination {
	id: string;
	capacity: number;
}

/** Why demand went unserved: no provider within reach, or every reachable one full. */
export type AccessShortfall = "no-reachable-provider" | "full";

/** People sent from one origin to one destination, at the cost each of them travels. */
export interface AccessFlow {
	origin: string;
	destination: string;
	count: number;
	cost: number;
}

/**
 * The outcome of one allocation: every flow in the order it was assigned, what each
 * destination serves, and each origin's unserved demand by cause. Origins fully served and
 * destinations serving no one are absent.
 */
export interface Allocation {
	flows: AccessFlow[];
	served: Record<string, number>;
	unmet: Record<string, Partial<Record<AccessShortfall, number>>>;
}

/**
 * Square zones of `size` tiles covering a `width` by `height` map row by row, the last row and
 * column clipped to the map. Ids name the zone's column and row, so they are stable for a map.
 */
export function gridZones(
	width: number,
	height: number,
	size: number = ACCESS_ZONE_TILES,
): AccessZone[] {
	let zones: AccessZone[] = [];
	for (let top = 0, row = 0; top < height; top += size, row++) {
		for (let left = 0, column = 0; left < width; left += size, column++) {
			zones.push({
				id: `z-${column}-${row}`,
				area: {
					x: left,
					y: top,
					width: Math.min(size, width - left),
					height: Math.min(size, height - top),
				},
			});
		}
	}
	return zones;
}

/**
 * Road steps from the nearest of `sources` to every road tile, by a breadth-first walk over
 * orthogonal road neighbours; `UNREACHED` elsewhere. Sources off the road are ignored, so a
 * provider reaches only the roads its entrances touch. Indexed `y * width + x`.
 */
export function roadDistances(
	width: number,
	height: number,
	isRoad: (point: Point) => boolean,
	sources: ReadonlyArray<Point>,
): Int32Array {
	let distances = new Int32Array(width * height).fill(UNREACHED);
	let queue: Point[] = [];
	for (let source of sources) {
		if (!inside(width, height, source) || !isRoad(source)) continue;
		let index = source.y * width + source.x;
		if (distances[index] !== UNREACHED) continue;
		distances[index] = 0;
		queue.push(source);
	}
	for (let head = 0; head < queue.length; head++) {
		let current = queue[head];
		if (current === undefined) break;
		let next = (distances[current.y * width + current.x] ?? 0) + 1;
		for (let neighbor of neighbors(current)) {
			if (!inside(width, height, neighbor) || !isRoad(neighbor)) continue;
			let index = neighbor.y * width + neighbor.x;
			if (distances[index] !== UNREACHED) continue;
			distances[index] = next;
			queue.push(neighbor);
		}
	}
	return distances;
}

/**
 * The fewest road steps to any reached road tile inside `area`, which is how far a zone's
 * residents travel to the sources `distances` was measured from; null when no road inside it
 * is reached.
 */
export function zoneDistance(distances: Int32Array, width: number, area: Rect): number | null {
	let best: number | null = null;
	for (let tile of rectTiles(area)) {
		let distance = distances[tile.y * width + tile.x] ?? UNREACHED;
		if (distance !== UNREACHED && (best === null || distance < best)) best = distance;
	}
	return best;
}

/** Minutes to travel `steps` road tiles of `tileSizeMeters` at `metersPerMinute`. */
export function travelMinutes(
	steps: number,
	tileSizeMeters: number,
	metersPerMinute: number,
): number {
	return (steps * tileSizeMeters) / metersPerMinute;
}

/**
 * Every origin–destination pair within `maxCost`, cheapest first (ties by origin order, then
 * destination order), and which origins have any. Depends only on the cost of each pair, so a
 * caller may keep it while costs and the lists' order stay the same.
 */
export interface CandidatePairs {
	origins: Int32Array;
	destinations: Int32Array;
	costs: Float64Array;
	reachable: boolean[];
}

/** The pairs `allocate` walks, priced by `cost` and kept within `maxCost`. */
export function candidatePairs(
	origins: ReadonlyArray<Origin>,
	destinations: ReadonlyArray<Destination>,
	cost: (origin: Origin, destination: Destination) => number | null,
	maxCost: number,
): CandidatePairs {
	let found: Array<{ origin: number; destination: number; cost: number }> = [];
	let reachable = origins.map(() => false);
	for (let [o, origin] of origins.entries()) {
		for (let [d, destination] of destinations.entries()) {
			let price = cost(origin, destination);
			if (price === null || price > maxCost) continue;
			found.push({ origin: o, destination: d, cost: price });
			reachable[o] = true;
		}
	}
	found.sort((a, b) => a.cost - b.cost || a.origin - b.origin || a.destination - b.destination);
	return {
		origins: Int32Array.from(found, (pair) => pair.origin),
		destinations: Int32Array.from(found, (pair) => pair.destination),
		costs: Float64Array.from(found, (pair) => pair.cost),
		reachable,
	};
}

/**
 * Sends each origin's demand to destinations within `maxCost`, cheapest pair first (ties by
 * origin order, then destination order), until demand or capacity runs out. Demand left where
 * no destination was within reach is `no-reachable-provider`; demand left where some was is
 * `full`. Demand and capacity are whole numbers, so every flow is too.
 */
export function allocate(
	origins: ReadonlyArray<Origin>,
	destinations: ReadonlyArray<Destination>,
	cost: (origin: Origin, destination: Destination) => number | null,
	maxCost: number,
): Allocation {
	return allocateAlong(origins, destinations, candidatePairs(origins, destinations, cost, maxCost));
}

/**
 * `allocate` over pairs already priced and ordered for these same lists, so a caller that keeps
 * them pays only for the walk, which stops once all demand or all capacity is placed.
 */
export function allocateAlong(
	origins: ReadonlyArray<Origin>,
	destinations: ReadonlyArray<Destination>,
	pairs: CandidatePairs,
): Allocation {
	let demand = origins.map((origin) => Math.max(0, origin.demand));
	let capacity = destinations.map((destination) => Math.max(0, destination.capacity));
	let wanted = demand.reduce((sum, count) => sum + count, 0);
	let room = capacity.reduce((sum, count) => sum + count, 0);
	let result: Allocation = { flows: [], served: {}, unmet: {} };
	for (let index = 0; index < pairs.costs.length && wanted > 0 && room > 0; index++) {
		let o = pairs.origins[index] ?? 0;
		let d = pairs.destinations[index] ?? 0;
		let count = Math.min(demand[o] ?? 0, capacity[d] ?? 0);
		if (count === 0) continue;
		let origin = origins[o];
		let destination = destinations[d];
		if (origin === undefined || destination === undefined) continue;
		demand[o] = (demand[o] ?? 0) - count;
		capacity[d] = (capacity[d] ?? 0) - count;
		wanted -= count;
		room -= count;
		let cost = pairs.costs[index] ?? 0;
		result.flows.push({ origin: origin.id, destination: destination.id, count, cost });
		result.served[destination.id] = (result.served[destination.id] ?? 0) + count;
	}
	for (let [o, origin] of origins.entries()) {
		let left = demand[o] ?? 0;
		if (left === 0) continue;
		let cause: AccessShortfall = pairs.reachable[o] ? "full" : "no-reachable-provider";
		result.unmet[origin.id] = { [cause]: left };
	}
	return result;
}

/** Whether `point` lies on a `width` by `height` map. */
function inside(width: number, height: number, point: Point): boolean {
	return point.x >= 0 && point.y >= 0 && point.x < width && point.y < height;
}
