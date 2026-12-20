/**
 * Tests for the monthly economy's household flows: each household pays rent for its dwelling's
 * floor area, never per person, and households spend from what their income leaves, so they
 * stay solvent however long the city runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH, YEAR } from "../calendar";
import { monthlyRent } from "../indicators";
import { toCentavos } from "../money";

import { CONSUMPTION_SHARE, householdSpending, SAVINGS_DRAWDOWN } from "./economy";

describe("rent", () => {
	test("households pay for their dwellings' floor area to the businesses that own them", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));

		for (let month = 1; month <= 6; month++) {
			sim.advanceTo(month * MONTH);
			let { businesses, households } = sim.world.data.city;
			let price = sim.world.data.config.prices.rentPerSquareMeter;
			let expected = sim.world
				.buildings()
				.filter((building) => building.owner === businesses)
				.reduce((sum, building) => sum + monthlyRent(building, price), 0);
			let ledger = sim.world.data.ledger.previous;
			expect(ledger[households]?.rent ?? 0).toBe(-toCentavos(expected));
			expect(ledger[businesses]?.rent ?? 0).toBe(toCentavos(expected));
		}
		expect(sim.world.data.ledger.previous[sim.world.data.city.businesses]?.rent).toBeGreaterThan(0);
	});
});

describe("householdSpending", () => {
	test("spends a share of disposable income plus a little of what is saved beyond it", () => {
		expect(householdSpending(100_000, 0)).toBeCloseTo(CONSUMPTION_SHARE * 100_000);
		expect(householdSpending(100_000, 500_000)).toBeCloseTo(
			CONSUMPTION_SHARE * 100_000 + SAVINGS_DRAWDOWN * (500_000 - CONSUMPTION_SHARE * 100_000),
		);
	});

	test("spends only from savings when obligations take all the income", () => {
		expect(householdSpending(-20_000, 0)).toBe(0);
		expect(householdSpending(-20_000, 100_000)).toBeCloseTo(SAVINGS_DRAWDOWN * 100_000);
	});
});

describe("consumption", () => {
	test("rises with household income", () => {
		let spending = [1_500, 3_000].map((wage) => {
			let sim = createSmallWorld({}, { trackChanges: false });
			sim.world.data.config.prices.wage = wage;
			buildStarterUtilities(sim, layoutStarterCity(sim));
			sim.advanceTo(4 * MONTH);
			return sim.world.data.ledger.previous[sim.world.data.city.households]?.consumption ?? 0;
		});

		expect(spending[0]).toBeLessThan(0);
		expect(spending[1]).toBeLessThan(spending[0] ?? 0);
	});

	test("households stay solvent with savings that level off over twenty years", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let balances: number[] = [];

		for (let year = 1; year <= 20; year++) {
			sim.advanceTo(year * YEAR);
			balances.push(sim.world.balance(sim.world.data.city.households));
		}

		for (let balance of balances) expect(balance).toBeGreaterThan(0);
		let [tenth, last] = [balances[9] ?? 0, balances[19] ?? 0];
		expect(Math.abs(last - tenth)).toBeLessThan(tenth * 0.5);
	});
});
