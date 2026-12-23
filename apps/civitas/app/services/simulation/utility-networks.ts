/**
 * Power lines, water mains, sewers and drains as networks of their own, saved and traced like
 * roads. A building is served by the components whose lines run along its edge, so cutting a
 * road leaves power on and cutting a line takes it off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ContentSet } from "~/app/services/content/load";

import type { Point } from "./geometry";
import type { Network, NetworkNode, NetworkSegment, Roads } from "./road-graph";

import { tileKey } from "./geometry";
import { TileLayer } from "./layer";
import { NetworkGraph, segmentTiles, sortById, traceNetwork } from "./road-graph";

/** A line or pipe design a network lays, with what a metre of it costs. */
export interface UtilityDesign {
	id: string;
	name: string;
	costPerMeter: number;
	/** Overhead lines may cross water and open land on poles or towers; buried ones may not. */
	placement: "buried" | "overhead";
	/**
	 * The most it carries, in its network's rate unit. A street's feeder and main carry a city of
	 * about 100,000 residents through one segment, so only larger cities need trunk lines.
	 */
	capacity: number;
	/** The share of what enters it that a kilometre loses: line heating, or leaks in a main. */
	lossPerKm: number;
}

/**
 * One network kind as catalog data: what it carries, how it is metered and laid, and which
 * building capabilities produce and draw it. Saves, commands and tracing read only this list,
 * so a new network is a new entry.
 */
export interface NetworkKind {
	id: string;
	name: string;
	/** The flow unit capabilities rate it in, and the meter's unit for one hour of that flow. */
	unit: { rate: string; metered: string; perHour: number };
	/** The first design is the one a street lays; code n on its layer stands for the nth. */
	designs: ReadonlyArray<UtilityDesign>;
	/** Whether a new street lays this network under it unless policy says by hand. */
	alongStreets: boolean;
	/** The capability that rates a building's output, if any building produces it. */
	production?: "electricityProduction" | "waterProduction" | "internetProduction" | "gasProduction";
	/** The capability that rates a building's draw. */
	demand?: "electricityDemand" | "waterDemand" | "internetDemand" | "gasDemand";
	/** The game setting that switches this network off; one without is always on. */
	setting?: "internet" | "gas";
	/** Id prefixes for nodes and segments, unique across networks so save ids never collide. */
	prefixes: { node: string; segment: string };
}

