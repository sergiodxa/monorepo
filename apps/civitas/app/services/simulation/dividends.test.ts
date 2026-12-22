/**
 * Tests for dividends: businesses keep a reserve of months of their spending, pay a share of
 * what is above it mostly to households, and keep everything at a fixed pace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { GameSettings } from "./settings";

import {
	businessSpending,
	HOUSEHOLD_OWNED_SHARE,
	householdOwnedShare,
	PAYOUT_SHARE,
	payDividends,
	RESERVE_MONTHS,
	RESIDENT_OWNED_SHARE,
} from "./dividends";
import { DEFAULT_SETTINGS } from "./settings";

/**
 * A small world at `growthPace` and `ownership` whose businesses hold `funds` and spent `spent`
 * this month.
 */
function businessesWith(
	funds: number,
	spent: number,
	growthPace: GameSettings["growthPace"] = "normal",
	ownership: GameSettings["ownership"] = "residents",
): Simulation {
	let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, growthPace, ownership } });
	let { businesses, external } = sim.world.data.city;
	sim.world.transfer(businesses, external, sim.world.balance(businesses), "test-drain");
	sim.world.transfer(external, businesses, funds + spent, "test-funds");
	sim.world.transfer(businesses, external, spent, "test-spending");
	sim.world.data.ledger.current[businesses] = { "test-spending": -spent };
	return sim;
}

describe("payDividends", () => {
	test("pays a share of what is above the reserve, mostly to households", () => {
		let sim = businessesWith(1_000_000, 100_000);
		let { businesses, external, households } = sim.world.data.city;
		let households0 = sim.world.balance(households);
		let external0 = sim.world.balance(external);

		payDividends(sim.world);

		let payout = Math.floor((1_000_000 - RESERVE_MONTHS * 100_000) * PAYOUT_SHARE);
		let local = Math.floor(payout * HOUSEHOLD_OWNED_SHARE);
		expect(sim.world.balance(businesses)).toBe(1_000_000 - payout);
		expect(sim.world.balance(households) - households0).toBe(local);
		expect(sim.world.balance(external) - external0).toBe(payout - local);
	});

	test("pays nothing while businesses hold less than their reserve", () => {
		let sim = businessesWith(500_000, 100_000);

		payDividends(sim.world);

		expect(sim.world.balance(sim.world.data.city.businesses)).toBe(500_000);
	});

	test("a fixed pace keeps every profit with the businesses", () => {
		let sim = businessesWith(1_000_000, 100_000, "fixed");

		payDividends(sim.world);

		expect(sim.world.balance(sim.world.data.city.businesses)).toBe(1_000_000);
	});
});

describe("businessSpending", () => {
	test("counts only what businesses paid out this month", () => {
		let sim = businessesWith(0, 0);
		let { businesses } = sim.world.data.city;
		sim.world.data.ledger.current[businesses] = { wages: -300, rent: 500, upkeep: -200 };

		expect(businessSpending(sim.world)).toBe(500);
	});
});

describe("householdOwnedShare", () => {
	test("residents take a fifth of dividends, and saves from before take four fifths", () => {
		let outside = businessesWith(1_000_000, 100_000, "normal", "mostly-outside");
		let before = businessesWith(1_000_000, 100_000);

		expect(householdOwnedShare(outside.world)).toBe(RESIDENT_OWNED_SHARE);
		expect(householdOwnedShare(before.world)).toBe(HOUSEHOLD_OWNED_SHARE);
	});
});
