/**
 * Tests for roads as a saved graph: tracing nodes and segments from tiles, ids that survive
 * extensions, splits and merges, painting back the same layer, and old saves migrating with
 * every component unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Point } from "./geometry";
import type { Roads } from "./road-graph";
import type { WorldStateV17 } from "./types";

import { ROAD } from "./catalog";
import { TileLayer } from "./layer";
import { emptyRoads, paintRoads, RoadGraph, segmentTiles, traceRoads } from "./road-graph";
import { World } from "./world";

/** Traces `layer` after `previous`, counting ids from `start`. */
function trace(layer: TileLayer, previous: Roads = emptyRoads(), start = 1): Roads {
	let next = start;
	return traceRoads({
		transport: layer,
		previous,
		anchors: [],
		groundAt: () => 0,
		ownerOf: (road) => (road === ROAD.highway ? "nation" : "city"),
		nextId: (prefix) => `${prefix}-${next++}`,
	});
}

/** A 20 by 20 layer with streets on `tiles`. */
function streets(tiles: Point[], size = 20): TileLayer {
	let layer = new TileLayer(size, size);
	for (let tile of tiles) layer.set(tile, ROAD.street);
	return layer;
}

/** The tiles of a horizontal run on row `y` from `x0` to `x1`, inclusive. */
function row(y: number, x0: number, x1: number): Point[] {
	return Array.from({ length: x1 - x0 + 1 }, (_, index) => ({ x: x0 + index, y }));
}

describe("traceRoads", () => {
	test("reads only the road tiles' chunks, so a big map with a short road traces cheaply", () => {
		let layer = streets(row(700, 10, 40), 1_420);
		let reads = 0;
		let get = layer.get.bind(layer);
		layer.get = (point) => {
			reads += 1;
			return get(point);
		};

		let roads = trace(layer);

		expect(Object.keys(roads.segments).length).toBeGreaterThan(0);
		expect(reads).toBeLessThan(2_000);
	});

	test("finds roads in row order across chunks, as a full scan would", () => {
		let layer = streets([...row(40, 2, 6), ...row(3, 50, 54), ...row(3, 2, 6)], 64);
		let nodes = Object.values(trace(layer).nodes).map(({ x, y }) => `${x},${y}`);

		expect(nodes).toEqual(["2,3", "6,3", "50,3", "54,3", "2,40", "6,40"]);
	});

	test("a straight street is one segment between its two ends", () => {
		let roads = trace(streets(row(2, 1, 6)));
		expect(Object.values(roads.nodes).map(({ x, y }) => ({ x, y }))).toEqual([
			{ x: 1, y: 2 },
			{ x: 6, y: 2 },
		]);
		let [segment] = Object.values(roads.segments);
		expect(segment).toMatchObject({ via: [], design: "street-2", owner: "city", flow: 0 });
		expect(segment === undefined ? 0 : segmentTiles(roads, segment).length).toBe(6);
	});

	test("a bend is a turning tile of the segment, and a junction splits it", () => {
		let bend = trace(streets([...row(2, 1, 4), { x: 4, y: 3 }, { x: 4, y: 4 }]));
		expect(Object.values(bend.segments).map((segment) => segment.via)).toEqual([[{ x: 4, y: 2 }]]);
		let tee = trace(streets([...row(2, 1, 7), { x: 4, y: 3 }, { x: 4, y: 4 }]));
		expect(Object.keys(tee.segments)).toHaveLength(3);
	});

	test("a ring with no junction gets one node on its first tile and one looping segment", () => {
		let ring = [...row(1, 1, 3), ...row(3, 1, 3), { x: 1, y: 2 }, { x: 3, y: 2 }];
		let roads = trace(streets(ring));
		let nodes = Object.values(roads.nodes);
		expect(nodes.map(({ x, y }) => ({ x, y }))).toEqual([{ x: 1, y: 1 }]);
		let [segment] = Object.values(roads.segments);
		expect(segment?.from).toBe(segment?.to);
	});

	test("a road crossing a chunk border is split there", () => {
		let roads = trace(streets(row(1, 28, 36), 64));
		let xs = Object.values(roads.nodes).map((node) => node.x);
		expect(xs).toEqual([28, 31, 32, 36]);
	});

	test("extending a street keeps its id, and a junction keeps it on the part with its first step", () => {
		let layer = streets(row(2, 1, 6));
		let first = trace(layer);
		let [id] = Object.keys(first.segments);
		for (let tile of row(2, 7, 9)) layer.set(tile, ROAD.street);
		let extended = trace(layer, first, 10);
		expect(Object.keys(extended.segments)).toEqual([id]);

		layer.set({ x: 4, y: 3 }, ROAD.street);
		let split = trace(layer, extended, 20);
		let kept = split.segments[id ?? ""];
		expect(kept === undefined ? [] : segmentTiles(split, kept)[0]).toEqual({ x: 1, y: 2 });
		expect(Object.keys(split.segments)).toHaveLength(3);
	});

	test("removing a junction merges the two halves under the lower id", () => {
		let layer = streets([...row(2, 1, 7), { x: 4, y: 3 }]);
		let before = trace(layer);
		layer.set({ x: 4, y: 3 }, ROAD.none);
		let after = trace(layer, before, 10);
		let lowest = Object.keys(before.segments).sort()[0];
		expect(Object.keys(after.segments)).toEqual([lowest]);
	});

	test("painting the traced roads gives back the same layer, highways included", () => {
		let layer = streets([...row(2, 1, 9), { x: 5, y: 3 }, { x: 5, y: 4 }]);
		for (let tile of row(6, 0, 9)) layer.set(tile, ROAD.highway);
		layer.set({ x: 5, y: 5 }, ROAD.street);
		let roads = trace(layer);
		let painted = new TileLayer(20, 20);
		paintRoads(roads, painted);
		expect(painted.toJSON()).toEqual(layer.toJSON());
		let highway = Object.values(roads.segments).find((segment) => segment.owner === "nation");
		expect(highway?.design).toBe("motorway-6");
	});
});

