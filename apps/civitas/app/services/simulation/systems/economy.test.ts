/**
 * Tests for the monthly economy's household flows: each household pays rent for its dwelling's
 * floor area, never per person, and households spend from what their income leaves, so they
 * stay solvent however long the city runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { coreContent } from "~/app/services/content/core";
import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH, YEAR } from "../calendar";
import { dieselPrice } from "../fuel";
import { CONSUMPTION_SHARE, householdSpending, SAVINGS_DRAWDOWN } from "../households";
import { monthlyRent } from "../indicators";
import { dwellingRentPerSquareMeter } from "../land-value";
import { toCentavos } from "../money";
import { PENSION_WAGES, retirees } from "../pensions";
import { DEFAULT_CONFIG } from "../world";

/** Room for a run that simulates twenty years, which takes over 20 seconds on a busy CI runner. */
const TWENTY_YEARS_TIMEOUT_MS = 60_000;

describe("rent", () => {
	test("households pay for their dwellings' floor area, at the land value where they stand, to the businesses that own them", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_CONFIG.settings, tenure: "everyone-rents", propertyTax: "none" } },
			{ trackChanges: false },
		);
		buildStarterUtilities(sim, layoutStarterCity(sim));

		for (let month = 1; month <= 6; month++) {
			sim.advanceTo(month * MONTH);
			let { businesses, households } = sim.world.data.city;
			let owned = sim.world.buildings().filter((building) => building.owner === businesses);
			let expected = owned.reduce(
				(sum, building) =>
					sum +
					monthlyRent(building, dwellingRentPerSquareMeter(sim.world, building), coreContent()),
				0,
			);
			let level = sim.world.data.stats.housing?.scarcity ?? 1;
			let flat = owned.reduce(
				(sum, building) =>
					sum +
					monthlyRent(
						building,
						sim.world.data.config.prices.rentPerSquareMeter * level,
						coreContent(),
					),
				0,
			);
			let ledger = sim.world.data.ledger.previous;
			expect(ledger[households]?.rent ?? 0).toBe(-toCentavos(expected));
			expect(ledger[businesses]?.rent ?? 0).toBe(toCentavos(expected));
			if (flat > 0) expect(expected).toBeGreaterThan(flat);
		}
		expect(sim.world.data.ledger.previous[sim.world.data.city.businesses]?.rent).toBeGreaterThan(0);
	});
});

describe("pensions", () => {
	test("every resident of pension age draws a national pension from outside the city", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(6 * MONTH);

		let { external, households } = sim.world.data.city;
		let ledger = sim.world.data.ledger.previous;
		let expected = toCentavos(
			retirees(sim.world) * sim.world.data.config.prices.wage * PENSION_WAGES,
		);
		expect(retirees(sim.world)).toBeGreaterThan(0);
		expect(ledger[households]?.pensions).toBe(expected);
		expect(ledger[external]?.pensions).toBe(-expected);
	});

	test("saves from before pensions pay none", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_CONFIG.settings, pensions: "none" } },
			{ trackChanges: false },
		);
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(6 * MONTH);

		expect(
			sim.world.data.ledger.previous[sim.world.data.city.households]?.pensions,
		).toBeUndefined();
	});
});

describe("utility bills", () => {
	test("charge the tariff the policy in force sets, at the rate it sets for each account", () => {
		let cases: Array<{
			command: { policy: string; parameters: Record<string, number> } | null;
			rate: number;
		}> = [
			{ command: null, rate: 0.18 },
			{
				command: { policy: "utility-tariffs/flat", parameters: { electricityTariff: 0.36 } },
				rate: 0.36,
			},
			{
				command: {
					policy: "utility-tariffs/cross-subsidy",
					parameters: { electricityTariff: 0.2, businessMultiplier: 3 },
				},
				rate: 0.6,
			},
		];
		for (let { command, rate } of cases) {
			let sim = createSmallWorld({}, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			let actor = sim.world.data.player.government;
			if (command !== null) sim.execute({ type: "enact-policy", actor, ...command });
			sim.advanceTo(MONTH);

			let { businesses } = sim.world.data.city;
			let kWh = sim.world.data.meter.closed.electricityByAccount[businesses] ?? 0;
			expect(kWh).toBeGreaterThan(0);
			expect(sim.world.data.ledger.previous[businesses]?.electricity).toBe(-toCentavos(kWh * rate));
		}
	});
});

describe("generation fuel", () => {
	test("a diesel generator's owner buys the litres it burned for the power it delivered", () => {
		let sim = createSmallWorld({ connections: { electricityImport: 0 } }, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(MONTH);

		let owner = sim.world.data.governments[sim.world.data.player.government]?.account ?? "";
		let litres = sim.world.data.meter.closed.dieselLitres?.[owner] ?? 0;
		expect(litres).toBeGreaterThan(0);
		expect(sim.world.data.ledger.previous[owner]?.["generation-fuel"]).toBe(
			-toCentavos(litres * dieselPrice()),
		);
	});

	test("a town draws the regional import before burning diesel that costs more", () => {
		let burned = (electricityImport: number) => {
			let sim = createSmallWorld({ connections: { electricityImport } }, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			sim.advanceTo(MONTH);
			return {
				litres: sim.world.data.meter.closed.dieselLitres ?? {},
				meter: sim.world.data.meter,
			};
		};

		let alone = burned(0);
		let connected = burned(DEFAULT_CONFIG.connections.electricityImport);

		expect(connected.meter.closed.importedKWh).toBeGreaterThan(0);
		let litres = (meter: Record<string, number>) => Object.values(meter).reduce((a, b) => a + b, 0);
		expect(litres(connected.litres)).toBeLessThan(litres(alone.litres));
	});

	test("a city on imported power buys no diesel", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		sim.advanceTo(MONTH);

		expect(sim.world.data.meter.closed.dieselLitres ?? {}).toEqual({});
		let owner = sim.world.data.governments[sim.world.data.player.government]?.account ?? "";
		expect(sim.world.data.ledger.previous[owner]?.["generation-fuel"]).toBeUndefined();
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

	test(
		"households stay solvent with savings that level off over twenty years",
		{ timeout: TWENTY_YEARS_TIMEOUT_MS },
		() => {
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
		},
	);
});
