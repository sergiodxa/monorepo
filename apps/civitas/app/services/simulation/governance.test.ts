/**
 * Rule-based simulated governments: a bounded treasury in deficit raises a tax and one in lasting
 * surplus lowers it; heavy utility bills bring tariff relief from an outer government and easing
 * repeals it; and a government the player controls decides nothing by itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";

import {
	DEFICIT_MONTHS,
	governSimulated,
	RATE_STEP,
	SURPLUS_MONTHS,
	TARIFF_BURDEN_LIMIT,
} from "./governance";
import { toCentavos } from "./money";
import { PRESETS } from "./settings";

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
