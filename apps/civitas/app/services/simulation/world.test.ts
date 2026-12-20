/**
 * Tests for the live world's bookkeeping: transfers move money without creating or destroying
 * it, bounded accounts never go below zero, the money supply stays constant across years of a
 * growing city, and the event queue runs events in the order they are due.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	buildStarterUtilities,
	createSmallWorld,
	layoutStarterCity,
	moneySupply,
} from "~/app/test/simulation";

import type { WorldStateV1 } from "./types";

import { MONTH } from "./calendar";
import { Simulation } from "./engine";
import { migrateState } from "./world";

describe("transfer", () => {
	test("moves money between accounts and books it on both sides", () => {
		let world = createSmallWorld().world;
		let { businesses, households } = world.data.city;
		let funds = world.balance(businesses);

		let moved = world.transfer(businesses, households, 1_000, "wages");

		expect(moved).toBe(1_000);
		expect(world.balance(businesses)).toBe(funds - 1_000);
		expect(world.balance(households)).toBe(1_000);
		expect(world.data.ledger.current[businesses]?.wages).toBe(-1_000);
		expect(world.data.ledger.current[households]?.wages).toBe(1_000);
	});

	test("a bounded account pays at most its balance and never goes negative", () => {
		let world = createSmallWorld().world;
		let { businesses, households } = world.data.city;
		world.transfer(businesses, households, 500, "wages");

		let moved = world.transfer(households, businesses, 2_000, "rent");

		expect(moved).toBe(500);
		expect(world.balance(households)).toBe(0);
		expect(world.transfer(households, businesses, 100, "rent")).toBe(0);
	});

	test("the external market is unbounded", () => {
		let world = createSmallWorld().world;
		let { external, households } = world.data.city;
		let before = world.balance(external);

		expect(world.transfer(external, households, 5_000_000, "exports")).toBe(5_000_000);
		expect(world.balance(external)).toBe(before - 5_000_000);
	});

	test("moves nothing for a non-positive amount, an unknown account or a self-transfer", () => {
		let world = createSmallWorld().world;
		let { businesses, households } = world.data.city;
		let before = JSON.stringify(world.toJSON());

		expect(world.transfer(businesses, households, 0, "wages")).toBe(0);
		expect(world.transfer(businesses, households, -10, "wages")).toBe(0);
		expect(world.transfer(businesses, "a-nobody", 10, "wages")).toBe(0);
		expect(world.transfer(businesses, businesses, 10, "wages")).toBe(0);
		expect(JSON.stringify(world.toJSON())).toBe(before);
	});
});

describe("money supply", () => {
	test("founding funds the treasury and developers from their funders, so the sum starts at zero", () => {
		let sim = createSmallWorld({ startingFunds: 123_000, startingInvestment: 45_000 });

		expect(sim.world.balance("a-g-ar-caba")).toBe(123_000);
		expect(sim.world.balance(sim.world.data.city.businesses)).toBe(45_000);
		expect(moneySupply(sim)).toBe(0);
	});

	test("the sum of every balance stays constant across a multi-year run", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let initial = moneySupply(sim);
		let largest = 0;

		for (let month = 1; month <= 60; month++) {
			sim.advanceTo(month * MONTH);
			expect(Math.abs(moneySupply(sim) - initial)).toBeLessThan(1e-3);
			largest = Math.max(largest, sim.world.balance(sim.world.data.city.businesses));
		}
		expect(largest).toBeGreaterThan(1_000_000);
	});
});

describe("schedule", () => {
	test("runs due events by minute, then in the order they were queued", () => {
		let world = createSmallWorld().world;
		world.schedule({ at: 300, type: "construction-complete", building: "b-late" });
		world.schedule({ at: 100, type: "construction-complete", building: "b-first" });
		world.schedule({ at: 100, type: "construction-complete", building: "b-second" });
		world.schedule({ at: 200, type: "construction-complete", building: "b-middle" });

		let due = world.takeDueEvents(200).map((event) => event.building);

		expect(due).toEqual(["b-first", "b-second", "b-middle"]);
		expect(world.data.events.map((event) => event.building)).toEqual(["b-late"]);
	});
});

describe("migrateState", () => {
	test("a version 1 save resumes with rent priced per m² of dwelling", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(2 * MONTH);
		let current = sim.snapshot();
		let { rentPerSquareMeter: _price, ...prices } = current.config.prices;
		let legacy: WorldStateV1 = {
			...current,
			version: 1,
			config: { ...current.config, prices: { ...prices, rent: 260, consumption: 420 } },
		};

		let restored = Simulation.restore(JSON.parse(JSON.stringify(legacy)) as WorldStateV1);

		expect(restored.snapshot()).toEqual(current);
		restored.advanceTo(4 * MONTH);
		sim.advanceTo(4 * MONTH);
		expect(restored.snapshot()).toEqual(sim.snapshot());
	});

	test("a current save is returned unchanged", () => {
		let state = createSmallWorld().snapshot();

		expect(migrateState(state)).toBe(state);
	});
});
