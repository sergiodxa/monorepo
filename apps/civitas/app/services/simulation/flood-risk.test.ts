/**
 * Tests for the flood-risk map: an open land pit shows standing water in a 100-year storm and
 * no more in a 10-year one, hazards off clears the map, and the map is rebuilt only after the
 * world's tiles change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { floodRisk } from "./flood-risk";
import { PRESETS } from "./settings";

/** A small world with a 2 m pit ringed by 6 m ground at (20, 10). */
function worldWithPit(hazards: "on" | "off" = "on") {
	let sim = createSmallWorld(
		{ settings: { ...PRESETS.realistic, hazards } },
		{ trackChanges: false },
	);
	for (let y = 9; y <= 11; y++) {
		for (let x = 19; x <= 21; x++) {
			sim.world.setTile("elevation", { x, y }, x === 20 && y === 10 ? 1 : 3);
		}
	}
	return sim.world;
}

describe("floodRisk", () => {
	test("an open land pit holds water in a 100-year storm, and no more in a 10-year one", () => {
		let world = worldWithPit();
		let risk = floodRisk(world);
		let pit = 10 * risk.width + 20;

		expect(risk.hundredYear[pit]).toBeGreaterThan(0);
		expect(risk.tenYear[pit]).toBeLessThanOrEqual(risk.hundredYear[pit] ?? 0);
		expect(risk.hundredYear[10 * risk.width + 19]).toBe(0);
	});

	test("with hazards off nothing is at risk", () => {
		let risk = floodRisk(worldWithPit("off"));

		expect(risk.hundredYear.every((depth) => depth === 0)).toBe(true);
	});

	test("is rebuilt only after a tile changes", () => {
		let world = worldWithPit();
		let first = floodRisk(world);
		expect(floodRisk(world)).toBe(first);

		world.setTile("elevation", { x: 20, y: 10 }, 3);
		let second = floodRisk(world);
		expect(second).not.toBe(first);
		let pit = 10 * second.width + 20;
		expect(second.hundredYear[pit]).toBeLessThan((first.hundredYear[pit] ?? 0) / 4);
	});
});
