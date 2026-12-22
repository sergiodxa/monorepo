/**
 * Co-funded works: another government pays a share of a building, road or line the actor
 * builds. A simulated funder pays only out of its running surplus, a national treasury funds no
 * single work, and the shares stay out of every running budget.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Command, Funding } from "./commands";
import type { Simulation } from "./engine";

import { MONTH } from "./calendar";
import { toCentavos } from "./money";
import { PRESETS } from "./settings";

const CITY = "g-ar-caba";
const PROVINCE = "g-ar-ba";
const NATION = "g-ar";
const PROVINCE_ACCOUNT = "a-g-ar-ba";
const CITY_ACCOUNT = "a-g-ar-caba";

/** A school on an empty lot of the small world, built by the city with `funding`. */
function school(funding?: Funding[]): Command {
	return { type: "place-building", actor: CITY, building: "school", x: 2, y: 13, funding };
}

/**
 * Gives the province `reserve` pesos and a last month that took in `income` pesos over
 * `spending` pesos of running costs.
 */
function provinceAccounts(sim: Simulation, reserve: number, income: number, spending: number) {
	let held = sim.world.balance(PROVINCE_ACCOUNT);
	sim.world.transfer(PROVINCE_ACCOUNT, sim.world.data.city.external, held, "test");
	sim.world.transfer(sim.world.data.city.external, PROVINCE_ACCOUNT, toCentavos(reserve), "test");
	sim.world.data.ledger.previous[PROVINCE_ACCOUNT] = {
		"business-tax": toCentavos(income),
		payroll: -toCentavos(spending),
	};
}

/** The rejection code `command` gets, or null when it is accepted. */
function rejection(sim: Simulation, command: Command) {
	let result = sim.execute(command);
	return isFailure(result) ? result.error.code : null;
}

describe("a simulated funder", () => {
	test("a province with a running surplus pays its share, and the city pays the rest", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		provinceAccounts(sim, 100_000_000, 20_000_000, 10_000_000);
		let city = sim.world.balance(CITY_ACCOUNT);
		let province = sim.world.balance(PROVINCE_ACCOUNT);
		let plan = unwrap(sim.execute(school([{ government: PROVINCE, share: 0.4 }])));

		let cost =
			city - sim.world.balance(CITY_ACCOUNT) + province - sim.world.balance(PROVINCE_ACCOUNT);
		let share = Math.floor(cost * 0.4);
		expect(province - sim.world.balance(PROVINCE_ACCOUNT)).toBe(share);
		expect(city - sim.world.balance(CITY_ACCOUNT)).toBe(cost - share);
		expect(plan.cost).toBe(cost - share);
		expect(sim.world.buildings()).toHaveLength(1);
	});

	test("a province whose year of surplus falls short of its share refuses, and nothing is paid", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		provinceAccounts(sim, 100_000_000, 10_000_010, 10_000_000);
		let city = sim.world.balance(CITY_ACCOUNT);
		let result = sim.execute(school([{ government: PROVINCE, share: 0.4 }]));

		expect(isFailure(result) && result.error.code).toBe("unfunded-share");
		expect(isFailure(result) && result.error.reason.id).toBe("command.funder-no-surplus");
		expect(sim.world.balance(CITY_ACCOUNT)).toBe(city);
		expect(sim.world.buildings()).toHaveLength(0);
	});

	test("a province in deficit refuses whatever it holds", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		provinceAccounts(sim, 100_000_000, 9_000_000, 10_000_000);
		expect(rejection(sim, school([{ government: PROVINCE, share: 0.1 }]))).toBe("unfunded-share");
	});

	test("the nation funds no single work", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let result = sim.execute(school([{ government: NATION, share: 0.5 }]));
		expect(isFailure(result) && result.error.reason.id).toBe("command.funder-national");
	});

	test("the shares stay out of both governments' running budgets", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		provinceAccounts(sim, 100_000_000, 20_000_000, 10_000_000);
		let province = sim.world.balance(PROVINCE_ACCOUNT);
		unwrap(sim.execute(school([{ government: PROVINCE, share: 0.4 }])));
		let share = province - sim.world.balance(PROVINCE_ACCOUNT);
		sim.advanceTo(MONTH);

		expect(sim.world.data.ledger.previous[PROVINCE_ACCOUNT]?.["co-funding"]).toBe(-share);
		expect(sim.world.data.ledger.previous[CITY_ACCOUNT]?.["co-funding"]).toBe(share);
		expect(sim.world.data.governance.fiscal[PROVINCE]?.capital).toBe(share);
	});
});

describe("a funder the player controls", () => {
	test("in a sandbox a province in deficit still pays what its treasury holds", () => {
		let sim = createSmallWorld({ settings: { ...PRESETS.sandbox } }, { trackChanges: false });
		provinceAccounts(sim, 100_000_000, 0, 10_000_000);
		expect(rejection(sim, school([{ government: PROVINCE, share: 0.4 }]))).toBeNull();
	});

	test("in a sandbox a province short of its share refuses with what it holds", () => {
		let sim = createSmallWorld({ settings: { ...PRESETS.sandbox } }, { trackChanges: false });
		provinceAccounts(sim, 0, 0, 0);
		let result = sim.execute(school([{ government: PROVINCE, share: 0.4 }]));
		expect(isFailure(result) && result.error.reason.id).toBe("command.funder-cannot-pay");
	});
});

describe("refusals", () => {
	test.each([
		[
			"shares of the whole cost or more",
			[
				{ government: PROVINCE, share: 0.6 },
				{ government: NATION, share: 0.4 },
			],
		],
		["a share of nothing", [{ government: PROVINCE, share: 0 }]],
		["the actor funding its own work", [{ government: CITY, share: 0.2 }]],
		[
			"a funder named twice",
			[
				{ government: PROVINCE, share: 0.2 },
				{ government: PROVINCE, share: 0.2 },
			],
		],
	])("refuses %s", (_case, funding) => {
		let sim = createSmallWorld({}, { trackChanges: false });
		expect(rejection(sim, school(funding))).toBe("invalid-funding");
	});

	test("refuses a funder that does not exist", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		expect(rejection(sim, school([{ government: "g-nowhere", share: 0.2 }]))).toBe("unknown-actor");
	});
});
