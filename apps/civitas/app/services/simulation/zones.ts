/**
 * Districts and the travel between them: the map divides into one district per chunk, each
 * reached through the road node nearest its centre, and the fastest free-flow route over the
 * road graph gives the road distance and minutes between every pair, for land and travel models.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";
import type { RoadGraph, RoadSegment } from "./road-graph";
import type { World } from "./world";

import { compareIds } from "./graph";
import { freeFlowMinutes, ROAD_DESIGNS } from "./roads";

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

/** Free-flow travel between districts along the fastest road route, `km[from][to]`. */
export interface TravelSkims {
	districts: District[];
	/** Road kilometres; Infinity where no road joins the two, 0 within one district. */
	km: number[][];
	/** Minutes at free flow, with the same Infinity and 0 rules. */
	minutes: number[][];
}

/** Skims already measured, per road graph, which the world replaces whenever a road changes. */
const SKIMS = new WeakMap<RoadGraph, TravelSkims>();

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
 * Road km and free-flow minutes between every pair of districts, following the fastest route.
 * Measured once per road network and reused until a road changes, so callers may ask every tick.
 */
export function travelSkims(world: World): TravelSkims {
	let network = world.network();
	let cached = SKIMS.get(network);
	if (cached !== undefined) return cached;

	let tileMeters = world.data.config.tileSizeMeters;
	let lengths = new Map<string, number>();
	let lengthOf = (segment: RoadSegment) => {
		let length = lengths.get(segment.id);
		if (length === undefined) {
			length = Math.max(0, network.tilesOf(segment.id).length - 1) * tileMeters;
			lengths.set(segment.id, length);
		}
		return length;
	};
	let minutesOf = (segment: RoadSegment) => {
		let design = ROAD_DESIGNS[segment.design];
		return design === undefined ? Infinity : freeFlowMinutes(design, lengthOf(segment));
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
	SKIMS.set(network, skims);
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
