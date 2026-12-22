/**
 * Aggregate cities: they are founded housed and employed, keep money and people consistent over
 * decades, stop growing when their land runs out, and give the province a budget its rules act
 * on, while revenue sharing still pools only what was collected in the playable city.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld, moneySupply } from "~/app/test/simulation";

import { MONTH } from "./calendar";
import { laborForce, totalPopulation } from "./demography";
import {
	foundAggregate,
	FRICTIONAL_UNEMPLOYMENT,
	PERSONS_PER_DWELLING,
	runAggregates,
	VACANCY,
} from "./region";
import { BUENOS_AIRES_CITIES } from "./scenario";

const PROVINCE = "g-ar-ba";
const SUR = "t-ar-ba-sur";

describe("founding", () => {
	test("an aggregate city starts with a dwelling and a job for its residents", () => {
		let city = foundAggregate({
			territory: "t-x",
			population: 30_000,
			developableLand: 100,
			position: { x: 0, y: 0 },
		});
		expect(totalPopulation(city.cohorts)).toBe(30_000);
		expect(city.capacity.dwellings).toBe(
			Math.ceil((30_000 / PERSONS_PER_DWELLING) * (1 + VACANCY)),
		);
		expect(city.capacity.jobs).toBe(
			Math.round(laborForce(city.cohorts) * (1 - FRICTIONAL_UNEMPLOYMENT)),
		);
	});

	test("a new Argentina game founds the province's cities, governed by the province", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let { aggregates, territories, governments } = sim.world.data;

		expect(Object.keys(aggregates).sort()).toEqual(
			BUENOS_AIRES_CITIES.map((city) => city.territory).sort(),
		);
		for (let city of Object.values(aggregates)) {
			expect(territories[city.territory]?.parent).toBe("t-ar-ba");
		}
		expect(sim.world.balance(governments[PROVINCE]?.account ?? "")).toBeGreaterThan(0);
	});
});

describe("a lone aggregate city", () => {
	test("keeps money constant and its people whole and housed over thirty years", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let lone = sim.world.data.aggregates[SUR];
		if (lone === undefined) throw new TypeError("missing aggregate");
		sim.world.data.aggregates = { [SUR]: lone };
		let money = moneySupply(sim);

		for (let month = 0; month < 360; month++) {
			runAggregates(sim.world);
			for (let count of lone.cohorts) {
				expect(Number.isInteger(count) && count >= 0).toBe(true);
			}
			expect(totalPopulation(lone.cohorts)).toBeLessThanOrEqual(
				lone.capacity.dwellings * PERSONS_PER_DWELLING,
			);
		}
		expect(moneySupply(sim)).toBe(money);
	});

	test("grows until its land runs out, then builds nothing more", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let lone = sim.world.data.aggregates[SUR];
		if (lone === undefined) throw new TypeError("missing aggregate");
		lone.developableLand = 50;
		sim.world.data.aggregates = { [SUR]: lone };
		let founded = { ...lone.capacity };

		for (let month = 0; month < 120; month++) runAggregates(sim.world);
		expect(lone.developableLand).toBeLessThan(0.03);
		expect(lone.capacity.dwellings).toBeGreaterThan(founded.dwellings);
		let built = { ...lone.capacity };

		for (let month = 0; month < 24; month++) runAggregates(sim.world);
		expect(lone.capacity).toEqual(built);
	});
});

describe("the province's budget", () => {
	test("pays for its cities' services, and its deficit raises its business tax", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let province = sim.world.data.governments[PROVINCE];
		let before = province?.taxRates.business ?? 0;

		sim.advanceTo(6 * MONTH);

		let books = sim.world.data.ledger.previous[province?.account ?? ""] ?? {};
		expect(books["public-services"]).toBeLessThan(0);
		expect(books["regional-business-tax"]).toBeGreaterThan(0);
		expect(province?.taxRates.business).toBeGreaterThan(before);
		expect(sim.world.data.governance.decisions).toContainEqual(
			expect.objectContaining({ government: PROVINCE, rule: "balance-budget" }),
		);
	});

	test("taxes collected in the province stay out of the city's revenue sharing pool", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.advanceTo(2 * MONTH);
		let nation = sim.world.data.ledger.previous["a-g-ar"] ?? {};
		expect(nation["regional-income-tax"]).toBeGreaterThan(0);
		expect(sim.world.data.ledger.previous["a-g-ar-caba"]?.["revenue-sharing"]).toBeUndefined();
	});
});
