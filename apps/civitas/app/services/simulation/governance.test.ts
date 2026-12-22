/**
 * Rule-based simulated governments: a bounded treasury in deficit raises a tax and one in lasting
 * surplus lowers it; heavy utility bills bring tariff relief from an outer government and easing
 * repeals it; and a government the player controls decides nothing by itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { Building } from "./types";

import { MONTH } from "./calendar";
import {
	DEFICIT_MONTHS,
	EMERGENCY_RESERVE_MONTHS,
	governSimulated,
	noteOpening,
	RECOVERED_RESERVE_MONTHS,
	recordFiscalStates,
	RATE_STEP,
	SURPLUS_MONTHS,
	TARIFF_BURDEN_LIMIT,
} from "./governance";
import { toCentavos } from "./money";
import { PRESETS } from "./settings";
import { runningCost } from "./wages";

const PROVINCE = "g-ar-ba";
const NATION = "g-ar";
const CITY = "g-ar-caba";

/** Closes `months` months in which the province's ledger nets `net` currency units. */
function closeMonths(sim: Simulation, months: number, net: number) {
	let account = sim.world.data.governments[PROVINCE]?.account ?? "";
	for (let month = 0; month < months; month++) {
		sim.world.data.ledger.previous = {
			[account]: net >= 0 ? { "business-tax": toCentavos(net) } : { upkeep: toCentavos(net) },
		};
		governSimulated(sim.world);
	}
}

/** Closes a month in which households earned `wages` and paid `bills` for utilities. */
function closeBills(sim: Simulation, wages: number, bills: number) {
	sim.world.data.ledger.previous = {
		[sim.world.data.city.households]: { wages: toCentavos(wages), electricity: -toCentavos(bills) },
	};
	governSimulated(sim.world);
}

describe("balance-budget", () => {
	test("three deficit months raise the province's tax by one step, and record why", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let province = sim.world.data.governments[PROVINCE];
		let before = province?.taxRates.business ?? 0;

		closeMonths(sim, DEFICIT_MONTHS - 1, -1000);
		expect(province?.taxRates.business).toBe(before);
		closeMonths(sim, 1, -1000);

		expect(province?.taxRates.business).toBe(before + RATE_STEP);
		expect(sim.world.data.governance.decisions).toEqual([
			{
				at: sim.time,
				government: PROVINCE,
				rule: "balance-budget",
				action: { kind: "tax-rate", tax: "business", from: before, to: before + RATE_STEP },
				measured: -DEFICIT_MONTHS,
				threshold: -DEFICIT_MONTHS,
			},
		]);
	});

	test("a lasting surplus with a year of reserves lowers the tax; without reserves it holds", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let province = sim.world.data.governments[PROVINCE];
		let before = province?.taxRates.business ?? 0;

		let { external } = sim.world.data.city;
		let account = province?.account ?? "";
		sim.world.transfer(account, external, sim.world.balance(account), "test");
		closeMonths(sim, SURPLUS_MONTHS, 1000);
		expect(province?.taxRates.business).toBe(before);

		sim.world.transfer(external, account, toCentavos(1_000_000), "test");
		closeMonths(sim, 1, 1000);
		expect(province?.taxRates.business).toBe(before - RATE_STEP);
	});

	test("the nation's unbounded treasury balances no budget", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let nation = sim.world.data.governments[NATION];
		let account = nation?.account ?? "";
		let before = nation?.taxRates.income;
		for (let month = 0; month < DEFICIT_MONTHS; month++) {
			sim.world.data.ledger.previous = { [account]: { "revenue-sharing": -toCentavos(1000) } };
			governSimulated(sim.world);
		}
		expect(nation?.taxRates.income).toBe(before);
	});
});

