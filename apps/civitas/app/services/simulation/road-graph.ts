/**
 * Networks saved as graphs of nodes and segments, roads first: traced from the tiles a command
 * lays and painted back onto a derived tile layer on restore. Segment ids survive edits, so the
 * attributes a segment carries (owner, flow, condition, tolls) stay with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { GraphEdge } from "./graph";
import type { TileLayer } from "./layer";
import type { Condition, Outage } from "./reliability";
import type { RoadStructure } from "./roads";

import { ROAD } from "./catalog";
import { rectEdgeNeighbors, tileKey } from "./geometry";
import { compareIds, Graph } from "./graph";
import { numberStreets } from "./streets";

/** A node of any traced network: where it branches, ends, changes class or crosses a chunk. */
export interface NetworkNode {
	id: string;
	x: number;
	y: number;
}

/** A run of a traced network between two nodes, through its turning tiles. */
export interface NetworkSegment extends GraphEdge {
	via: Point[];
}

/** A saved network's nodes and segments, keyed by id. */
export interface Network<
	N extends NetworkNode = NetworkNode,
	S extends NetworkSegment = NetworkSegment,
> {
	nodes: Record<string, N>;
	segments: Record<string, S>;
}

/** A road junction, dead end, design change, external connection or chunk-border crossing. */
export interface RoadNode {
	/** "rn-<n>", from the world's id counter. */
	id: string;
	x: number;
	y: number;
	/** Deck height in metres; the ground's height for an at-grade node. */
	elevation: number;
	/** The design of the road on the node's own tile, which its segments may not share. */
	design: string;
}

/** A run of road between two nodes, following orthogonal runs through its turning tiles. */
export interface RoadSegment extends GraphEdge {
	/** "rs-<n>". A split keeps it on the part holding the old first step; a merge keeps the lower. */
	id: string;
	via: Point[];
	design: string;
	structure: RoadStructure;
	/** The government that owns the segment and pays for it. */
	owner: string;
	/** Its street's permanent number, as `parseStreet` reads it ("eo-5"); a split keeps it on both. */
	street: string;
	/** The name a player gave the segment's stretch of street, shown after the number. */
	name?: string;
	/** Peak-hour flow from the last assignment, in passenger-car units an hour. */
	flow: number;
	toll?: RoadToll;
	/** Its pavement's wear, read with `conditionAt`; none until its first month's close. */
	condition?: Condition;
	/** Closed for repairs after a failure; routes go around it until `until`. */
	outage?: Outage;
}

/** What each vehicle passing a tolled segment pays, in whole centavos, and the account paid. */
export interface RoadToll {
	car: number;
	truck: number;
	collector: string;
}

/** The saved road network. */
export type Roads = Network<RoadNode, RoadSegment>;

/** What tracing any network reads: its layer of class codes, where 0 is empty, and its past. */
export interface NetworkTraceInput<S extends NetworkSegment> {
	layer: TileLayer;
	previous: Network<NetworkNode, S>;
	/** Tiles that always hold a node, such as external connections. */
	anchors: ReadonlyArray<Point>;
	/** Id prefixes for new nodes and segments. */
	prefixes: { node: string; segment: string };
	nextId(prefix: string): string;
}

/** A traced network before its records are built: ids, tiles, and the old segment each keeps. */
export interface TracedNetwork<S extends NetworkSegment> {
	nodes: Array<{ id: string; tile: Point }>;
	segments: Array<{
		id: string;
		from: string;
		to: string;
		via: Point[];
		/** The tile whose class the segment takes: its first interior tile, or its start. */
		sample: Point;
		old: S | undefined;
	}>;
}

/** What tracing reads from the world, so a save migration can trace without a live world. */
export interface TraceInput {
	transport: TileLayer;
	previous: Roads;
	/** Tiles that always hold a node, such as external connections. */
	anchors: ReadonlyArray<Point>;
	/** The ground's height in metres on a tile. */
	groundAt(point: Point): number;
	/** The government that owns a newly laid road of this class, sampled at `tile`. */
	ownerOf(road: number, tile: Point): string;
	nextId(prefix: string): string;
}