/** Every network a world keeps, in the order systems solve them: power before the pumps. */
export const NETWORKS = [
	{
		id: "electricity",
		name: "Electricity",
		unit: { rate: "kW", metered: "kWh", perHour: 1 },
		designs: [
			{
				id: "feeder",
				name: "Distribution feeder",
				costPerMeter: 6,
				placement: "buried",
				capacity: 100_000,
				lossPerKm: 0.01,
			},
			{
				id: "transmission-line",
				name: "Transmission line",
				costPerMeter: 40,
				placement: "overhead",
				capacity: 1_000_000,
				lossPerKm: 0.002,
			},
		],
		alongStreets: true,
		production: "electricityProduction",
		demand: "electricityDemand",
		prefixes: { node: "en", segment: "es" },
	},
	{
		id: "water",
		name: "Water",
		unit: { rate: "m³/day", metered: "m³", perHour: 1 / 24 },
		designs: [
			{
				id: "water-main",
				name: "Water main",
				costPerMeter: 9,
				placement: "buried",
				capacity: 30_000,
				lossPerKm: 0.005,
			},
			{
				id: "trunk-main",
				name: "Trunk main",
				costPerMeter: 35,
				placement: "buried",
				capacity: 300_000,
				lossPerKm: 0.002,
			},
		],
		alongStreets: true,
		production: "waterProduction",
		demand: "waterDemand",
		prefixes: { node: "wn", segment: "ws" },
	},
	{
		id: "sewer",
		name: "Sewer",
		unit: { rate: "m³/day", metered: "m³", perHour: 1 / 24 },
		designs: [
			{
				id: "sewer-main",
				name: "Sewer main",
				costPerMeter: 12,
				placement: "buried",
				capacity: 30_000,
				lossPerKm: 0,
			},
		],
		alongStreets: false,
		prefixes: { node: "sn", segment: "ss" },
	},
	{
		id: "drain",
		name: "Storm drain",
		unit: { rate: "m³/day", metered: "m³", perHour: 1 / 24 },
		designs: [
			{
				id: "storm-drain",
				name: "Storm drain",
				costPerMeter: 10,
				placement: "buried",
				capacity: 60_000,
				lossPerKm: 0,
			},
		],
		alongStreets: false,
		prefixes: { node: "dn", segment: "ds" },
	},
	{
		id: "internet",
		name: "Internet",
		unit: { rate: "Mbps", metered: "GB", perHour: 0.45 },
		designs: [
			{
				id: "fibre",
				name: "Fibre",
				costPerMeter: 4,
				placement: "buried",
				capacity: 100_000,
				lossPerKm: 0,
			},
			{
				id: "backbone-fibre",
				name: "Backbone fibre",
				costPerMeter: 15,
				placement: "buried",
				capacity: 10_000_000,
				lossPerKm: 0,
			},
		],
		alongStreets: false,
		production: "internetProduction",
		demand: "internetDemand",
		setting: "internet",
		prefixes: { node: "in", segment: "is" },
	},
	{
		id: "gas",
		name: "Gas",
		unit: { rate: "m³/day", metered: "m³", perHour: 1 / 24 },
		designs: [
			{
				id: "gas-main",
				name: "Gas main",
				costPerMeter: 8,
				placement: "buried",
				capacity: 60_000,
				lossPerKm: 0.001,
			},
			{
				id: "gas-transmission",
				name: "Gas transmission main",
				costPerMeter: 45,
				placement: "buried",
				capacity: 2_000_000,
				lossPerKm: 0.0005,
			},
		],
		alongStreets: false,
		production: "gasProduction",
		demand: "gasDemand",
		setting: "gas",
		prefixes: { node: "gn", segment: "gs" },
	},
] as const satisfies ReadonlyArray<NetworkKind>;

/** One network's id. */
export type UtilityNetwork = (typeof NETWORKS)[number]["id"];

/** Every network's id, in solving order. */
export const UTILITY_NETWORKS: ReadonlyArray<UtilityNetwork> = NETWORKS.map((kind) => kind.id);

/** A network's catalog entry. */
export function networkKind(network: UtilityNetwork): NetworkKind {
	return NETWORKS.find((kind) => kind.id === network) ?? NETWORKS[0];
}

/** A network's catalog entry with the building types that produce it, as a menu lists them. */
export interface NetworkListing extends NetworkKind {
	producers: string[];
}

/**
 * Every network with its producers among the loaded content, in solving order; water's include
 * the storage tanks, which give back what they hold when the network runs short, and the
 * sewer's are the outfalls and treatment works that take in what it collects.
 */
export function networkListings(content: ContentSet): NetworkListing[] {
	return NETWORKS.map((kind: NetworkKind) => ({
		...kind,
		producers: Object.values(content.buildings)
			.filter(
				(type) =>
					(kind.production !== undefined && (type.capabilities[kind.production] ?? 0) > 0) ||
					(kind.id === "water" && (type.capabilities.waterStorage ?? 0) > 0) ||
					(kind.id === "sewer" &&
						(type.outfall === true ||
							(type.capabilities.wastewaterTreatment ?? 0) > 0 ||
							(type.capabilities.wastewaterLift ?? 0) > 0)),
			)
			.map((type) => type.id),
	}));
}

/** A line, main, sewer or drain between two nodes. */
export interface UtilitySegment extends NetworkSegment {
	/** Prefixed per network. A split keeps it on the part holding the old first step. */
	id: string;
	/** One of its network's designs. */
	design: string;
	/** Buried along any tile, or overhead, which may also cross open land and water. */
	placement: "buried" | "overhead";
	/** The government that owns it and pays its upkeep. */
	owner: string;
}

