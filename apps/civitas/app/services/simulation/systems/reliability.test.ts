/**
 * Tests for the reliability system's wear: standing buildings and road segments start new and
 * wear month by month, and a game with wear off keeps everything as built.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH } from "../calendar";
import { conditionAt, FULL_CONDITION } from "../reliability";
import { DEFAULT_SETTINGS } from "../settings";

describe("reliability", () => {
	test("operating buildings and road segments wear from their first month", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		sim.advanceTo(12 * MONTH);

		let operating = sim.world.buildings().filter((building) => building.status === "operating");
		expect(operating.length).toBeGreaterThan(0);
		for (let building of operating) {
			expect(building.condition?.rate).toBeGreaterThan(0);
			expect(conditionAt(building.condition!, sim.world.data.time)).toBeLessThan(FULL_CONDITION);
		}
		let segments = Object.values(sim.world.data.roads.segments);
		expect(segments.length).toBeGreaterThan(0);
		for (let segment of segments) expect(segment.condition?.rate).toBeGreaterThan(0);
	});

	test("with wear off everything keeps its full condition", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, wear: "off" } },
			{ trackChanges: false },
		);
		layoutStarterCity(sim);
		sim.advanceTo(12 * MONTH);

		for (let building of sim.world.buildings()) {
			if (building.condition === undefined) continue;
			expect(conditionAt(building.condition, sim.world.data.time)).toBe(FULL_CONDITION);
		}
	});
});
