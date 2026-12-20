/**
 * Taxes by kind: each government levying a kind over the city collects it at its own rate, so a
 * national and a city tax on one base stack, and a government sets rates only on what it levies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH } from "./calendar";
import { DEFAULT_SETTINGS } from "./settings";
import { levyingGovernments } from "./taxes";

const CITY = "g-ar-caba";
const NATION = "g-ar";

describe("levyingGovernments", () => {
	test("under shared taxes the nation levies income tax and the city business tax", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let ids = (kind: "income" | "business") =>
			levyingGovernments(sim.world.data, sim.world.municipality, kind).map(({ id }) => id);
		expect(ids("income")).toEqual([NATION]);
		expect(ids("business")).toEqual([CITY]);

		sim.world.data.governments[CITY]?.levies.push("income");
		expect(ids("income")).toEqual([CITY, NATION]);
	});

	test("under local taxes the city levies both kinds and no one else levies any", () => {
		let settings = { ...DEFAULT_SETTINGS, taxAssignment: "local" as const };
		let sim = createSmallWorld({ settings }, { trackChanges: false });
		for (let kind of ["income", "business"] as const) {
			expect(levyingGovernments(sim.world.data, sim.world.municipality, kind)).toMatchObject([
				{ id: CITY },
			]);
		}
		expect(sim.world.data.revenueSharing).toEqual([]);
	});
});

describe("collection", () => {
	test("a national and a city income tax each collect their rate on the same wages", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let nation = sim.world.data.governments[NATION];
		let city = sim.world.data.governments[CITY];
		if (nation === undefined || city === undefined) throw new Error("the scenario has both");
		city.levies.push("income");

		sim.advanceTo(MONTH);

		let households = sim.world.data.ledger.previous[sim.world.data.city.households] ?? {};
		let wages = (households.wages ?? 0) + (households["regional-wages"] ?? 0);
		let ledger = sim.world.data.ledger.previous;
		expect(wages).toBeGreaterThan(0);
		expect(ledger[city.account]?.["income-tax"]).toBe(Math.round(wages * city.taxRates.income));
		expect(ledger[nation.account]?.["income-tax"]).toBe(Math.round(wages * nation.taxRates.income));
	});

	test("a government sets rates only on the kinds it levies", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let result = sim.execute({ type: "set-tax-rate", actor: CITY, tax: "income", rate: 0.1 });
		expect(isFailure(result) && result.error.code).toBe("not-levied");
	});
});
