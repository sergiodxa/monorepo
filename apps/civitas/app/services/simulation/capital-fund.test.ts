/**
 * Tests for the capital fund: land premiums land in it, building draws on it before the
 * treasury, and running costs never reach it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { buildingFunds, capitalAccountOf, payForBuilding, premiumAccountFor } from "./capital-fund";
import { DEFAULT_SETTINGS } from "./settings";

/** A small world, its player government's treasury and that treasury's capital fund. */
function setUp() {
	let sim = createSmallWorld({}, { trackChanges: false });
	let world = sim.world;
	let treasury = world.data.governments[world.data.player.government]!.account;
	let fund = premiumAccountFor(world, treasury);
	return { world, treasury, fund };
}

describe("capital fund", () => {
	test("a new game opens every government's capital fund, and a premium paid to one lands in it", () => {
		let { world, treasury, fund } = setUp();
		expect(fund).toBe(capitalAccountOf(treasury));
		expect(premiumAccountFor(world, world.data.city.businesses)).toBe(world.data.city.businesses);
	});

	test("a new game keeps land premiums for building", () => {
		expect(DEFAULT_SETTINGS.landIncome).toBe("building");
	});

	test("a game spending its land income keeps premiums in the treasury, as saved games do", () => {
		let world = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, landIncome: "spendable" } },
			{ trackChanges: false },
		).world;
		let treasury = world.data.governments[world.data.player.government]!.account;
		expect(premiumAccountFor(world, treasury)).toBe(treasury);
	});

	test("building draws on the capital fund first, then the treasury", () => {
		let { world, treasury, fund } = setUp();
		world.transfer(world.data.city.external, fund, 1_000, "lease-premium");
		let before = world.balance(treasury);
		expect(buildingFunds(world, treasury)).toBe(before + 1_000);

		let paid = payForBuilding(world, treasury, world.data.city.external, 1_500, "construction");

		expect(paid).toBe(1_500);
		expect(world.balance(fund)).toBe(0);
		expect(world.balance(treasury)).toBe(before - 500);
	});

	test("running costs paid from the treasury leave the capital fund whole", () => {
		let { world, treasury, fund } = setUp();
		world.transfer(world.data.city.external, fund, 1_000, "lease-premium");
		let all = world.balance(treasury);

		let paid = world.transfer(treasury, world.data.city.households, all + 5_000, "wages");

		expect(paid).toBe(all);
		expect(world.balance(fund)).toBe(1_000);
	});
});