/** Orthogonal steps in the order tracing tries them, so every trace is the same. */
const DIRECTIONS: ReadonlyArray<Point> = [
	{ x: 0, y: -1 },
	{ x: 1, y: 0 },
	{ x: 0, y: 1 },
	{ x: -1, y: 0 },
];

/** The road design each transport-layer class lays. */
const DESIGN_OF_ROAD: Readonly<Record<number, string>> = {
	[ROAD.street]: "street-2",
	[ROAD.highway]: "motorway-6",
	[ROAD.avenue]: "avenue-4",
	[ROAD.arterial]: "arterial-6",
	[ROAD.freeway]: "motorway-8",
};

/** The transport-layer class of each road design. */
const ROAD_OF_DESIGN: ReadonlyMap<string, number> = new Map(
	Object.entries(DESIGN_OF_ROAD).map(([road, design]) => [design, Number(road)]),
);

/** An empty network. */
export function emptyRoads(): Roads {
	return { nodes: {}, segments: {} };
}

/** The transport-layer class a design paints; an unknown design paints a street. */
export function roadOfDesign(design: string): number {
	return ROAD_OF_DESIGN.get(design) ?? ROAD.street;
}

/** The design a transport-layer class lays. */
export function designOfRoad(road: number): string {
	return DESIGN_OF_ROAD[road] ?? "street-2";
}

/**
 * Every tile a segment covers, from its `from` node to its `to` node; a segment whose nodes are
 * missing covers nothing.
 */
export function segmentTiles(
	roads: { nodes: Readonly<Record<string, Point>> },
	segment: NetworkSegment,
): Point[] {
	let from = roads.nodes[segment.from];
	let to = roads.nodes[segment.to];
	if (from === undefined || to === undefined) return [];
	let corners = [{ x: from.x, y: from.y }, ...segment.via, { x: to.x, y: to.y }];
	let tiles: Point[] = [corners[0] ?? { x: from.x, y: from.y }];
	for (let index = 1; index < corners.length; index++) {
		let start = corners[index - 1];
		let end = corners[index];
		if (start === undefined || end === undefined) continue;
		let dx = Math.sign(end.x - start.x);
		let dy = Math.sign(end.y - start.y);
		let current = { ...start };
		while (current.x !== end.x || current.y !== end.y) {
			current = { x: current.x + dx, y: current.y + dy };
			tiles.push(current);
		}
	}
	return tiles;
}

/** Paints every node and segment onto an empty transport layer. */
export function paintRoads(roads: Roads, transport: TileLayer) {
	for (let node of Object.values(roads.nodes)) transport.set(node, roadOfDesign(node.design));
	for (let segment of Object.values(roads.segments)) {
		let tiles = segmentTiles(roads, segment);
		let road = roadOfDesign(segment.design);
		for (let index = 1; index < tiles.length - 1; index++) {
			let tile = tiles[index];
			if (tile !== undefined) transport.set(tile, road);
		}
	}
}

/**
 * Traces a layer into nodes and segments. Nodes take the row-major order of their tiles and
 * segments the order they are walked from them, so the same tiles always give the same network;
 * a node on a tile that held one keeps its id, and segments inherit ids from those they overlap.
 */
export function traceNetwork<S extends NetworkSegment>(
	input: NetworkTraceInput<S>,
): TracedNetwork<S> {
	let traced = traceTiles(input.layer, input.anchors);
	let previousNodes = new Map(
		Object.values(input.previous.nodes).map((node) => [tileKey(node), node.id]),
	);
	let nodes = traced.nodes.map((tile) => ({
		id: previousNodes.get(tileKey(tile)) ?? input.nextId(input.prefixes.node),
		tile,
	}));
	let nodeAt = new Map(nodes.map((node) => [tileKey(node.tile), node.id]));
	let claimed = claimSegments(input.previous, traced.paths);
	let segments = traced.paths.map((path, index) => {
		let old = claimed[index];
		let start = path[0] ?? { x: 0, y: 0 };
		return {
			id: old?.id ?? input.nextId(input.prefixes.segment),
			from: nodeAt.get(tileKey(start)) ?? "",
			to: nodeAt.get(tileKey(path.at(-1) ?? start)) ?? "",
			via: turnsOf(path),
			sample: path.length > 2 && path[1] !== undefined ? path[1] : start,
			old,
		};
	});
	return { nodes, segments };
}

