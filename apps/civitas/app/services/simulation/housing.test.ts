/**
 * Tests for housing by social class: every resident lives in a home of their class's count,
 * richer classes take dearer homes, rent beyond a class's means moves a share of it each month
 * under housing pressure and nobody with it off, and scarcity raises rents as homes run out, only
 * while households can pay; who rent still prices out is counted for migration.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { GameSettings } from "./settings";

import { DAY, MONTH } from "./calendar";
import { EMIGRANT_PROFILE } from "./demography";
import { householdBudget } from "./households";
import { homeRent, householdsMap, pricedOut, rentBurden } from "./housing";
import { HOME_AREA } from "./land-value";
import { population as populationOwner } from "./population";
import { DEFAULT_SETTINGS } from "./settings";
import {
	easedScarcity,
	HOUSING_PRESSURE,
	scarcityMultiple,
	SOCIAL_CLASSES,
} from "./social-classes";
import { constructionFigures } from "./technology";

/** A starter city `months` in, with homes, jobs and residents of every class. */
function city(months = 6, settings: Partial<GameSettings> = {}) {
	let sim = createSmallWorld(
		{ settings: { ...DEFAULT_SETTINGS, ...settings } },
		{ trackChanges: false },
	);
	layoutStarterCity(sim);
	sim.advanceTo(months * MONTH);
	return sim;
}

/** The sum of a list. */
function sum(values: ReadonlyArray<number>): number {
	return values.reduce((total, value) => total + value, 0);
}

