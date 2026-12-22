/**
 * What a building wants attention for, read from the engine's road link and service shares, and
 * how the map's markers merge as the camera pulls back so a whole district shares one marker.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Building } from "~/app/services/simulation/types";

import { attentionCauses, attentionMarkers, markerAt } from "./attention";

/** An operating apartment block at `x`,`y`, linked and fully served unless `patch` says. */
function block(id: string, x: number, y: number, patch: Partial<Building> = {}): Building {
	return {
		id,
		type: "apartments",
		x,
		y,
		width: 2,
		height: 2,
		owner: "a-city",
		status: "operating",
		network: null,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 0,
		workers: 0,
		...patch,
	};
}

describe("attentionCauses", () => {
	test("lists every cause, the most serious first", () => {
		let building = block("b", 0, 0, {
			connected: false,
			service: { electricity: 0.2, water: 0.1 },
		});
		expect(attentionCauses(building)).toEqual(["road", "power", "water"]);
	});

	test("finds nothing wrong with a linked, served block, and never faults a park for its street", () => {
		expect(attentionCauses(block("b", 0, 0))).toEqual([]);
		expect(attentionCauses(block("p", 0, 0, { type: "park", connected: false }))).toEqual([]);
	});

	test("counts no shortage on a building still going up", () => {
		let building = block("b", 0, 0, {
			status: "construction",
			service: { electricity: 0, water: 0 },
		});
		expect(attentionCauses(building)).toEqual([]);
	});
});

describe("attentionMarkers", () => {
	let district = [
		block("a", 0, 0, { connected: false }),
		block("b", 2, 0, { connected: false }),
		block("c", 4, 0, { connected: false, service: { electricity: 0, water: 1 } }),
		block("d", 6, 0),
	];

	test("zoomed out, a district shares one marker that counts each cause", () => {
		let markers = attentionMarkers({ x: 0, y: 0, zoom: 10 }, district);
		expect(markers).toHaveLength(1);
		expect(markers[0]!.causes).toEqual(["road", "power"]);
		expect(markers[0]!.counts).toEqual({ road: 3, power: 1 });
	});

	test("close up, each building wanting attention has its own marker", () => {
		let markers = attentionMarkers({ x: 0, y: 0, zoom: 48 }, district);
		expect(markers.map((marker) => marker.causes)).toEqual([["road"], ["road"], ["road", "power"]]);
	});

	test("a merged marker sits on a flagged building and answers the pointer there", () => {
		let [marker] = attentionMarkers({ x: 0, y: 0, zoom: 10 }, district);
		expect(markerAt([marker!], { x: marker!.x, y: marker!.y })).toBe(marker);
		expect(markerAt([marker!], { x: marker!.x, y: marker!.y + 40 })).toBeNull();
	});
});
