/**
 * Tests for the town wage level: what a town earns toward the City of Buenos Aires' pay from its
 * posts and an unfilled labour market, and how slowly the level follows what it earns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { HOUR, MONTH } from "./calendar";
import { DEFAULT_SETTINGS } from "./settings";
import {
	CITY_POST_PAY,
	earnedShare,
	FULL_SCARCITY,
	LEVEL_FALL_PER_MONTH,
	LEVEL_RISE_PER_MONTH,
	nextLevel,
	REGION_PAY_PER_KEPT,
	regionalIncome,
	START_LEVEL,
	targetLevel,
	TOWN_POST_PAY,
} from "./wage-level";

describe("earnedShare", () => {
	test("a town of basic posts its residents fill earns nothing", () => {
		expect(
			earnedShare({ postPay: TOWN_POST_PAY, jobs: 1000, employed: 1000, inboundCommuters: 0 }),
		).toBe(0);
	});

	test("posts as qualified as the City's earn the City's level", () => {
		expect(
			earnedShare({ postPay: CITY_POST_PAY, jobs: 1000, employed: 1000, inboundCommuters: 0 }),
		).toBe(1);
	});

	test("posts the region's commuters fill leave pay where it is", () => {
		expect(
			earnedShare({ postPay: TOWN_POST_PAY, jobs: 1000, employed: 600, inboundCommuters: 400 }),
		).toBe(0);
	});

	test("posts nobody fills raise pay, the City's level at the full share", () => {
		let half = 1000 * FULL_SCARCITY * 0.5;
		expect(
			earnedShare({
				postPay: TOWN_POST_PAY,
				jobs: 1000,
				employed: 1000 - half,
				inboundCommuters: 0,
			}),
		).toBeCloseTo(0.5);
		expect(
			earnedShare({
				postPay: TOWN_POST_PAY,
				jobs: 1000,
				employed: 1000 - 2 * half,
				inboundCommuters: 0,
			}),
		).toBe(1);
	});

	test("a town with no jobs earns nothing", () => {
		expect(earnedShare({ postPay: 0, jobs: 0, employed: 0, inboundCommuters: 0 })).toBe(0);
	});
});

describe("targetLevel", () => {
	test("runs from the starting level to the City's", () => {
		expect(
			targetLevel({ postPay: TOWN_POST_PAY, jobs: 10, employed: 10, inboundCommuters: 0 }),
		).toBe(START_LEVEL);
		expect(
			targetLevel({ postPay: CITY_POST_PAY, jobs: 10, employed: 10, inboundCommuters: 0 }),
		).toBe(1);
	});
});

describe("nextLevel", () => {
	test("rises a month's step toward a higher target", () => {
		expect(nextLevel(0.65, 1)).toBeCloseTo(0.65 + LEVEL_RISE_PER_MONTH);
		expect(nextLevel(0.65, 0.651)).toBe(0.651);
	});

	test("falls slower than it rises", () => {
		expect(nextLevel(0.8, 0.65)).toBeCloseTo(0.8 - LEVEL_FALL_PER_MONTH);
		expect(LEVEL_FALL_PER_MONTH).toBeLessThan(LEVEL_RISE_PER_MONTH);
	});
});

describe("regionalIncome", () => {
	test("the region of a town keeps less by the pay its lower level takes, its rent unchanged", () => {
		let town = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, wageLevel: "town" } }).world;
		let city = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, wageLevel: "city" } }).world;
		expect(regionalIncome(city, 900)).toBe(900);
		expect(regionalIncome(town, 900)).toBeCloseTo(
			900 * (1 - (1 - START_LEVEL) * REGION_PAY_PER_KEPT),
		);
	});
});

describe("the city's figures", () => {
	test("carry the town's wage level each month, and none at the City's pay", () => {
		let town = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, wageLevel: "town" } });
		let city = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, wageLevel: "city" } });
		town.advanceTo(MONTH + HOUR);
		city.advanceTo(MONTH + HOUR);
		expect(town.world.data.stats.wageLevel).toBe(town.world.data.wageLevel);
		expect(town.world.data.stats.wageLevel).toBeGreaterThanOrEqual(START_LEVEL);
		expect(city.world.data.stats.wageLevel).toBeUndefined();
	});
});
