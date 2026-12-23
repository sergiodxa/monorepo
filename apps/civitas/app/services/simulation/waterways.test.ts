/**
 * Tests for navigable water: the sea and the estuary take boats; the river, too narrow for them,
 * and dry land do not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { isSea } from "./elevation";
import { Simulation } from "./engine";
import { riverCourse } from "./river-quality";
import { isNavigable } from "./waterways";

describe("navigable water", () => {
	test("the sea takes boats; the river and dry land do not", () => {
		let sim = Simulation.create({ seed: "growth", width: 512, height: 384 });
		for (let tile of riverCourse(sim.world).tiles) {
			expect(isNavigable(sim.world, tile)).toBe(isSea(sim.world, tile));
		}
		let sea = { x: 511, y: 383 };
		expect(isSea(sim.world, sea)).toBe(true);
		expect(isNavigable(sim.world, sea)).toBe(true);
		let land = riverCourse(sim.world).tiles[0] ?? { x: 0, y: 0 };
		expect(isNavigable(sim.world, { x: land.x, y: land.y - 20 })).toBe(false);
	});
});