/**
 * Traces the transport layer into road nodes and segments, keeping each kept segment's owner,
 * street number and name, flow, toll and condition, and numbering the streets new roads make.
 */
export function traceRoads(input: TraceInput): Roads {
	let traced = traceNetwork({
		layer: input.transport,
		previous: input.previous,
		anchors: input.anchors,
		prefixes: { node: "rn", segment: "rs" },
		nextId: (prefix) => input.nextId(prefix),
	});
	let nodes: Record<string, RoadNode> = {};
	for (let { id, tile } of traced.nodes) {
		let design = designOfRoad(input.transport.get(tile));
		nodes[id] = { id, x: tile.x, y: tile.y, elevation: input.groundAt(tile), design };
	}
	let segments: Record<string, RoadSegment> = {};
	for (let { id, from, to, via, sample, old } of traced.segments) {
		let road = input.transport.get(sample);
		segments[id] = {
			id,
			from,
			to,
			via,
			design: designOfRoad(road),
			structure: "at-grade",
			owner: old?.owner ?? input.ownerOf(road, sample),
			street: old?.street ?? "",
			...(old?.name === undefined ? {} : { name: old.name }),
			flow: old?.flow ?? 0,
			...(old?.toll === undefined ? {} : { toll: old.toll }),
			...(old?.condition === undefined ? {} : { condition: old.condition }),
			...(old?.outage === undefined ? {} : { outage: old.outage }),
		};
	}
	let roads = { nodes: sortById(nodes), segments: sortById(segments) };
	numberStreets(roads);
	return roads;
}

/** Node tiles and segment paths, before any id is given. */
interface TracedTiles {
	nodes: Point[];
	paths: Point[][];
}

/**
 * Walks every road edge exactly once. A node sits where the road does not continue as a plain
 * run: a junction or dead end, a class change, an anchor, or a step into another chunk; a ring
 * with none of those gets one on its row-major first tile.
 */
/**
 * Every road tile in row order, north to south and west to east. Only the layer's allocated
 * chunks are read, so tracing costs what the roads cover rather than the whole map.
 */
function roadTilesOf(transport: TileLayer): Point[] {
	let tiles: Point[] = [];
	if (transport.fill === ROAD.none) {
		for (let { point, value } of transport.nonFill()) {
			if (value !== ROAD.none) tiles.push(point);
		}
	} else {
		for (let y = 0; y < transport.height; y++) {
			for (let x = 0; x < transport.width; x++) {
				if (transport.get({ x, y }) !== ROAD.none) tiles.push({ x, y });
			}
		}
	}
	return tiles.sort((a, b) => a.y - b.y || a.x - b.x);
}

function traceTiles(transport: TileLayer, anchors: ReadonlyArray<Point>): TracedTiles {
	let road = (point: Point) => (transport.inBounds(point) ? transport.get(point) : ROAD.none);
	let around = (point: Point) =>
		DIRECTIONS.map((step) => ({ x: point.x + step.x, y: point.y + step.y })).filter(
			(next) => road(next) !== ROAD.none,
		);
	let chunk = transport.chunkSize;
	let chunkOf = (point: Point) => `${Math.floor(point.x / chunk)},${Math.floor(point.y / chunk)}`;
	let anchorKeys = new Set(anchors.map((point) => tileKey(point)));
	let isNode = (point: Point) => {
		let next = around(point);
		if (next.length !== 2 || anchorKeys.has(tileKey(point))) return true;
		return next.some((tile) => road(tile) !== road(point) || chunkOf(tile) !== chunkOf(point));
	};

	let width = transport.width;
	let edgeKey = (a: Point, b: Point) => {
		let first = a.y * width + a.x;
		let second = b.y * width + b.x;
		return first < second ? `${first}:${second}` : `${second}:${first}`;
	};
	let nodeKeys = new Set<string>();
	let nodes: Point[] = [];
	let used = new Set<string>();
	let reached = new Set<string>();
	let paths: Point[][] = [];

	let walk = (start: Point, first: Point): Point[] => {
		let path = [start, first];
		used.add(edgeKey(start, first));
		let previous = start;
		let current = first;
		while (!nodeKeys.has(tileKey(current))) {
			let next = around(current).find(
				(tile) =>
					(tile.x !== previous.x || tile.y !== previous.y) && !used.has(edgeKey(current, tile)),
			);
			if (next === undefined) break;
			used.add(edgeKey(current, next));
			path.push(next);
			previous = current;
			current = next;
		}
		for (let tile of path) reached.add(tileKey(tile));
		return path;
	};
	let traceFrom = (node: Point) => {
		reached.add(tileKey(node));
		for (let next of around(node)) {
			if (!used.has(edgeKey(node, next))) paths.push(walk(node, next));
		}
	};

	let roadTiles = roadTilesOf(transport);
	for (let tile of roadTiles) {
		if (!isNode(tile)) continue;
		nodeKeys.add(tileKey(tile));
		nodes.push(tile);
	}
	for (let node of nodes) traceFrom(node);
	for (let tile of roadTiles) {
		if (reached.has(tileKey(tile))) continue;
		nodeKeys.add(tileKey(tile));
		nodes.push(tile);
		traceFrom(tile);
	}
	nodes.sort((a, b) => a.y - b.y || a.x - b.x);
	return { nodes, paths };
}

