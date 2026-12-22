/**
 * A utility network's components as the flow solves them: each component's nodes and segments
 * with their capacities and losses, and the node each building or connection feeds or draws
 * at. Both are worked out once per graph, since a graph is rebuilt whenever its lines change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { FlowSegment } from "./utility-flow";
import type { UtilityGraph, UtilityLines, UtilityNetwork } from "./utility-networks";
import type { World } from "./world";

import { rectEdgeNeighbors } from "./geometry";
import { compareIds } from "./graph";
import { networkKind } from "./utility-networks";

/** The losses one segment may have at most, however long, so every segment passes something. */
const MAX_SEGMENT_LOSS = 0.9;

/** One component's nodes, in id order, and its segments as the flow sees them, in id order. */
export interface ComponentParts {
	nodes: string[];
	segments: FlowSegment[];
}

/** Each graph's components, split once. */
const PARTS = new WeakMap<UtilityGraph, Map<number, ComponentParts>>();

/** Each graph's attachment node per building id. */
const ATTACHED = new WeakMap<UtilityGraph, Map<string, string | null>>();

/**
 * Splits a network into its components. A segment carries its design's capacity and loses its
 * design's loss per kilometre over its length in tiles, never more than `MAX_SEGMENT_LOSS`.
 */
export function componentParts(
	network: UtilityNetwork,
	graph: UtilityGraph,
	lines: UtilityLines,
	tileSizeMeters: number,
): Map<number, ComponentParts> {
	let cached = PARTS.get(graph);
	if (cached !== undefined) return cached;
	let designs = new Map(networkKind(network).designs.map((design) => [design.id, design]));
	let parts = new Map<number, ComponentParts>();
	let partOf = (component: number) => {
		let part = parts.get(component) ?? { nodes: [], segments: [] };
		parts.set(component, part);
		return part;
	};
	for (let node of Object.values(lines.nodes).sort((a, b) => compareIds(a.id, b.id))) {
		let component = graph.componentOf(node);
		if (component !== null) partOf(component).nodes.push(node.id);
	}
	for (let segment of Object.values(lines.segments).sort((a, b) => compareIds(a.id, b.id))) {
		let start = lines.nodes[segment.from];
		let component = start === undefined ? null : graph.componentOf(start);
		if (component === null) continue;
		let design = designs.get(segment.design);
		let steps = Math.max(1, graph.tilesOf(segment.id).length - 1);
		let km = (steps * tileSizeMeters) / 1_000;
		partOf(component).segments.push({
			id: segment.id,
			from: segment.from,
			to: segment.to,
			capacity: design?.capacity ?? 0,
			loss: Math.min(MAX_SEGMENT_LOSS, (design?.lossPerKm ?? 0) * km),
		});
	}
	PARTS.set(graph, parts);
	return parts;
}

/**
 * The node a building feeds or draws at: the nearer end of the first segment, in id order,
 * running along its edge in the component it reaches; null off every line.
 */
export function attachmentOf(
	graph: UtilityGraph,
	lines: UtilityLines,
	building: Rect & { id: string },
): string | null {
	let cache = ATTACHED.get(graph) ?? new Map<string, string | null>();
	ATTACHED.set(graph, cache);
	let cached = cache.get(building.id);
	if (cached !== undefined) return cached;
	let component = graph.accessOf(building);
	let node: string | null = null;
	if (component !== null) {
		for (let tile of rectEdgeNeighbors(building)) {
			if (graph.componentOf(tile) !== component) continue;
			node = nodeNear(graph, lines, tile);
			if (node !== null) break;
		}
	}
	cache.set(building.id, node);
	return node;
}

/** Each graph's line nodes along every edge of a building, by building id. */
const EDGE_NODES = new WeakMap<UtilityGraph, Map<string, string[]>>();

/**
 * Every line node along `building`'s edge in its component, in id order: where a large work
 * feeds its lines, so its output leaves over every line that touches it.
 */
export function edgeNodesOf(
	graph: UtilityGraph,
	lines: UtilityLines,
	building: Rect & { id: string },
): string[] {
	let cache = EDGE_NODES.get(graph) ?? new Map<string, string[]>();
	EDGE_NODES.set(graph, cache);
	let cached = cache.get(building.id);
	if (cached !== undefined) return cached;
	let component = graph.accessOf(building);
	let found = new Set<string>();
	if (component !== null) {
		for (let tile of rectEdgeNeighbors(building)) {
			if (graph.componentOf(tile) !== component) continue;
			let node = nodeNear(graph, lines, tile);
			if (node !== null) found.add(node);
		}
	}
	let nodes = [...found].sort(compareIds);
	cache.set(building.id, nodes);
	return nodes;
}

/** The nearer end of the first segment, in id order, covering `tile`; null with no line there. */
export function nodeNear(graph: UtilityGraph, lines: UtilityLines, tile: Point): string | null {
	let [id] = [...graph.segmentsAt(tile)].sort(compareIds);
	if (id === undefined) return null;
	let segment = lines.segments[id];
	if (segment === undefined) return null;
	let tiles = graph.tilesOf(id);
	let at = tiles.findIndex((step) => step.x === tile.x && step.y === tile.y);
	return at * 2 < tiles.length - 1 ? segment.from : segment.to;
}

/** Where one government's lines meet another's on a network: who could supply whom there. */
export interface Crossing {
	/** The two owners, in id order; supply may flow either way. */
	from: string;
	to: string;
	node: string;
	component: number;
	/** The smaller of the two sides' largest line capacities at the node. */
	capacity: number;
}

/**
 * Every node where segments of two owners meet, for each pair of owners there, ordered by
 * component and node; what a service contract between governments could carry.
 */
export function crossings(world: World, network: UtilityNetwork): Crossing[] {
	let graph = world.utilityNetwork(network);
	let lines = world.data.utilities[network];
	let designs = new Map(networkKind(network).designs.map((design) => [design.id, design]));
	let byNode = new Map<string, Map<string, number>>();
	for (let segment of Object.values(lines.segments)) {
		let capacity = designs.get(segment.design)?.capacity ?? 0;
		for (let node of [segment.from, segment.to]) {
			let owners = byNode.get(node) ?? new Map<string, number>();
			byNode.set(node, owners);
			owners.set(segment.owner, Math.max(owners.get(segment.owner) ?? 0, capacity));
		}
	}
	let found: Crossing[] = [];
	for (let [node, owners] of byNode) {
		let tile = lines.nodes[node];
		let component = tile === undefined ? null : graph.componentOf(tile);
		if (component === null || owners.size < 2) continue;
		let sorted = [...owners].sort((a, b) => compareIds(a[0], b[0]));
		sorted.forEach(([from, fromCapacity], index) => {
			for (let [to, toCapacity] of sorted.slice(index + 1)) {
				found.push({ from, to, node, component, capacity: Math.min(fromCapacity, toCapacity) });
			}
		});
	}
	return found.sort((a, b) => a.component - b.component || compareIds(a.node, b.node));
}