describe("fiscal state", () => {
	/**
	 * Closes a month in which the city took in `income`, paid `spending` in running costs and
	 * `capital` for construction, holding `reserve`.
	 */
	function closeCity(
		sim: Simulation,
		income: number,
		spending: number,
		reserve: number,
		capital = 0,
	) {
		let city = sim.world.data.governments[CITY];
		let account = city === undefined ? undefined : sim.world.data.accounts[city.account];
		if (city === undefined || account === undefined) throw new TypeError("missing treasury");
		account.balance = reserve;
		sim.world.data.ledger.previous = {
			[city.account]: {
				"business-tax": income,
				payroll: -spending,
				construction: -capital,
				"loan-disbursement": 5_000,
			},
		};
		recordFiscalStates(sim.world);
	}

	test("records every bounded treasury as the month closes, financing and construction excluded", () => {
		let sim = createSmallWorld();
		sim.takeChanges();
		closeCity(sim, 1_200, 1_000, 4_000, 3_000);

		expect(sim.world.data.governance.fiscal[CITY]).toEqual({
			net: 200,
			spending: 1_000,
			capital: 3_000,
			reserve: 4_000,
			reserveMonths: 4,
			deficitMonths: 0,
			emergency: false,
		});
		expect(sim.world.data.governance.fiscal[NATION]).toBeUndefined();
		expect(sim.takeChanges()).toContainEqual({
			type: "fiscal",
			government: CITY,
			fiscal: expect.objectContaining({ reserveMonths: 4 }),
		});
	});

	test("counts month-closes in deficit in a row, and a surplus starts the count again", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let closes = [900, 900, 1_100, 900].map((income) => {
			closeCity(sim, income, 1_000, 10_000);
			return sim.world.data.governance.fiscal[CITY]?.deficitMonths;
		});

		expect(closes).toEqual([1, 2, 0, 1]);
	});

	test("reserves under three months of running spending are an emergency, and only over four end it", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let emergencies = [3_500, 2_900, 3_500, 3_900, 4_000, 3_500].map((reserve) => {
			closeCity(sim, 1_000, 1_000, reserve);
			return sim.world.data.governance.fiscal[CITY]?.emergency;
		});

		expect(EMERGENCY_RESERVE_MONTHS).toBe(3);
		expect(RECOVERED_RESERVE_MONTHS).toBe(4);
		expect(emergencies).toEqual([false, true, true, true, false, false]);
	});

	test("a running surplus that rebuilds three months within a year keeps low reserves out of emergency", () => {
		let sim = createSmallWorld({}, { trackChanges: false });

		closeCity(sim, 1_200, 1_000, 1_000);
		expect(sim.world.data.governance.fiscal[CITY]?.emergency).toBe(false);
		closeCity(sim, 1_050, 1_000, 1_000, 20_000);
		expect(sim.world.data.governance.fiscal[CITY]?.emergency).toBe(true);
	});

	test("a city founded from any preset opens out of emergency", () => {
		for (let settings of Object.values(PRESETS)) {
			let sim = createSmallWorld({ settings }, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			sim.advanceTo(MONTH + 1);

			let records = Object.entries(sim.world.data.governance.fiscal);
			expect(records.length).toBeGreaterThan(0);
			expect(records.filter(([, fiscal]) => fiscal.emergency)).toEqual([]);
		}
	});

	test("a government that spent nothing records a spending of zero that survives a save", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		closeCity(sim, 1_000, 0, 0);

		expect(Object.is(sim.world.data.governance.fiscal[CITY]?.spending, 0)).toBe(true);
	});

	test("a running game records the city's accounts each month", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.advanceTo(MONTH + 1);

		expect(sim.world.data.governance.fiscal[CITY]?.reserve).toBe(
			sim.world.balance(sim.world.data.governments[CITY]?.account ?? ""),
		);
	});
});

describe("tariff-relief", () => {
	test("the nation halves the households' tariff when bills take over a tenth of wages", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		closeBills(sim, 1000, 1000 * TARIFF_BURDEN_LIMIT * 1.5);

		expect(sim.world.data.governments[NATION]?.policies["utility-tariffs"]).toMatchObject({
			policy: "utility-tariffs/cross-subsidy",
			parameters: { householdShare: 0.5 },
		});
		expect(sim.world.data.governance.decisions.at(-1)).toMatchObject({
			government: NATION,
			rule: "tariff-relief",
			action: { kind: "enact-policy" },
		});

		closeBills(sim, 1000, 10);
		expect(sim.world.data.governments[NATION]?.policies).toEqual({});
	});

	test("leaves a tariff the city enacted alone", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.execute({ type: "enact-policy", actor: CITY, policy: "utility-tariffs/flat" });
		closeBills(sim, 1000, 500);
		expect(sim.world.data.governments[NATION]?.policies).toEqual({});
	});
});

describe("control", () => {
	test("in a sandbox game the player controls every government, so none decides by rule", () => {
		let sim = createSmallWorld({ settings: PRESETS.sandbox }, { trackChanges: false });
		closeMonths(sim, DEFICIT_MONTHS, -1000);
		closeBills(sim, 1000, 500);
		expect(sim.world.data.governance.decisions).toEqual([]);
	});

	test("a decision reaches the page with the government it changed", () => {
		let sim = createSmallWorld();
		sim.takeChanges();
		closeBills(sim, 1000, 500);
		let changes = sim.takeChanges();
		expect(changes.some((change) => change.type === "decision")).toBe(true);
		expect(changes).toContainEqual(
			expect.objectContaining({
				type: "government",
				government: expect.objectContaining({ id: NATION }),
			}),
		);
	});
});

describe("running costs of what opens", () => {
	/** A school the city opens after a month that took in `surplus` and spent 50,000 on construction. */
	function openSchool(surplus: number) {
		let sim = createSmallWorld({}, { trackChanges: false });
		let account = sim.world.data.governments[CITY]?.account ?? "";
		sim.world.data.ledger.previous = {
			[account]: {
				"business-tax": toCentavos(surplus),
				construction: -toCentavos(50_000),
			},
		};
		let school: Building = {
			id: "b-school",
			type: "school",
			x: 0,
			y: 0,
			width: 2,
			height: 2,
			owner: account,
			status: "operating",
			network: 0,
			connected: true,
			service: { electricity: 1, water: 1 },
			residents: 0,
			workers: 0,
		};
		noteOpening(sim.world, school);
		return sim;
	}

	test("a school costing more than the surplus left, its staff included, is reported the month it opens", () => {
		let sim = openSchool(1_000);
		let running = runningCost(sim.world, "school");
		let cost = Math.round((running?.upkeep ?? 0) + (running?.wages ?? 0));
		expect(cost).toBeGreaterThan(running?.upkeep ?? 0);
		expect(sim.world.diagnostics.openings).toEqual([{ building: "school", cost, surplus: 1_000 }]);
		expect(sim.diagnostics().messages).toContainEqual(
			expect.objectContaining({ id: "finance.running-cost" }),
		);

		sim.advanceTo(MONTH);
		expect(sim.world.diagnostics.openings).toEqual([]);
	});

	test("a surplus that covers it, construction set aside, says nothing", () => {
		let sim = openSchool(10_000_000);
		expect(sim.world.diagnostics.openings).toEqual([]);
	});
});
