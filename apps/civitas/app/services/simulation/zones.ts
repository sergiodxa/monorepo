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

	let lengths = new Map<string, number>();
	let lengthOf = (segment: RoadSegment) => {
		let length = lengths.get(segment.id);
		if (length === undefined) {
			length = segmentMeters(world, segment);
			lengths.set(segment.id, length);
		}
		return length;
	};
	let minutesOf = (segment: RoadSegment) => {
		let design = ROAD_DESIGNS[segment.design];
		if (design === undefined || isClosed(world, segment)) return Infinity;
		let potholes = potholesOf(world, segment);
		let free = freeFlowMinutes(design, lengthOf(segment), 1 - potholes.speedLoss);
		if (!congested) return free;
		return bprMinutes(free, segment.flow, directionCapacity(design, 1 - potholes.capacityLoss));
	};

	let all = districts(world);
	let km: number[][] = [];
	let minutes: number[][] = [];
	for (let from of all) {
		let kmRow = all.map((to) => (to.index === from.index ? 0 : Infinity));
		let minutesRow = [...kmRow];
		km.push(kmRow);
		minutes.push(minutesRow);
		if (from.node === null) continue;
		let paths = network.graph.shortestPaths(from.node, minutesOf);
		for (let to of all) {
			if (to.index === from.index || to.node === null) continue;
			let time = paths.distance.get(to.node);
			if (time === undefined) continue;
			minutesRow[to.index] = time;
			kmRow[to.index] = routeMeters(network, paths.via, to.node, lengthOf) / 1_000;
		}
	}
	let skims = { districts: all, km, minutes };
	cache.set(kind, { flows, skims });
	return skims;
}

/** The metres along the tree of `via` from its source to `target`. */
function routeMeters(
	network: RoadGraph,
	via: ReadonlyMap<string, string>,
	target: string,
	lengthOf: (segment: RoadSegment) => number,
): number {
	let meters = 0;
	let node = target;
	let edgeId = via.get(node);
	while (edgeId !== undefined) {
		let segment = network.graph.edge(edgeId);
		if (segment === undefined) break;
		meters += lengthOf(segment);
		node = segment.from === node ? segment.to : segment.from;
		edgeId = via.get(node);
	}
	return meters;
}
