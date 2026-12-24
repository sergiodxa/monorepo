/**
 * The map's attention marks: a building off the road network is flagged only when what it offers
 * needs a street, so a park inside a block is drawn without an alert; and the neighbourhood names
 * it writes, one per live neighbourhood, kept current by the engine's neighbourhood changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Neighbourhood } from "~/app/services/simulation/neighbourhoods";
import type { Building } from "~/app/services/simulation/types";

import { Simulation } from "~/app/services/simulation/engine";

import { needsAttention } from "./attention";
import { fullness } from "./basin-art";
import { neighbourhoodLabels } from "./renderer";
import { applyChanges, createView } from "./view";

/** An operating, fully served building of `type` that no street reaches. */
function offTheRoad(type: string): Building {
	return {
		id: "b-1",
		type,
		x: 0,
		y: 0,
		width: 2,
		height: 2,
		owner: "a-city",
		status: "operating",
		network: null,
		connected: false,
		service: { electricity: 1, water: 1 },
		residents: 0,
		workers: 0,
	};
}

describe("needsAttention", () => {
	test("leaves a park without a street unmarked and flags a house without one", () => {
		expect(needsAttention(offTheRoad("park"))).toBe(false);
		expect(needsAttention(offTheRoad("house"))).toBe(true);
	});
});

/** A city-named neighbourhood pinned at `x`,`y`. */
function named(id: string, name: string, x: number, y: number): Neighbourhood {
	return { id, name, anchor: { x, y }, feature: null, namedBy: "city", founded: 0 };
}

describe("neighbourhoodLabels", () => {
	test("labels live neighbourhoods in the area and follows renames and merges", () => {
		let view = createView(Simulation.create({ seed: "labels", width: 32, height: 24 }).snapshot());
		let area = { x: 0, y: 0, width: 16, height: 16 };
		applyChanges(view, [
			{ type: "neighbourhood", event: "founded", neighbourhood: named("nb-1", "Los Tilos", 4, 4) },
			{
				type: "neighbourhood",
				event: "founded",
				neighbourhood: named("nb-2", "Villa Arrieta", 8, 6),
			},
			{ type: "neighbourhood", event: "founded", neighbourhood: named("nb-3", "Ribera", 20, 20) },
		]);
		expect(neighbourhoodLabels(view, area).map((label) => label.name)).toEqual([
			"Los Tilos",
			"Villa Arrieta",
		]);
		applyChanges(view, [
			{
				type: "neighbourhood",
				event: "renamed",
				neighbourhood: { ...named("nb-1", "Barrio Norte", 4, 4), namedBy: "player" },
			},
			{
				type: "neighbourhood",
				event: "merged",
				neighbourhood: { ...named("nb-2", "Villa Arrieta", 8, 6), mergedInto: "nb-1" },
			},
		]);
		expect(neighbourhoodLabels(view, area)).toEqual([
			{ id: "nb-1", name: "Barrio Norte", at: { x: 4, y: 4 } },
		]);

		applyChanges(view, [{ type: "neighbourhood-labels", labels: { "nb-1": { x: 9, y: 10 } } }]);
		expect(neighbourhoodLabels(view, area)).toEqual([
			{ id: "nb-1", name: "Barrio Norte", at: { x: 9, y: 10 } },
		]);
		applyChanges(view, [{ type: "neighbourhood-labels", labels: {} }]);
		expect(neighbourhoodLabels(view, area)).toEqual([]);
	});
});

test("reads a reservoir's fill as a share of its capacity, kept between empty and full", () => {
	expect(fullness({ capacity: 400, stored: 100 })).toBe(0.25);
	expect(fullness({ capacity: 400, stored: 900 })).toBe(1);
	expect(fullness({ capacity: 0, stored: 0 })).toBe(1);
});
