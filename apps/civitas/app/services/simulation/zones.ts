/**
 * Districts and the travel between them: the map divides into one district per chunk, each
 * reached through the road node nearest its centre, and the fastest route over the road graph,
 * slowed by each segment's last peak-hour flow, gives the distance and minutes between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";
import type { RoadGraph, RoadSegment } from "./road-graph";
import type { World } from "./world";

import { compareIds } from "./graph";
import { growTree, indexedNetwork, shortestTree } from "./road-assignment";
import { pavementCondition, potholesOf } from "./road-wear";
import { directionCapacity, freeFlowMinutes, ROAD_DESIGNS } from "./roads";
import { bprMinutes } from "./traffic";

/** One district: a chunk of the map and the road node trips enter and leave it through. */
export interface District {
	/** Row-major over the chunk grid, the index every matrix uses. */
	index: number;
	/** The chunk's column and row. */
	column: number;
	row: number;
	/** The road node nearest the chunk's centre, or null for a district without roads. */
	node: string | null;
}

/** Travel between districts along the fastest road route, `km[from][to]`. */
export interface TravelSkims {
	districts: District[];
	/** Road kilometres; Infinity where no road joins the two, 0 within one district. */
	km: number[][];
	/** Minutes at the last peak hour's flows, or at free flow, with the same Infinity and 0 rules. */
	minutes: number[][];
}

/**
 * Skims already measured, per road graph (which the world replaces whenever a road changes) and
 * per kind, with the flows they were measured at.
 */
const SKIMS = new WeakMap<RoadGraph, Map<string, { flows: string; skims: TravelSkims }>>();

/** The district a tile lies in, as its row-major index over the chunk grid. */
export function districtOf(world: World, point: Point): number {
	let chunk = world.layers.transport.chunkSize;
	let columns = Math.ceil(world.data.config.width / chunk);
	return Math.floor(point.y / chunk) * columns + Math.floor(point.x / chunk);
}

/** Every district, with the road node nearest its centre; ties go to the lower node id. */
export function districts(world: World): District[] {
	let chunk = world.layers.transport.chunkSize;
	let columns = Math.ceil(world.data.config.width / chunk);
	let rows = Math.ceil(world.data.config.height / chunk);
	let best = new Map<number, { node: string; distance: number }>();
	for (let node of Object.values(world.data.roads.nodes)) {
		let index = districtOf(world, node);
		let column = index % columns;
		let row = Math.floor(index / columns);
		let distance = (node.x - (column + 0.5) * chunk) ** 2 + (node.y - (row + 0.5) * chunk) ** 2;
		let current = best.get(index);
		let closer =
			current === undefined ||
			distance < current.distance ||
			(distance === current.distance && compareIds(node.id, current.node) < 0);
		if (closer) best.set(index, { node: node.id, distance });
	}
	return Array.from({ length: columns * rows }, (_, index) => ({
		index,
		column: index % columns,
		row: Math.floor(index / columns),
		node: best.get(index)?.node ?? null,
	}));
}

/**
 * Road km and minutes between every pair of districts along the fastest route, each segment
 * slowed by its last peak-hour flow against its capacity. Measured once per road network and set
 * of flows, so callers may ask every tick.
 */
export function travelSkims(world: World): TravelSkims {
	return measure(world, true);
}

/** The same skims at free flow, as an empty network would give. */
export function freeFlowSkims(world: World): TravelSkims {
	return measure(world, false);
}

/** Free-flow minutes to cross a segment; Infinity for a design the catalog lacks or a closed one. */
export function segmentMinutes(world: World, segment: RoadSegment): number {
	let design = ROAD_DESIGNS[segment.design];
	if (design === undefined || isClosed(world, segment)) return Infinity;
	let speed = 1 - potholesOf(world, segment).speedLoss;
	return freeFlowMinutes(design, segmentMeters(world, segment), speed);
}

/** Whether a segment is closed for repairs at this minute, so no route may cross it. */
export function isClosed(world: World, segment: RoadSegment): boolean {
	return segment.outage !== undefined && segment.outage.until > world.data.time;
}