/** One utility network as saved. */
export type UtilityLines = Network<UtilityNode, UtilitySegment>;

/**
 * A junction, end or change of design on a network. It keeps the design laid on its own tile, so
 * a save repaints the same layer and a one-step segment between two designs keeps its own.
 */
export interface UtilityNode extends NetworkNode {
	design: string;
}

/** Every utility network as saved, keyed by id. */
export type Utilities = Record<UtilityNetwork, UtilityLines>;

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
	let utilities = {} as Utilities;
	for (let network of UTILITY_NETWORKS) utilities[network] = emptyLines();
	return utilities;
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
		prefixes: networkKind(input.network).prefixes,
		nextId: (prefix) => input.nextId(prefix),
	});
	let kind = networkKind(input.network);
	let nodes: Record<string, UtilityNode> = {};
	for (let { id, tile } of traced.nodes) {
		let design = designOfCode(kind, input.layer.get(tile)).id;
		nodes[id] = { id, x: tile.x, y: tile.y, design };
	}
	let segments: Record<string, UtilitySegment> = {};
	for (let { id, from, to, via, sample, old } of traced.segments) {
		let design = designOfCode(kind, input.layer.get(sample), old?.design);
		segments[id] = {
			id,
			from,
			to,
			via,
			design: design.id,
			placement: design.placement,
			owner: old?.owner ?? input.ownerOf(sample),
		};
	}
	return { nodes: sortById(nodes), segments: sortById(segments) };
}

/**
 * Paints a network onto an empty layer with each node's and segment's design code. Saves from
 * before nodes kept a design paint them with the network's first.
 */
export function paintUtility(network: UtilityNetwork, lines: UtilityLines, layer: TileLayer) {
	let kind = networkKind(network);
	for (let node of Object.values(lines.nodes)) layer.set(node, designCode(kind, node.design));
	for (let segment of Object.values(lines.segments)) {
		let code = designCode(kind, segment.design);
		let tiles = segmentTiles(lines, segment);
		for (let index = 1; index < tiles.length - 1; index++) {
			let tile = tiles[index];
			if (tile !== undefined) layer.set(tile, code);
		}
	}
}

/** A design's code on its network's layer: its position in the catalog from 1, else 1. */
export function designCode(kind: NetworkKind, design: string | undefined): number {
	let index = kind.designs.findIndex((entry) => entry.id === design);
	return index === -1 ? 1 : index + 1;
}

/** The design a layer code stands for; a code no design has keeps `fallback` or the first. */
function designOfCode(kind: NetworkKind, code: number, fallback?: string): UtilityDesign {
	let first = kind.designs[0] ?? {
		id: "",
		name: "",
		costPerMeter: 0,
		placement: "buried",
		capacity: 0,
		lossPerKm: 0,
	};
	return kind.designs[code - 1] ?? kind.designs.find((entry) => entry.id === fallback) ?? first;
}

/** What laying lines under every road reads. */
export interface UnderRoadsInput {
	roads: Roads;
	width: number;
	height: number;
	chunkSize: number;
	anchors: ReadonlyArray<Point>;
	nextId(prefix: string): string;
	/** The game's settings, which switch some networks off; absent keys leave them on. */
	settings: Partial<Record<"internet" | "gas", "on" | "off">>;
}

/**
 * Lays every network streets carry under every road, each line owned by the road above it, so a
 * world saved before utility networks existed serves exactly the buildings its roads served.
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
	let utilities = emptyUtilities();
	for (let kind of NETWORKS) {
		if (kind.alongStreets && networkOn(input.settings, kind.id)) utilities[kind.id] = lay(kind.id);
	}
	return utilities;
}

/** Whether a game lays and solves `kind`: always, unless its setting is switched off. */
export function networkOn(
	settings: Partial<Record<"internet" | "gas", "on" | "off">>,
	network: UtilityNetwork,
): boolean {
	let setting = networkKind(network).setting;
	return setting === undefined || settings[setting] !== "off";
}
