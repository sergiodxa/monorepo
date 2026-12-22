/**
 * The map's attention marks: a building off the road network is flagged only when what it offers
 * needs a street, so a park inside a block is drawn without an alert.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Building } from "~/app/services/simulation/types";

import { needsAttention } from "./renderer";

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