/**
 * The previous segment each traced path keeps, by index. A path holding an old segment's first
 * step keeps that segment first, the lowest id when several do; any other path keeps the
 * lowest-id old segment it overlaps that no path has kept yet.
 */
function claimSegments<S extends NetworkSegment>(
	previous: Network<NetworkNode, S>,
	paths: Point[][],
): Array<S | undefined> {
	let ordered = Object.values(previous.segments).sort((a, b) => compareIds(a.id, b.id));
	let firstStep = new Map<string, S[]>();
	let overlaps = new Map<string, S[]>();
	for (let segment of ordered) {
		let tiles = segmentTiles(previous, segment);
		tiles.slice(1).forEach((tile, index) => {
			let key = stepKey(tiles[index] ?? tile, tile);
			if (index === 0) firstStep.set(key, [...(firstStep.get(key) ?? []), segment]);
			overlaps.set(key, [...(overlaps.get(key) ?? []), segment]);
		});
	}

	let taken = new Set<string>();
	let claimed: Array<S | undefined> = paths.map(() => undefined);
	let claim = (candidates: Map<string, S[]>) => {
		paths.forEach((path, index) => {
			if (claimed[index] !== undefined) return;
			let best: S | undefined;
			path.slice(1).forEach((tile, step) => {
				for (let segment of candidates.get(stepKey(path[step] ?? tile, tile)) ?? []) {
					if (taken.has(segment.id)) continue;
					if (best === undefined || compareIds(segment.id, best.id) < 0) best = segment;
				}
			});
			if (best === undefined) return;
			taken.add(best.id);
			claimed[index] = best;
		});
	};
	claim(firstStep);
	claim(overlaps);
	return claimed;
}

/** An undirected step between two tiles. */
function stepKey(a: Point, b: Point): string {
	let first = tileKey(a);
	let second = tileKey(b);
	return first < second ? `${first}|${second}` : `${second}|${first}`;
}

/** The tiles where a path changes direction. */
function turnsOf(path: Point[]): Point[] {
	let turns: Point[] = [];
	for (let index = 1; index < path.length - 1; index++) {
		let before = path[index - 1];
		let here = path[index];
		let after = path[index + 1];
		if (before === undefined || here === undefined || after === undefined) continue;
		let straight = here.x - before.x === after.x - here.x && here.y - before.y === after.y - here.y;
		if (!straight) turns.push({ x: here.x, y: here.y });
	}
	return turns;
}

/** A record with its keys in id order, so a save serializes the same however it was built. */
export function sortById<T>(record: Record<string, T>): Record<string, T> {
	return Object.fromEntries(Object.entries(record).sort(([a], [b]) => compareIds(a, b)));
}

/**
 * A network as a graph with its connected components numbered from 0 in row-major order
 * of each component's first tile, so the same roads always give the same numbers. Built from the
 * saved roads and rebuilt after any road changes.
 */
