/**
 * Where a click on the map snaps for a bus line, and the order the engine's route segments are
 * drawn in, whichever way each segment was stored.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Roads } from "~/app/services/simulation/road-graph";

import { BUS_LINE_COLORS, busLineColor, nearestNode, routeCorners } from "./bus-route";

/** A segment between two nodes with no turns, in the given stored direction. */
function segment(id: string, from: string, to: string) {
	return {
		id,
		from,
		to,
		via: [],
		design: "street-2",
		structure: "at-grade" as const,
		owner: "g-city",
		street: "eo-1",
		flow: 0,
	};
}

/** Three junctions along a street, x 0, 10 and 20, with an L-shaped spur to (20, 10). */
const ROADS: Roads = {
	nodes: {
		"rn-a": { id: "rn-a", x: 0, y: 0, elevation: 0, design: "street-2" },
		"rn-b": { id: "rn-b", x: 10, y: 0, elevation: 0, design: "street-2" },
		"rn-c": { id: "rn-c", x: 20, y: 0, elevation: 0, design: "street-2" },
		"rn-d": { id: "rn-d", x: 30, y: 10, elevation: 0, design: "street-2" },
	},
	segments: {
		"rs-1": segment("rs-1", "rn-b", "rn-a"),
		"rs-2": segment("rs-2", "rn-b", "rn-c"),
		"rs-3": { ...segment("rs-3", "rn-d", "rn-c"), via: [{ x: 30, y: 0 }] },
	},
};

describe("nearestNode", () => {
	test("snaps a click to the closest junction within reach", () => {
		expect(nearestNode(ROADS, { x: 9, y: 1 }, 4)).toBe("rn-b");
		expect(nearestNode(ROADS, { x: 18, y: 2 }, 4)).toBe("rn-c");
	});

	test("ignores a click far from every junction", () => {
		expect(nearestNode(ROADS, { x: 5, y: 8 }, 4)).toBeNull();
	});
});

describe("routeCorners", () => {
	test("draws segments end to end from the first stop, turning those stored backwards", () => {
		expect(routeCorners(ROADS, ["rs-1", "rs-2", "rs-3"])).toEqual([
			{ x: 0, y: 0 },
			{ x: 10, y: 0 },
			{ x: 20, y: 0 },
			{ x: 30, y: 0 },
			{ x: 30, y: 10 },
		]);
	});

	test("runs the same route the other way when it starts at the far end", () => {
		expect(routeCorners(ROADS, ["rs-3", "rs-2", "rs-1"])).toEqual([
			{ x: 30, y: 10 },
			{ x: 30, y: 0 },
			{ x: 20, y: 0 },
			{ x: 10, y: 0 },
			{ x: 0, y: 0 },
		]);
	});

	test("skips a segment the mirror no longer holds", () => {
		expect(routeCorners(ROADS, ["rs-9", "rs-2"])).toEqual([
			{ x: 10, y: 0 },
			{ x: 20, y: 0 },
		]);
	});
});

describe("busLineColor", () => {
	test("colours lines in the order they were drawn, the tenth after the ninth", () => {
		let ids = Array.from({ length: 10 }, (_, index) => `tl-${index + 1}`);
		let view = { busLines: Object.fromEntries(ids.map((id) => [id, {}])) } as Parameters<
			typeof busLineColor
		>[0];
		expect(busLineColor(view, "tl-1")).toBe(BUS_LINE_COLORS[0]);
		expect(busLineColor(view, "tl-9")).toBe(BUS_LINE_COLORS[0]);
		expect(busLineColor(view, "tl-10")).toBe(BUS_LINE_COLORS[1]);
	});
});