describe("housing by social class", () => {
	test("the working class can rent the cheapest flat where land is dearest, at no scarcity", () => {
		let { world } = createSmallWorld();
		let { rentPerSquareMeter } = world.data.config.prices;
		let flat = HOME_AREA * rentPerSquareMeter;
		let wellPlaced = flat * 1.45;

		expect(rentBurden(world, wellPlaced, 2)).toBeLessThan(HOUSING_PRESSURE.full.fallback);
		let burdens = SOCIAL_CLASSES.slice(0, 5).map((_, index) => rentBurden(world, flat, index));
		for (let index = 1; index < burdens.length; index++) {
			expect(burdens[index]).toBeLessThan(burdens[index - 1] ?? 0);
		}
	});

	test("every resident lives in a home, and the buildings hold each class's count", () => {
		let sim = city();
		let { world } = sim;
		let classes = world.data.population[world.municipality]?.classes ?? [];
		expect(sum(classes)).toBe(world.data.stats.population);
		let housed = SOCIAL_CLASSES.map(() => 0);
		for (let building of world.buildings()) {
			expect(sum(building.classes ?? [])).toBe(building.residents);
			for (let [index, count] of (building.classes ?? []).entries()) {
				housed[index] = (housed[index] ?? 0) + count;
			}
		}
		expect(housed).toEqual(classes);
		expect(world.data.stats.housing?.people).toEqual(classes);
	});

	test("a richer class pays a smaller share of its income, and the map sums every district", () => {
		let sim = city();
		let housing = sim.world.data.stats.housing!;
		let working = SOCIAL_CLASSES.indexOf("working");
		let middle = SOCIAL_CLASSES.indexOf("middle");
		expect(housing.burden[middle]).toBeLessThan(housing.burden[working] ?? 0);

		let map = householdsMap(sim.world);
		let people = SOCIAL_CLASSES.map((_, index) =>
			sum(map.districts.map((district) => district.people[index] ?? 0)),
		);
		expect(people).toEqual(housing.people);
	});

	test("rent beyond a class's means moves part of it each month, and moves nobody when off", () => {
		let pressed = city();
		pressed.world.data.config.prices.rentPerSquareMeter *= 5;
		pressed.advanceTo(8 * MONTH + 1);
		let after = pressed.world.data.stats.housing!;
		expect(sum(after.moved) + sum(after.unhoused)).toBeGreaterThan(0);
		expect(after.cityBurden).toBeGreaterThan(0.3);

		let calm = city();
		calm.world.data.config.settings = {
			...calm.world.data.config.settings,
			housingPressure: "off",
		};
		calm.world.data.config.prices.rentPerSquareMeter *= 2.5;
		calm.advanceTo(8 * MONTH + 1);
		let still = calm.world.data.stats.housing!;
		expect(sum(still.moved)).toBe(0);
		expect(sum(still.unhoused)).toBe(0);
		expect(still.scarcity).toBe(1);
	});

	test("a city with many empty homes gets cheaper, slowly, down to its floor", () => {
		expect(scarcityMultiple(0.1, 0.5, 0.3)).toBeCloseTo(0.9, 10);
		expect(scarcityMultiple(0.2, 0.5, 0.3)).toBeCloseTo(0.7, 10);
		expect(scarcityMultiple(0.5, 0.5, 0.3)).toBeCloseTo(0.7, 10);
		expect(easedScarcity(1, 0.3, 0.5, 30, 0.3)).toBeCloseTo(0.98, 10);
		expect(easedScarcity(1.02, 0.3, 0.5, 30, 0.3)).toBe(1);
		expect(easedScarcity(0.71, 0.3, 0.5, 30, 0.3)).toBeCloseTo(0.7, 10);
		expect(easedScarcity(0.7, 0, 0.5, 30, 0.3)).toBeCloseTo(0.72, 10);
	});

	test("the floor of rents covers every home's upkeep many times over", () => {
		let { world } = createSmallWorld();
		let floor = 1 - HOUSING_PRESSURE.full.slack;
		for (let type of Object.values(world.content.buildings)) {
			if (type.developer !== "zone") continue;
			let figures = constructionFigures(type, world.data.config.settings, world.data.time);
			let { dwellings = 0, dwellingArea = 0 } = figures?.figures.capabilities ?? {};
			if (dwellings === 0) continue;
			let rent = dwellings * dwellingArea * world.data.config.prices.rentPerSquareMeter * floor;
			expect(rent).toBeGreaterThan(10 * (figures?.figures.monthlyUpkeep ?? Infinity));
		}
	});

	test("an emptied city's rents fall only in games where empty homes lower them", () => {
		let falls = city();
		let held = city(6, { vacancyRents: "hold" });
		for (let sim of [falls, held]) {
			let count = Math.floor(sim.world.data.stats.population / 2);
			let request = { count, profile: EMIGRANT_PROFILE, flow: "departures" } as const;
			populationOwner.resolve(sim.world, { kind: "remove", ...request });
			sim.advanceTo(sim.world.data.time + MONTH);
		}

		expect(falls.world.data.stats.housing!.vacancy).toBeGreaterThan(0.05);
		expect(falls.world.data.stats.housing!.scarcity).toBeLessThan(1);
		expect(held.world.data.stats.housing!.scarcity).toBeGreaterThanOrEqual(1);
	});

	test("scarcity raises the rent level slowly, up to its cap, as vacant homes run out", () => {
		expect(scarcityMultiple(0.05, 0.5)).toBe(1);
		expect(scarcityMultiple(0.1, 0.5)).toBe(1);
		expect(scarcityMultiple(0, 0.5)).toBe(1.5);
		expect(scarcityMultiple(0.025, 0.5)).toBeCloseTo(1.25, 10);
		expect(easedScarcity(1, 0, 0.5, 30)).toBeCloseTo(1.02, 10);
		expect(easedScarcity(1.49, 0, 0.5, 30)).toBe(1.5);
		expect(easedScarcity(1.5, 0.1, 0.5, 30)).toBeCloseTo(1.45, 10);

		let sim = city();
		let home = sim.world.buildings().find((building) => building.residents > 0)!;
		let before = homeRent(sim.world, home) / sim.world.data.stats.housing!.scarcity;
		sim.world.data.stats.housing = { ...sim.world.data.stats.housing!, scarcity: 1.5 };
		expect(homeRent(sim.world, home)).toBeCloseTo(before * 1.5, 6);
	});

	test("a class's budget is its own income less the rent of homes it can afford", () => {
		let sim = city();
		let working = householdBudget(sim.world, SOCIAL_CLASSES.indexOf("working"), false)!;
		let middle = householdBudget(sim.world, SOCIAL_CLASSES.indexOf("middle"), false)!;
		expect(middle.wages).toBeGreaterThan(working.wages);
		expect(middle.value).toBeGreaterThan(working.value);
	});

	test("rents stop rising for scarcity once households spend more than they earn", () => {
		let sim = city();
		let { world } = sim;
		world.data.stats.housing!.scarcity = 1.2;
		world.data.ledger.previous[world.data.city.households] = { rent: -100 };
		sim.advanceTo(world.data.time + DAY);
		expect(world.data.stats.housing!.scarcity).toBeLessThan(1.2);
	});

	test("a new town takes in no family the cheapest vacant home would price out", () => {
		let sim = city(6, { wageLevel: "town" });
		expect(sum(pricedOut(sim.world))).toBe(0);
		expect(sim.world.data.population[sim.world.municipality]?.classes?.[0] ?? 0).toBe(0);
	});

	test("residents left paying beyond the fallback share count as priced out, and none when off", () => {
		let sim = city(6, { wageLevel: "city" });
		let { world } = sim;
		expect(sum(pricedOut(world))).toBe(0);
		world.data.config.prices = {
			...world.data.config.prices,
			rentPerSquareMeter: world.data.config.prices.rentPerSquareMeter * 20,
		};
		expect(sum(pricedOut(world))).toBe(world.data.stats.population);
		world.data.config.settings = { ...world.data.config.settings, housingPressure: "off" };
		expect(sum(pricedOut(world))).toBe(0);
	});
});