export class NetworkGraph<S extends NetworkSegment = RoadSegment> {
	readonly graph: Graph<S>;
	readonly componentCount: number;
	readonly width: number;
	readonly height: number;
	#labels: Int32Array;
	#segmentsAt: Map<number, string[]>;
	#tiles: Map<string, Point[]>;

	private constructor(parts: {
		graph: Graph<S>;
		width: number;
		height: number;
		labels: Int32Array;
		count: number;
		segmentsAt: Map<number, string[]>;
		tiles: Map<string, Point[]>;
	}) {
		this.graph = parts.graph;
		this.width = parts.width;
		this.height = parts.height;
		this.#labels = parts.labels;
		this.componentCount = parts.count;
		this.#segmentsAt = parts.segmentsAt;
		this.#tiles = parts.tiles;
	}

	/** Labels every road tile of `roads` on a map of `width` by `height` with its component. */
	static build<S extends NetworkSegment>(
		roads: Network<NetworkNode, S>,
		width: number,
		height: number,
	): NetworkGraph<S> {
		let graph = Graph.from(Object.keys(roads.nodes), Object.values(roads.segments));
		let labels = new Int32Array(width * height).fill(-1);
		let named = new Int32Array(width * height).fill(-1);
		let nameIds = new Map<string, number>();
		let marked: number[] = [];
		let segmentsAt = new Map<number, string[]>();
		let tiles = new Map<string, Point[]>();
		let inside = (tile: Point) => tile.x >= 0 && tile.y >= 0 && tile.x < width && tile.y < height;
		let mark = (tile: Point, name: string | null) => {
			if (name === null || !inside(tile)) return;
			let index = tile.y * width + tile.x;
			let id = nameIds.get(name);
			if (id === undefined) {
				id = nameIds.size;
				nameIds.set(name, id);
			}
			if (named[index] === -1) marked.push(index);
			named[index] = id;
		};
		for (let node of Object.values(roads.nodes)) mark(node, graph.componentOf(node.id));
		for (let segment of Object.values(roads.segments)) {
			let name = graph.componentOf(segment.from);
			let path = segmentTiles(roads, segment);
			tiles.set(segment.id, path);
			for (let tile of path) {
				mark(tile, name);
				if (!inside(tile)) continue;
				let index = tile.y * width + tile.x;
				let here = segmentsAt.get(index);
				if (here === undefined) segmentsAt.set(index, [segment.id]);
				else here.push(segment.id);
			}
		}
		let numbers = new Int32Array(nameIds.size).fill(-1);
		let count = 0;
		for (let index of Int32Array.from(marked).sort()) {
			let id = named[index] ?? -1;
			if (id < 0) continue;
			if (numbers[id] === -1) {
				numbers[id] = count;
				count += 1;
			}
			labels[index] = numbers[id] ?? -1;
		}
		return new NetworkGraph<S>({ graph, width, height, labels, count, segmentsAt, tiles });
	}

	/** Ids of the segments covering `point`: one along a run, several at a node. */
	segmentsAt(point: Point): string[] {
		if (point.x < 0 || point.y < 0 || point.x >= this.width || point.y >= this.height) return [];
		return this.#segmentsAt.get(point.y * this.width + point.x) ?? [];
	}

	/** Every tile of a segment from its `from` node to its `to` node. */
	tilesOf(segment: string): Point[] {
		return this.#tiles.get(segment) ?? [];
	}

	/** The component of the road on `point`, or null where there is no road. */
	componentOf(point: Point): number | null {
		if (point.x < 0 || point.y < 0 || point.x >= this.width || point.y >= this.height) return null;
		let label = this.#labels[point.y * this.width + point.x] ?? -1;
		return label === -1 ? null : label;
	}

	/** The lowest-numbered component touching the footprint's edges, or null with no road beside it. */
	accessOf(footprint: Rect): number | null {
		let best: number | null = null;
		for (let tile of rectEdgeNeighbors(footprint)) {
			let component = this.componentOf(tile);
			if (component !== null && (best === null || component < best)) best = component;
		}
		return best;
	}
}

/** The road network's graph, as the world and travel models name it. */
export { NetworkGraph as RoadGraph };