describe("RoadGraph", () => {
	test("numbers components in row-major order of their first tile", () => {
		let layer = streets([...row(5, 1, 4), ...row(1, 10, 12), { x: 2, y: 9 }]);
		let graph = RoadGraph.build(trace(layer), 20, 20);
		expect(graph.componentCount).toBe(3);
		expect(graph.componentOf({ x: 11, y: 1 })).toBe(0);
		expect(graph.componentOf({ x: 3, y: 5 })).toBe(1);
		expect(graph.componentOf({ x: 2, y: 9 })).toBe(2);
		expect(graph.componentOf({ x: 0, y: 0 })).toBeNull();
		expect(graph.accessOf({ x: 1, y: 6, width: 2, height: 2 })).toBe(1);
	});
});

describe("saved roads", () => {
	test("a version 17 save migrates to segments with its layer and components unchanged", () => {
		let world = World.create();
		for (let tile of [...row(40, 32, 60), { x: 45, y: 41 }, { x: 45, y: 42 }]) {
			world.setTile("transport", tile, ROAD.street);
		}
		let { roads, layers, ...rest } = world.toJSON();
		let transport = world.layers.transport.toJSON();
		let old: WorldStateV17 = { ...rest, version: 17, layers: { ...layers, transport } };

		let migrated = World.fromJSON(old);
		expect(migrated.data.version).toBe(world.data.version);
		expect(migrated.layers.transport.toJSON()).toEqual(transport);
		for (let y = 0; y < migrated.data.config.height; y++) {
			for (let x = 0; x < migrated.data.config.width; x++) {
				expect(migrated.network().componentOf({ x, y })).toBe(
					world.network().componentOf({ x, y }),
				);
			}
		}
		expect(Object.keys(migrated.data.roads.segments)).toHaveLength(
			Object.keys(roads.segments).length,
		);
	});

	test("a save holds no transport layer and a restore paints it back from the roads", () => {
		let world = World.create();
		for (let tile of row(30, 32, 40)) world.setTile("transport", tile, ROAD.street);
		let saved = world.toJSON();
		expect(Object.keys(saved.layers)).not.toContain("transport");
		let restored = World.fromJSON(saved);
		expect(restored.layers.transport.toJSON()).toEqual(world.layers.transport.toJSON());
		expect(restored.toJSON()).toEqual(saved);
	});
});

describe("segment attributes", () => {
	test("a segment's wear and closure survive an edit elsewhere on the network", () => {
		let layer = streets(row(2, 1, 6));
		let first = trace(layer);
		let [id] = Object.keys(first.segments);
		let segment = first.segments[id ?? ""];
		if (segment === undefined) throw new Error("No segment traced");
		segment.condition = { value: 0.7, at: 100, rate: 0.01 };
		segment.outage = { until: 500 };
		layer.set({ x: 9, y: 9 }, ROAD.street);
		let after = trace(layer, first, 10);
		expect(after.segments[id ?? ""]?.condition).toEqual(segment.condition);
		expect(after.segments[id ?? ""]?.outage).toEqual(segment.outage);
	});
});
