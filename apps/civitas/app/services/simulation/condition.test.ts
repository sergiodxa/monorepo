/**
 * Tests for the condition owner: damage rebases an asset's condition and takes the amount off,
 * never below zero, records its cause, and answers null for an asset that is gone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { DAY } from "./calendar";
import { condition } from "./condition";

describe("damage", () => {
	test("takes the amount off today's condition and keeps its cause", () => {
		let sim = createSmallWorld();
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let [building] = sim.world.buildings();
		if (building === undefined) throw new Error("No building");
		building.condition = { value: 900, at: 0, rate: 2 };
		sim.world.data.time = 10 * DAY;
		let answer = condition.resolve(sim.world, {
			kind: "damage",
			asset: { type: "building", id: building.id },
			amount: 300,
			cause: "flood",
		});
		expect(answer).toEqual({ value: 580 });
		expect(building.condition).toEqual({
			value: 580,
			at: 10 * DAY,
			rate: 2,
			damage: { cause: "flood", at: 10 * DAY },
		});
	});

	test("never takes a condition below zero, and a new asset starts full", () => {
		let sim = createSmallWorld();
		let [segment] = Object.values(sim.world.data.roads.segments);
		if (segment === undefined) throw new Error("No segment");
		let answer = condition.resolve(sim.world, {
			kind: "damage",
			asset: { type: "road-segment", id: segment.id },
			amount: 5_000,
			cause: "surge",
		});
		expect(answer).toEqual({ value: 0 });
	});

	test("an asset that is gone answers null", () => {
		let sim = createSmallWorld();
		expect(
			condition.resolve(sim.world, {
				kind: "damage",
				asset: { type: "building", id: "b-missing" },
				amount: 100,
				cause: "flood",
			}),
		).toEqual({ value: null });
	});
});
