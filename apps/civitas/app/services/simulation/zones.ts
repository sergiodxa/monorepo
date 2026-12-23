/**
 * Districts and the travel between them: the map divides into one district per chunk, each
 * reached through the road node nearest its centre, and the fastest route over the road graph,
 * slowed by each segment's last peak-hour flow, gives the distance and minutes between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { EdgeFlows, IndexedNetwork, Tree } from "./road-assignment";
import type { RoadGraph, RoadSegment } from "./road-graph";
import type { TravelSnapshot } from "./types";
import type { World } from "./world";

import { compareIds } from "./graph";
import { growTree, indexedNetwork, shortestTree } from "./road-assignment";
import { branchDistance, chainsOf, growChainedTree } from "./road-chains";
import { pavementCondition, potholesOf } from "./road-wear";
import { directionCapacity, freeFlowMinutes, ROAD_DESIGNS } from "./roads";
import { BPR_ALPHA, BPR_BETA, bprMinutes } from "./traffic";
import { queueSlope } from "./traffic-model";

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
	/**
	 * Minutes on empty roads along the same routes, so `minutes` less `free` is what congestion
	 * costs a trip; equal to `minutes` for a snapshot saved before free minutes were kept.
	 */
	free: number[][];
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

/** The tiles district `index` covers, its chunk cut to the map's edges. */
export function districtRect(world: World, index: number): Rect {
	let chunk = world.layers.transport.chunkSize;
	let { width, height } = world.data.config;
	let columns = Math.ceil(width / chunk);
	let x = (index % columns) * chunk;
	let y = Math.floor(index / columns) * chunk;
	return { x, y, width: Math.min(chunk, width - x), height: Math.min(chunk, height - y) };
}