/** A segment's length in metres along its tiles. */
export function segmentMeters(world: World, segment: RoadSegment): number {
	let tiles = world.network().tilesOf(segment.id).length;
	return Math.max(0, tiles - 1) * world.data.config.tileSizeMeters;
}

/** Measures skims, congested or at free flow, or returns the ones measured at the same flows. */
function measure(world: World, congested: boolean): TravelSkims {
	let network = world.network();
	let segments = Object.values(world.data.roads.segments);
	let closed = segments.filter((segment) => isClosed(world, segment)).map((segment) => segment.id);
	let worn = segments.map((segment) => pavementCondition(world, segment)).join(",");
	let flows = `${congested ? segments.map((segment) => segment.flow).join(",") : ""}|${closed.join(",")}|${worn}`;
	let kind = congested ? "congested" : "free";
	let cache = SKIMS.get(network) ?? new Map<string, { flows: string; skims: TravelSkims }>();
	SKIMS.set(network, cache);
	let cached = cache.get(kind);
	if (cached !== undefined && cached.flows === flows) return cached.skims;

	let ordered = [...segments].sort((a, b) => compareIds(a.id, b.id));
	let ids = Object.keys(world.data.roads.nodes).sort(compareIds);
	let indexOf = new Map(ids.map((id, index) => [id, index]));
	let meters = new Float64Array(ordered.length);
	let cost = new Float64Array(ordered.length);
	let road = indexedNetwork(
		ids.length,
		ordered.map((segment, index) => {
			meters[index] = segmentMeters(world, segment);
			cost[index] = segmentCost(world, segment, meters[index] ?? 0, congested);
			return {
				from: indexOf.get(segment.from) ?? 0,
				to: indexOf.get(segment.to) ?? 0,
				freeFlow: 0,
				capacity: 0,
			};
		}),
	);
	let costs = { forward: cost, back: cost };
	let tree = shortestTree(ids.length);
	let routeMeters = new Float64Array(ids.length);
	let all = districts(world);
	let km: number[][] = [];
	let minutes: number[][] = [];
	for (let from of all) {
		let kmRow = all.map((to) => (to.index === from.index ? 0 : Infinity));
		let minutesRow = [...kmRow];
		km.push(kmRow);
		minutes.push(minutesRow);
		let source = from.node === null ? undefined : indexOf.get(from.node);
		if (source === undefined) continue;
		let settled = growTree(road, costs, source, tree);
		routeMeters[source] = 0;
		for (let index = 1; index < settled; index++) {
			let node = tree.order[index] ?? 0;
			let edge = tree.via[node] ?? 0;
			let parent =
				road.edgeTo[edge] === node ? (road.edgeFrom[edge] ?? 0) : (road.edgeTo[edge] ?? 0);
			routeMeters[node] = (routeMeters[parent] ?? 0) + (meters[edge] ?? 0);
		}
		for (let to of all) {
			let target = to.node === null ? undefined : indexOf.get(to.node);
			if (to.index === from.index || target === undefined) continue;
			let time = tree.distance[target] ?? Infinity;
			if (time === Infinity) continue;
			minutesRow[to.index] = time;
			kmRow[to.index] = (routeMeters[target] ?? 0) / 1_000;
		}
	}
	let skims = { districts: all, km, minutes };
	cache.set(kind, { flows, skims });
	return skims;
}

/** Minutes to cross a segment of `meters`, slowed by its last peak-hour flow when `congested`. */
function segmentCost(world: World, segment: RoadSegment, meters: number, congested: boolean) {
	let design = ROAD_DESIGNS[segment.design];
	if (design === undefined || isClosed(world, segment)) return Infinity;
	let potholes = potholesOf(world, segment);
	let free = freeFlowMinutes(design, meters, 1 - potholes.speedLoss);
	if (!congested) return free;
	return bprMinutes(free, segment.flow, directionCapacity(design, 1 - potholes.capacityLoss));
}
