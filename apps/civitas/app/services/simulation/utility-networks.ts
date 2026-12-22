/**
 * Power lines, water mains, sewers and drains as networks of their own, saved and traced like
 * roads. A building is served by the components whose lines run along its edge, so cutting a
 * road leaves power on and cutting a line takes it off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";
import type { Network, NetworkNode, NetworkSegment, Roads } from "./road-graph";

import { tileKey } from "./geometry";
import { TileLayer } from "./layer";
import { NetworkGraph, segmentTiles, sortById, traceNetwork } from "./road-graph";

/** Every utility network a world keeps; sewers and drains start empty until sanitation. */
export const UTILITY_NETWORKS = ["electricity", "water", "sewer", "drain"] as const;

/** One utility network's name. */
export type UtilityNetwork = (typeof UTILITY_NETWORKS)[number];

/** A line, main, sewer or drain between two nodes. */
export interface UtilitySegment extends NetworkSegment {
	/** "<prefix>s-<n>". A split keeps it on the part holding the old first step. */
	id: string;
	/** A design from `UTILITY_DESIGNS`. */
	design: string;
	/** Buried along any tile, or overhead, which may also cross open land and water. */
	placement: "buried" | "overhead";
	/** The government that owns it and pays its upkeep. */
	owner: string;
}

/** One utility network as saved. */
export type UtilityLines = Network<NetworkNode, UtilitySegment>;

/** Every utility network as saved, keyed by name. */
export type Utilities = Record<UtilityNetwork, UtilityLines>;

/** A line or pipe design, with what a metre of it costs to lay. */
export interface UtilityDesign {
	id: string;
	network: UtilityNetwork;
	name: string;
	costPerMeter: number;
}

/** The design each network lays by default, which its layer code 1 stands for. */
export const UTILITY_DESIGNS: Readonly<Record<UtilityNetwork, UtilityDesign>> = {
	electricity: {
		id: "feeder",
		network: "electricity",
		name: "Distribution feeder",
		costPerMeter: 6,
	},
	water: { id: "water-main", network: "water", name: "Water main", costPerMeter: 9 },
	sewer: { id: "sewer-main", network: "sewer", name: "Sewer main", costPerMeter: 12 },
	drain: { id: "storm-drain", network: "drain", name: "Storm drain", costPerMeter: 10 },
};

/** Id prefixes per network, so ids of different networks never collide in a save. */
const PREFIXES: Readonly<Record<UtilityNetwork, { node: string; segment: string }>> = {
	electricity: { node: "en", segment: "es" },
	water: { node: "wn", segment: "ws" },
	sewer: { node: "sn", segment: "ss" },
	drain: { node: "dn", segment: "ds" },
};

/** What tracing one utility network reads. */
export interface UtilityTraceInput {
	network: UtilityNetwork;
	layer: TileLayer;
	previous: UtilityLines;
	anchors: ReadonlyArray<Point>;
	/** The government that owns a newly laid segment sampled at `tile`. */
	ownerOf(tile: Point): string;
	nextId(prefix: string): string;
}

/** One utility network as a graph whose components pool supply. */
export type UtilityGraph = NetworkGraph<UtilitySegment>;

/** Every network empty. */
export function emptyUtilities(): Utilities {
	return {
		electricity: emptyLines(),
		water: emptyLines(),
		sewer: emptyLines(),
		drain: emptyLines(),
	};
}

/** One empty network. */
function emptyLines(): UtilityLines {
	return { nodes: {}, segments: {} };
}

/** Traces a utility layer into nodes and segments, keeping each kept segment's attributes. */
export function traceUtility(input: UtilityTraceInput): UtilityLines {
	let traced = traceNetwork({
		layer: input.layer,
		previous: input.previous,
		anchors: input.anchors,
		prefixes: PREFIXES[input.network],
		nextId: (prefix) => input.nextId(prefix),
	});
	let nodes: Record<string, NetworkNode> = {};
	for (let { id, tile } of traced.nodes) nodes[id] = { id, x: tile.x, y: tile.y };
	let segments: Record<string, UtilitySegment> = {};
	for (let { id, from, to, via, sample, old } of traced.segments) {
		segments[id] = {
			id,
			from,
			to,
			via,
			design: old?.design ?? UTILITY_DESIGNS[input.network].id,
			placement: old?.placement ?? "buried",
			owner: old?.owner ?? input.ownerOf(sample),
		};
	}
	return { nodes: sortById(nodes), segments: sortById(segments) };
}

/** Paints a network onto an empty layer, code 1 on every tile it covers. */
export function paintUtility(lines: UtilityLines, layer: TileLayer) {
	for (let node of Object.values(lines.nodes)) layer.set(node, 1);
	for (let segment of Object.values(lines.segments)) {
		for (let tile of segmentTiles(lines, segment)) layer.set(tile, 1);
	}
}

/** What laying lines under every road reads. */
export interface UnderRoadsInput {
	roads: Roads;
	width: number;
	height: number;
	chunkSize: number;
	anchors: ReadonlyArray<Point>;
	nextId(prefix: string): string;
}

/**
 * Lays power and water under every road, each line owned by the road above it, so a world saved
 * before utility networks existed serves exactly the buildings its roads served.
 */
export function utilitiesUnderRoads(input: UnderRoadsInput): Utilities {
	let layer = new TileLayer(input.width, input.height, 0, input.chunkSize);
	let owners = new Map<string, string>();
	for (let segment of Object.values(input.roads.segments)) {
		for (let tile of segmentTiles(input.roads, segment)) {
			layer.set(tile, 1);
			if (!owners.has(tileKey(tile))) owners.set(tileKey(tile), segment.owner);
		}
	}
	for (let node of Object.values(input.roads.nodes)) layer.set(node, 1);
	let lay = (network: UtilityNetwork): UtilityLines =>
		traceUtility({
			network,
			layer,
			previous: emptyLines(),
			anchors: input.anchors,
			ownerOf: (tile) => owners.get(tileKey(tile)) ?? "",
			nextId: (prefix) => input.nextId(prefix),
		});
	return { ...emptyUtilities(), electricity: lay("electricity"), water: lay("water") };
}
