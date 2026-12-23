/**
 * Heavy vehicles on the roads: each day's waste truck passes between districts, routed along the
 * quickest early-morning roads, as passes a day on every segment. Trucks run before the peak, so
 * they wear the pavement they cross and leave the morning's congestion as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RoadGraph } from "./road-graph";
import type { HeavyTrip } from "./waste";
import type { World } from "./world";

import { compareIds } from "./graph";
import { indexedNetwork, loadOrigin, shortestTree } from "./road-assignment";
import { wasteTruckTrips } from "./waste";
import { districts, segmentMeters, segmentMinutes } from "./zones";

/**
 * The cars whose wear one loaded truck pass matches on the game's pavement: road damage grows
 * with the fourth power of axle load, and a compactor's 10 t rear axle against a car's half
 * tonne makes it thousands; a thousand keeps the cars' own wear, which already counts ordinary
 * vans and lorries, as the larger share on a busy street.
 */
export const CARS_PER_TRUCK_PASS = 1_000;

/** A day of a direction's traffic in peak hours: the peak hour carries a tenth of the day. */
const PEAK_HOUR_DAYS = 10;

/**
 * Truck passes a day each road design's pavement is built to carry without extra wear: a local
 * street takes a delivery or two, an avenue a bus route's worth, an arterial or motorway the
 * freight its thicker pavement is laid for.
 */
const PAVEMENT_PASSES: Readonly<Record<string, number>> = {
	"street-2": 10,
	"avenue-4": 50,
	"arterial-6": 200,
	"motorway-6": 800,
	"motorway-8": 1_200,
};

/** Truck passes a day a design's pavement carries without extra wear; a street's for any other. */
export function pavementPasses(design: string): number {
	return PAVEMENT_PASSES[design] ?? PAVEMENT_PASSES["street-2"] ?? 0;
}

/**
 * The wear `passes` trucks a day add to a segment of `design` carrying `capacity` cars an hour
 * one way, in the units of its peak utilisation: only the passes beyond what its pavement is
 * built for count, so a town's few trucks wear nothing and a stronger road carries more.
 */
export function heavyWear(passes: number, design: string, capacity: number): number {
	let beyond = Math.max(0, passes - pavementPasses(design));
	return capacity > 0 ? (beyond * CARS_PER_TRUCK_PASS) / PEAK_HOUR_DAYS / capacity : 0;
}

/** Heavy passes a day per segment id, per road graph and trip list. */
const PASSES = new WeakMap<
	RoadGraph,
	{ trips: ReadonlyArray<HeavyTrip>; passes: Map<string, number> }
>();

/**
 * Heavy vehicle passes a day on each segment, in its busier direction, keyed by segment id;
 * segments no truck crosses are absent. Trips whose districts have no road node, or whose roads
 * are cut, stay off the roads. The result holds until the roads or the day's trips change.
 */
export function heavyPasses(world: World): ReadonlyMap<string, number> {
	let trips = wasteTruckTrips(world);
	let network = world.network();
	let cached = PASSES.get(network);
	if (cached !== undefined && cached.trips === trips) return cached.passes;
	let passes = routeTrips(world, trips);
	PASSES.set(network, { trips, passes });
	return passes;
}

/**
 * Routes `trips` at free flow. Roads run both ways, so every trip is loaded from whichever of its
 * ends roots the most trips, outbound or back along that root's tree, and a city's few depots and
 * disposal sites root nearly all of them.
 */
function routeTrips(world: World, trips: ReadonlyArray<HeavyTrip>): Map<string, number> {
	let passes = new Map<string, number>();
	if (trips.length === 0) return passes;
	let segments = Object.values(world.data.roads.segments).sort((a, b) => compareIds(a.id, b.id));
	let ids = Object.keys(world.data.roads.nodes).sort(compareIds);
	let indexOf = new Map(ids.map((id, index) => [id, index]));
	let minutes = Float64Array.from(segments, (segment) => segmentMinutes(world, segment));
	let network = indexedNetwork(
		ids.length,
		segments.map((segment) => ({
			from: indexOf.get(segment.from) ?? 0,
			to: indexOf.get(segment.to) ?? 0,
			freeFlow: 0,
			capacity: 0,
			meters: segmentMeters(world, segment),
		})),
	);
	let nodeOf = districts(world).map((district) =>
		district.node === null ? -1 : (indexOf.get(district.node) ?? -1),
	);
	let ends = new Map<number, number>();
	for (let trip of trips) {
		ends.set(trip.from, (ends.get(trip.from) ?? 0) + trip.perDay);
		ends.set(trip.to, (ends.get(trip.to) ?? 0) + trip.perDay);
	}
	let byRoot = new Map<number, HeavyTrip[]>();
	for (let trip of trips) {
		let root = (ends.get(trip.from) ?? 0) >= (ends.get(trip.to) ?? 0) ? trip.from : trip.to;
		byRoot.set(root, [...(byRoot.get(root) ?? []), trip]);
	}
	let tree = shortestTree(ids.length);
	let load = {
		forward: new Float64Array(segments.length),
		back: new Float64Array(segments.length),
	};
	let costs = { forward: minutes, back: minutes };
	let outbound = new Float64Array(ids.length);
	let inbound = new Float64Array(ids.length);
	for (let [root, rooted] of [...byRoot].sort(([a], [b]) => a - b)) {
		let source = nodeOf[root] ?? -1;
		if (source < 0) continue;
		let targets: Array<readonly [number, number]> = [];
		for (let trip of rooted) {
			let outward = trip.from === root;
			let node = nodeOf[outward ? trip.to : trip.from] ?? -1;
			if (node < 0) continue;
			let side = outward ? outbound : inbound;
			side[node] = (side[node] ?? 0) + trip.perDay;
			targets.push([node, 1]);
		}
		if (targets.length > 0) {
			loadOrigin(network, costs, source, outbound, tree, load, inbound, targets);
		}
		for (let [node] of targets) outbound[node] = 0;
		for (let index = 0; index < tree.touchedCount; index++) inbound[tree.touched[index] ?? 0] = 0;
	}
	for (let [index, segment] of segments.entries()) {
		let busier = Math.max(load.forward[index] ?? 0, load.back[index] ?? 0);
		if (busier > 0) passes.set(segment.id, busier);
	}
	return passes;
}
