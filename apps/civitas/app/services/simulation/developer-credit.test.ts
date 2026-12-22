/**
 * Tests for developer credit: who may borrow and how much, money lent and returned only by
 * transfers, monthly payments that clear the principal, and arrears that stop new lending.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { GameSettings } from "./settings";

import {
	borrowFor,
	canFund,
	CREDIT_RATE,
	CREDIT_TERM_MONTHS,
	creditOf,
	repayUnspent,
	serviceCredit,
} from "./developer-credit";
import { DEFAULT_SETTINGS } from "./settings";

/** A small world at `growthPace` whose businesses hold exactly `funds` centavos. */
function withFunds(funds: number, growthPace: GameSettings["growthPace"] = "normal"): Simulation {
	let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, growthPace } });
	let { businesses, external } = sim.world.data.city;
	sim.world.transfer(businesses, external, sim.world.balance(businesses), "test-drain");
	sim.world.transfer(external, businesses, funds, "test-funds");
	return sim;
}

describe("canFund", () => {
	test("a fixed pace funds only what businesses hold", () => {
		let sim = withFunds(90_000, "fixed");

		expect(canFund(sim.world, 90_000)).toBe(true);
		expect(canFund(sim.world, 100_000)).toBe(false);
		expect(borrowFor(sim.world, 100_000)).toBe(0);
	});

	test("a growing pace funds a building once businesses hold 30% of it", () => {
		let sim = withFunds(30_000);

		expect(canFund(sim.world, 100_000)).toBe(true);
		expect(canFund(sim.world, 100_001)).toBe(false);
	});
});

describe("borrowFor", () => {
	test("lends exactly what businesses lack, from outside lenders, and records it owed", () => {
		let sim = withFunds(40_000);
		let { businesses } = sim.world.data.city;

		let lent = borrowFor(sim.world, 100_000);

		expect(lent).toBe(60_000);
		expect(sim.world.balance(businesses)).toBe(100_000);
		expect(creditOf(sim.world)).toEqual({ outstanding: 60_000, arrears: 0 });
		expect(sim.world.data.ledger.current[businesses]?.["developer-credit"]).toBe(60_000);
	});

	test("lends nothing when businesses already hold the outlay", () => {
		let sim = withFunds(100_000);

		expect(borrowFor(sim.world, 100_000)).toBe(0);
		expect(creditOf(sim.world).outstanding).toBe(0);
	});

	test("credit for a building that did not start goes back as though never lent", () => {
		let sim = withFunds(40_000);
		let { businesses } = sim.world.data.city;

		repayUnspent(sim.world, borrowFor(sim.world, 100_000));

		expect(sim.world.balance(businesses)).toBe(40_000);
		expect(creditOf(sim.world).outstanding).toBe(0);
	});
});

describe("serviceCredit", () => {
	test("each month pays interest and a term's share of the principal", () => {
		let sim = withFunds(400_000);
		borrowFor(sim.world, 1_000_000);
		let principal = 600_000;

		serviceCredit(sim.world);

		let interest = Math.ceil((principal * CREDIT_RATE) / 12);
		let share = Math.ceil(principal / CREDIT_TERM_MONTHS);
		expect(creditOf(sim.world)).toEqual({ outstanding: principal - share, arrears: 0 });
		expect(sim.world.balance(sim.world.data.city.businesses)).toBe(1_000_000 - interest - share);
	});

	test("what businesses cannot pay becomes arrears, which stop new credit until paid", () => {
		let sim = withFunds(40_000);
		let { businesses, external } = sim.world.data.city;
		borrowFor(sim.world, 100_000);
		sim.world.transfer(businesses, external, sim.world.balance(businesses), "test-drain");

		serviceCredit(sim.world);

		let { arrears, outstanding } = creditOf(sim.world);
		expect(arrears).toBeGreaterThan(0);
		expect(outstanding).toBeGreaterThan(60_000);
		sim.world.transfer(external, businesses, 1_000_000, "test-funds");
		expect(canFund(sim.world, 2_000_000)).toBe(false);

		serviceCredit(sim.world);

		expect(creditOf(sim.world).arrears).toBe(0);
		expect(canFund(sim.world, 2_000_000)).toBe(true);
	});
});
