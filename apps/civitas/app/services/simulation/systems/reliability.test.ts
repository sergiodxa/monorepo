/**
 * Tests for the reliability system's wear: standing buildings and road segments start new and
 * wear month by month, a game with wear off keeps everything as built, and plants fail into
 * repairs as often as the game's breakdown setting says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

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

	test("plants fail and go out of service for repairs, more with frequent breakdowns", () => {
		let outages = (failures: "off" | "frequent") => {
			let sim = createSmallWorld(
				{ settings: { ...DEFAULT_SETTINGS, failures } },
				{ trackChanges: false },
			);
			buildStarterUtilities(sim, layoutStarterCity(sim));
			let seen = 0;
			for (let month = 1; month <= 60; month++) {
				sim.advanceTo(month * MONTH);
				seen += sim.world.buildings().filter((building) => building.outage !== undefined).length;
			}
			return seen;
		};
		expect(outages("frequent")).toBeGreaterThan(0);
		expect(outages("off")).toBe(0);
	});

	test("an unfunded maintenance budget wears public buildings faster", () => {
		let rates = (funded: number) => {
			let sim = createSmallWorld({}, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			sim.execute({
				type: "enact-policy",
				actor: sim.player,
				policy: "asset-maintenance/budget",
				parameters: { funded },
			});
			sim.advanceTo(2 * MONTH);
			let account = sim.world.data.governments[sim.player]?.account;
			return sim.world
				.buildings()
				.filter((building) => building.owner === account)
				.map((building) => building.condition?.rate ?? 0);
		};
		let full = rates(1);
		let none = rates(0);
		expect(full.length).toBeGreaterThan(0);
		for (let [index, rate] of none.entries()) expect(rate).toBeGreaterThan(full[index] ?? Infinity);
	});
});
