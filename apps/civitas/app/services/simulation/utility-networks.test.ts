/**
 * Utility networks traced from their own layer: lines keep their ids and owners through edits,
 * and a world's roads lay a line of each kind under them when a save predates utilities.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { coreContent } from "~/app/services/content/core";

import type { Point } from "./geometry";
import type { UtilityLines } from "./utility-networks";

import { ROAD } from "./catalog";
import { TileLayer } from "./layer";
import { NetworkGraph, emptyRoads, traceRoads } from "./road-graph";
import {
	emptyUtilities,
	networkKind,
	networkListings,
	paintUtility,
	traceUtility,
	utilitiesUnderRoads,
} from "./utility-networks";

/** A counter-backed id source, as the world's. */
function ids(start = 1) {
	let next = start;
	return (prefix: string) => `${prefix}-${next++}`;
}

/** A 20 by 20 layer with code 1 on every given tile. */
function lines(tiles: Point[]): TileLayer {
	let layer = new TileLayer(20, 20, 0, 32);
	for (let tile of tiles) layer.set(tile, 1);
	return layer;
}

/** The tiles of row `y` from `x0` to `x1`. */
function row(y: number, x0: number, x1: number): Point[] {
	return Array.from({ length: x1 - x0 + 1 }, (_, index) => ({ x: x0 + index, y }));
}

/** Traces an electricity layer owned by "city". */
function trace(layer: TileLayer, previous: UtilityLines = emptyUtilities().electricity, start = 1) {
	return traceUtility({
		network: "electricity",
		layer,
		previous,
		anchors: [],
		ownerOf: () => "city",
		nextId: ids(start),
	});
}

describe("traceUtility", () => {
	test("lays one feeder segment along a run, owned and buried", () => {
		let traced = trace(lines(row(2, 1, 6)));
		let segments = Object.values(traced.segments);
		expect(segments).toHaveLength(1);
		expect(segments[0]).toMatchObject({ design: "feeder", placement: "buried", owner: "city" });
		expect(segments[0]?.id.startsWith("es-")).toBe(true);
	});

	test("a cut splits the component, and a building on each side is served apart", () => {
		let layer = lines(row(2, 1, 9));
		let whole = NetworkGraph.build(trace(layer), 20, 20);
		let west = { x: 1, y: 3, width: 1, height: 1 };
		let east = { x: 9, y: 3, width: 1, height: 1 };
		expect(whole.accessOf(west)).toBe(whole.accessOf(east));
		layer.set({ x: 5, y: 2 }, 0);
		let cut = NetworkGraph.build(trace(layer), 20, 20);
		expect(cut.accessOf(west)).not.toBe(cut.accessOf(east));
	});

	test("a kept segment keeps its owner and design through an edit elsewhere", () => {
		let layer = lines(row(2, 1, 6));
		for (let tile of row(2, 1, 6)) layer.set(tile, 2);
		let first = trace(layer);
		let [id] = Object.keys(first.segments);
		let segment = first.segments[id ?? ""];
		if (segment === undefined) throw new Error("No segment traced");
		expect(segment).toMatchObject({ design: "transmission-line", placement: "overhead" });
		segment.owner = "region";
		layer.set({ x: 15, y: 15 }, 1);
		let after = traceUtility({
			network: "electricity",
			layer,
			previous: first,
			anchors: [],
			ownerOf: () => "city",
			nextId: ids(10),
		});
		expect(after.segments[id ?? ""]).toMatchObject({
			owner: "region",
			design: "transmission-line",
		});
	});

	test("painting a traced network gives back the layer, a change of design included", () => {
		let layer = lines(row(2, 1, 9));
		for (let tile of row(2, 5, 9)) layer.set(tile, 2);
		let traced = trace(layer);
		let designs = Object.values(traced.segments).map((segment) => segment.design);
		expect(new Set(designs)).toEqual(new Set(["feeder", "transmission-line"]));
		let painted = new TileLayer(layer.width, layer.height, 0, layer.chunkSize);
		paintUtility("electricity", traced, painted);
		for (let tile of row(2, 0, 10)) expect(painted.get(tile)).toBe(layer.get(tile));
	});
});

describe("NETWORKS", () => {
	test("a street's power and water lines carry a city of 100,000 residents through one segment", () => {
		let perResident = { electricity: 0.8, water: 0.25 };
		for (let network of ["electricity", "water"] as const) {
			let street = networkKind(network).designs[0];
			expect(street?.capacity).toBeGreaterThanOrEqual(100_000 * perResident[network]);
		}
	});
});

describe("utilitiesUnderRoads", () => {
	test("lays power and water under every road, owned by the road, leaving sewers empty", () => {
		let transport = new TileLayer(20, 20, 0, 32);
		for (let tile of row(4, 0, 12)) transport.set(tile, ROAD.street);
		let roads = traceRoads({
			transport,
			previous: emptyRoads(),
			anchors: [{ x: 0, y: 4 }],
			groundAt: () => 0,
			ownerOf: () => "city",
			nextId: ids(),
		});
		let utilities = utilitiesUnderRoads({
			roads,
			width: 20,
			height: 20,
			chunkSize: 32,
			anchors: [{ x: 0, y: 4 }],
			nextId: ids(100),
			settings: { gas: "off" },
		});
		let road = NetworkGraph.build(roads, 20, 20);
		let power = NetworkGraph.build(utilities.electricity, 20, 20);
		let water = NetworkGraph.build(utilities.water, 20, 20);
		let lot = { x: 6, y: 5, width: 2, height: 2 };
		expect(power.accessOf(lot)).toBe(road.accessOf(lot));
		expect(water.accessOf(lot)).toBe(road.accessOf(lot));
		expect(Object.values(utilities.water.segments).every((s) => s.owner === "city")).toBe(true);
		expect(utilities.sewer.segments).toEqual({});
		expect(utilities.drain.segments).toEqual({});
		expect(utilities.internet.segments).toEqual({});
		expect(utilities.gas.segments).toEqual({});
	});
});

describe("networkListings", () => {
	test("lists every network with the building types that produce it or take it in", () => {
		let listings = networkListings(coreContent());
		expect(listings.map((listing) => listing.id)).toEqual([
			"electricity",
			"water",
			"sewer",
			"drain",
			"internet",
			"gas",
		]);
		expect(listings[0]?.producers.length).toBeGreaterThan(0);
		expect(listings[1]?.producers.length).toBeGreaterThan(0);
		expect(listings[2]?.producers).toEqual([
			"sewageOutfall",
			"liftStation",
			"sewageLagoons",
			"treatmentPlantSmall",
			"treatmentPlant",
			"treatmentPlantLarge",
			"pretreatmentWorks",
		]);
		expect(listings[3]?.producers).toEqual([]);
	});
});