/** The tile at the middle of district `index`'s chunk, whether or not a road reaches it. */
export function districtCentre(world: World, index: number): Point {
	let chunk = world.layers.transport.chunkSize;
	let columns = Math.ceil(world.data.config.width / chunk);
	return {
		x: Math.floor(((index % columns) + 0.5) * chunk),
		y: Math.floor((Math.floor(index / columns) + 0.5) * chunk),
	};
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

/**
 * Measures skims, congested or at free flow, or returns the ones measured at the same flows. A
 * large city reads the last travel snapshot measured whole, at its peak-hour flows, whichever
 * kind is asked for, so no reader pays for measuring every district at once.
 */
function measure(world: World, congested: boolean): TravelSkims {
	let measured = world.data.travel?.measured;
	if (measured != null && rollingTravel(world)) return skimsOf(world, measured);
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
	let skims = skimsOf(world, travelSnapshot(world, congested));
	cache.set(kind, { flows, skims });
	return skims;
}

/** Whether each road graph's city measures travel times on a rolling basis, worked out once. */
const ROLLING = new WeakMap<RoadGraph, boolean>();

/**
 * Whether the city is large enough that measuring every district at once would stall a tick, so
 * the travel system measures a few districts each hour from a saved snapshot instead. Readers
 * ask once per district, so the answer is kept until the roads change.
 */
export function rollingTravel(world: World): boolean {
	let network = world.network();
	let known = ROLLING.get(network);
	if (known !== undefined) return known;
	let chunk = world.layers.transport.chunkSize;
	let count =
		Math.ceil(world.data.config.width / chunk) * Math.ceil(world.data.config.height / chunk);
	let rolling = count * Object.keys(world.data.roads.nodes).length > TRAVEL_WORK.whole;
	ROLLING.set(network, rolling);
	return rolling;
}

/**
 * How much measuring travel times may cost, in road-node visits: `whole` up to which a city
 * measures every district at once, and `hourly` that a larger city spends each hour.
 */
export const TRAVEL_WORK = { whole: 2_000_000, hourly: 100_000 };

/**
 * Measures a restored large city's travel times before play resumes: the snapshot readers use,
 * taken now for a save without one, and the rows of the next one already measured, so loading
 * pays for them and no tick does.
 */
export function warmTravel(world: World) {
	if (!rollingTravel(world)) return;
	let state = world.data.travel ?? { measured: travelSnapshot(world), next: null, cursor: 0 };
	world.data.travel = state;
	if (state.measured !== null) measureTravelRows(state.measured, 0, state.measured.sources.length);
	if (state.next !== null) measureTravelRows(state.next, 0, state.cursor);
}

/**
 * The road costs travel times are measured from: every segment's ends, minutes and metres in id
 * order, and each district's entry node. Saved, it lets a measurement spread over many ticks
 * come out the same after a save and load.
 */
export function travelSnapshot(world: World, congested = true): TravelSnapshot {
	let segments = Object.values(world.data.roads.segments).sort((a, b) => compareIds(a.id, b.id));
	return {
		links: segments.map((segment) => {
			let meters = segmentMeters(world, segment);
			let free = segmentCost(world, segment, meters, false);
			let minutes = congested ? segmentCost(world, segment, meters, true) : free;
			return [segment.from, segment.to, minutes, meters, free];
		}),
		sources: districts(world).map((district) => district.node),
		segments: segments.length,
		nodes: Object.keys(world.data.roads.nodes).length,
	};
}

/** A snapshot's road network and the rows of its matrices measured so far, kept in memory. */
interface Measurement {
	road: IndexedNetwork;
	costs: EdgeFlows;
	meters: Float64Array;
	sources: Int32Array;
	tree: Tree;
	routeMeters: Float64Array;
	/** Free-flow minutes per link, and along the routes of the source last measured. */
	freeCosts: Float64Array;
	routeFree: Float64Array;
	measured: Uint8Array;
	minutes: number[][];
	km: number[][];
	free: number[][];
	/** The finished skims, one object per snapshot so readers may cache work on it. */
	skims?: TravelSkims;
}

/** Measurements per snapshot object; a restored snapshot is measured again from its saved costs. */
const MEASUREMENTS = new WeakMap<TravelSnapshot, Measurement>();

/** The snapshot's measurement, its network built on first use; rows start unmeasured. */
function measurementOf(snapshot: TravelSnapshot): Measurement {
	let found = MEASUREMENTS.get(snapshot);
	if (found !== undefined) return found;
	let names = new Set<string>();
	for (let [from, to] of snapshot.links) names.add(from).add(to);
	for (let source of snapshot.sources) if (source !== null) names.add(source);
	let ids = [...names].sort(compareIds);
	let indexOf = new Map(ids.map((id, index) => [id, index]));
	let meters = new Float64Array(snapshot.links.length);
	let cost = new Float64Array(snapshot.links.length);
	let freeCosts = new Float64Array(snapshot.links.length);
	let road = indexedNetwork(
		ids.length,
		snapshot.links.map(([from, to, minutes, length, free], index) => {
			meters[index] = length;
			cost[index] = minutes;
			freeCosts[index] = free ?? minutes;
			return { from: indexOf.get(from) ?? 0, to: indexOf.get(to) ?? 0, freeFlow: 0, capacity: 0 };
		}),
	);
	road.chains = chainsOf(
		road,
		snapshot.sources.flatMap((node) => (node === null ? [] : [indexOf.get(node) ?? -1])),
	);
	let count = snapshot.sources.length;
	let measurement: Measurement = {
		road,
		costs: { forward: cost, back: cost },
		meters,
		sources: Int32Array.from(snapshot.sources, (node) =>
			node === null ? -1 : (indexOf.get(node) ?? -1),
		),
		tree: shortestTree(ids.length),
		routeMeters: new Float64Array(ids.length),
		freeCosts,
		routeFree: new Float64Array(ids.length),
		measured: new Uint8Array(count),
		minutes: [],
		km: [],
		free: [],
	};
	for (let from = 0; from < count; from++) {
		let row = Array.from({ length: count }, (_, to) => (to === from ? 0 : Infinity));
		measurement.minutes.push(row);
		measurement.km.push([...row]);
		measurement.free.push([...row]);
	}
	MEASUREMENTS.set(snapshot, measurement);
	return measurement;
}

/** Measures the snapshot's rows from `start` up to `end`, skipping rows already measured. */
export function measureTravelRows(snapshot: TravelSnapshot, start: number, end: number) {
	let measurement = measurementOf(snapshot);
	let { road, costs, meters, sources, tree, routeMeters, freeCosts, routeFree } = measurement;
	let count = sources.length;
	for (let from = Math.max(0, start); from < Math.min(end, count); from++) {
		if (measurement.measured[from] === 1) continue;
		measurement.measured[from] = 1;
		let source = sources[from] ?? -1;
		if (source < 0) continue;
		let chains = road.chains;
		let settled =
			chains === undefined
				? growTree(road, costs, source, tree)
				: growChainedTree(road, chains, costs, source, tree);
		routeMeters[source] = 0;
		routeFree[source] = 0;
		for (let index = 1; index < settled; index++) {
			let node = tree.order[index] ?? 0;
			let edge = tree.via[node] ?? 0;
			let parent =
				road.edgeTo[edge] === node ? (road.edgeFrom[edge] ?? 0) : (road.edgeTo[edge] ?? 0);
			routeMeters[node] = (routeMeters[parent] ?? 0) + (meters[edge] ?? 0);
			routeFree[node] = (routeFree[parent] ?? 0) + (freeCosts[edge] ?? 0);
		}
		let minutesRow = measurement.minutes[from] ?? [];
		let kmRow = measurement.km[from] ?? [];
		let freeRow = measurement.free[from] ?? [];
		for (let to = 0; to < count; to++) {
			let target = sources[to] ?? -1;
			if (to === from || target < 0) continue;
			let time =
				chains === undefined ? (tree.distance[target] ?? Infinity) : branchDistance(chains, target);
			if (time === Infinity) continue;
			minutesRow[to] = time;
			kmRow[to] = (routeMeters[target] ?? 0) / 1_000;
			freeRow[to] = routeFree[target] ?? 0;
		}
	}
}

/** The snapshot's skims, measuring whatever rows are still missing. */
function skimsOf(world: World, snapshot: TravelSnapshot): TravelSkims {
	let count = snapshot.sources.length;
	measureTravelRows(snapshot, 0, count);
	let measurement = measurementOf(snapshot);
	if (measurement.skims !== undefined) return measurement.skims;
	let columns = Math.ceil(world.data.config.width / world.layers.transport.chunkSize);
	measurement.skims = {
		districts: snapshot.sources.map((node, index) => ({
			index,
			column: index % columns,
			row: Math.floor(index / columns),
			node,
		})),
		km: measurement.km,
		minutes: measurement.minutes,
		free: measurement.free,
	};
	return measurement.skims;
}

/** Minutes to cross a segment of `meters`, slowed by its last peak-hour flow when `congested`. */
function segmentCost(world: World, segment: RoadSegment, meters: number, congested: boolean) {
	let { free, peak } = segmentTimes(world, segment, segment.flow, meters);
	return congested ? peak : free;
}

/**
 * A segment's free-flow minutes and its minutes carrying `flow` cars an hour one way, with its
 * potholes' slower speed and lost capacity; both Infinity while it is closed or unknown.
 */
export function segmentTimes(
	world: World,
	segment: RoadSegment,
	flow: number,
	meters = segmentMeters(world, segment),
): { free: number; peak: number; capacity: number } {
	let design = ROAD_DESIGNS[segment.design];
	if (design === undefined || isClosed(world, segment)) {
		return { free: Infinity, peak: Infinity, capacity: 0 };
	}
	let potholes = potholesOf(world, segment);
	let free = freeFlowMinutes(design, meters, 1 - potholes.speedLoss);
	let capacity = directionCapacity(design, 1 - potholes.capacityLoss);
	let peak = bprMinutes(free, flow, capacity, {
		alpha: BPR_ALPHA,
		beta: BPR_BETA,
		slope: queueSlope(world),
	});
	return { free, peak, capacity };
}
