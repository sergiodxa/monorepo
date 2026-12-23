/**
 * Tests for lumped aquifers and river flow: Buenos Aires' aquifers rest near their starting
 * heads under natural recharge, wells draw the water table down and it recovers when pumping
 * stops, every period balances exactly, and storage never goes negative.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Aquifer } from "./hydrology";

import {
	BUENOS_AIRES_AQUIFERS,
	BUENOS_AIRES_RIVER,
	LOESS_INFILTRATION,
	aquifersFor,
	depthToWater,
	firmRiverAllowance,
	headOf,
	liftEnergy,
	nitrateConcentration,
	rainRecharge,
	regionalInflow,
	fullYieldHead,
	naturalHead,
	withFallRate,
	yieldShareAtHead,
	riverAllowance,
	riverMonth,
	riverFlow,
	stepAquifer,
} from "./hydrology";

/** Tile area of the default map, m². */
const TILE_AREA = 100;

/** Width and height of the default map, tiles. */
const WIDTH = 128;
const HEIGHT = 96;

/** Mean monthly rainfall in Buenos Aires, mm. */
const MONTHLY_RAIN = 105;

/** Days in a month of the calendar. */
const DAYS = 30;

/**
 * Runs both aquifers for `months`, with wells taking `pumping` m³ a day from the Pampeano, and
 * answers them as they end.
 */
function run(months: number, pumping: number, start?: [Aquifer, Aquifer]): [Aquifer, Aquifer] {
	let [pampeano, puelche] =
		start ?? (aquifersFor(BUENOS_AIRES_AQUIFERS, WIDTH, HEIGHT, TILE_AREA) as [Aquifer, Aquifer]);
	for (let month = 0; month < months; month++) {
		let puelcheHead = headOf(puelche, TILE_AREA);
		let rain = rainRecharge(MONTHLY_RAIN, WIDTH * HEIGHT, TILE_AREA, LOESS_INFILTRATION) / DAYS;
		let upper = stepAquifer(
			pampeano,
			{ rainRecharge: rain, urbanRecharge: 0, abstraction: pumping, leakageIn: 0 },
			DAYS,
			TILE_AREA,
			puelcheHead,
			0,
		);
		let lower = stepAquifer(
			puelche,
			{
				rainRecharge: 0,
				urbanRecharge: 0,
				abstraction: 0,
				leakageIn: upper.balance.leakageOut / DAYS,
			},
			DAYS,
			TILE_AREA,
			undefined,
			0,
		);
		pampeano = upper.aquifer;
		puelche = lower.aquifer;
	}
	return [pampeano, puelche];
}

describe("aquifers", () => {
	test("Buenos Aires' aquifers rest near their starting heads", () => {
		let [pampeano, puelche] = run(240, 0);
		expect(headOf(pampeano, TILE_AREA)).toBeGreaterThan(15);
		expect(headOf(pampeano, TILE_AREA)).toBeLessThan(19);
		expect(headOf(puelche, TILE_AREA)).toBeGreaterThan(10);
		expect(headOf(puelche, TILE_AREA)).toBeLessThan(14);
		expect(depthToWater(25, headOf(pampeano, TILE_AREA))).toBeGreaterThan(6);
	});

	test("wells draw the water table down and it recovers when they stop", () => {
		let rested = run(240, 0);
		let pumped = run(120, 600, rested);
		let recovered = run(600, 0, pumped);
		let restHead = headOf(rested[0], TILE_AREA);
		expect(headOf(pumped[0], TILE_AREA)).toBeLessThan(restHead - 3);
		expect(headOf(recovered[0], TILE_AREA)).toBeCloseTo(restHead, 0);
	});

	test("every period balances exactly", () => {
		let [pampeano] = aquifersFor(BUENOS_AIRES_AQUIFERS, WIDTH, HEIGHT, TILE_AREA);
		if (pampeano === undefined) throw new Error("missing aquifer");
		let { balance } = stepAquifer(
			pampeano,
			{ rainRecharge: 400, urbanRecharge: 120, abstraction: 300, leakageIn: 0 },
			DAYS,
			TILE_AREA,
			10,
			0,
		);
		let change =
			balance.recharge +
			balance.inflow -
			balance.abstraction -
			balance.leakageOut -
			balance.outflow;
		expect(balance.storage - pampeano.storage).toBeCloseTo(change, 6);
	});

	test("storage never goes negative, and wells take only what is there", () => {
		let [pampeano] = aquifersFor(BUENOS_AIRES_AQUIFERS, WIDTH, HEIGHT, TILE_AREA);
		if (pampeano === undefined) throw new Error("missing aquifer");
		let { aquifer, balance } = stepAquifer(
			pampeano,
			{ rainRecharge: 0, urbanRecharge: 0, abstraction: 1e9, leakageIn: 0 },
			DAYS,
			TILE_AREA,
			10,
			0,
		);
		expect(aquifer.storage).toBeGreaterThanOrEqual(0);
		expect(balance.abstraction).toBeLessThan(1e9 * DAYS);
	});

	test("nitrate leaves with the water and stays at its concentration without inputs", () => {
		let [pampeano] = aquifersFor(BUENOS_AIRES_AQUIFERS, WIDTH, HEIGHT, TILE_AREA);
		if (pampeano === undefined) throw new Error("missing aquifer");
		let before = nitrateConcentration(pampeano);
		let { aquifer } = stepAquifer(
			pampeano,
			{ rainRecharge: 0, urbanRecharge: 0, abstraction: 500, leakageIn: 0 },
			DAYS,
			TILE_AREA,
			10,
			0,
		);
		expect(nitrateConcentration(aquifer)).toBeCloseTo(before, 6);
		let loaded = stepAquifer(
			pampeano,
			{ rainRecharge: 0, urbanRecharge: 0, abstraction: 0, leakageIn: 0 },
			DAYS,
			TILE_AREA,
			10,
			5000,
		);
		expect(nitrateConcentration(loaded.aquifer)).toBeGreaterThan(before);
	});
});

describe("the deep aquifer beyond the map", () => {
	/** The Puelche's head after `years` of wells taking `pumping` m³ a day from it alone. */
	function pumpedPuelche(years: number, pumping: number, regional: boolean): number {
		let [, puelche] = aquifersFor(BUENOS_AIRES_AQUIFERS, WIDTH, HEIGHT, TILE_AREA);
		if (puelche === undefined) throw new Error("missing aquifer");
		if (!regional) delete puelche.regional;
		for (let month = 0; month < years * 12; month++) {
			let flows = { rainRecharge: 0, urbanRecharge: 0, abstraction: pumping, leakageIn: 0 };
			puelche = stepAquifer(puelche, flows, DAYS, TILE_AREA, undefined, 0).aquifer;
		}
		return headOf(puelche, TILE_AREA);
	}

	test("refills a drawn-down map, so pumping past local recharge settles at a lower level", () => {
		let settled = pumpedPuelche(50, 2_000, true);
		expect(settled).toBeLessThan(12);
		expect(settled).toBeGreaterThan(0);
		expect(pumpedPuelche(80, 2_000, true)).toBeCloseTo(settled, 0);
	});

	test("an aquifer without its regional extent, as old saves hold, is drawn far lower", () => {
		expect(pumpedPuelche(50, 2_000, false)).toBeLessThan(pumpedPuelche(50, 2_000, true) - 20);
	});

	test("tracks how fast the head falls, smoothed, and how it stands against its rest", () => {
		let [, puelche] = aquifersFor(BUENOS_AIRES_AQUIFERS, WIDTH, HEIGHT, TILE_AREA);
		if (puelche === undefined) throw new Error("missing aquifer");
		let falling = withFallRate(puelche, 12, 11.9, DAYS);
		expect(falling.fallRate).toBeCloseTo((0.1 * 365) / DAYS, 6);
		let steadier = withFallRate(falling, 11.9, 11.9, DAYS);
		expect(steadier.fallRate).toBeLessThan(falling.fallRate ?? 0);
		expect(steadier.fallRate).toBeGreaterThan(0);
		expect(naturalHead(puelche, TILE_AREA)).toBe(12);
		expect(yieldShareAtHead(puelche, fullYieldHead(puelche))).toBe(1);
		expect(yieldShareAtHead(puelche, fullYieldHead(puelche) - 5)).toBeCloseTo(0.5);
	});

	test("sends nothing in while the map's head stands at the region's", () => {
		let [, puelche] = aquifersFor(BUENOS_AIRES_AQUIFERS, WIDTH, HEIGHT, TILE_AREA);
		if (puelche === undefined) throw new Error("missing aquifer");
		expect(regionalInflow(puelche, 12)).toBe(0);
		expect(regionalInflow(puelche, 2)).toBeGreaterThan(0);
	});
});

describe("lift and rivers", () => {
	test("lifting a cubic metre 20 m takes about 0.09 kWh", () => {
		expect(liftEnergy(20)).toBeCloseTo(0.0908, 3);
		expect(liftEnergy(-5)).toBe(0);
	});

	test("a dry month lowers the river and what intakes may take", () => {
		let wet = riverFlow(
			140,
			DAYS,
			BUENOS_AIRES_RIVER.area,
			BUENOS_AIRES_RIVER.runoffShare,
			BUENOS_AIRES_RIVER.baseFlow,
		);
		let dry = riverFlow(
			10,
			DAYS,
			BUENOS_AIRES_RIVER.area,
			BUENOS_AIRES_RIVER.runoffShare,
			BUENOS_AIRES_RIVER.baseFlow,
		);
		expect(dry).toBeLessThan(wet);
		expect(dry).toBeGreaterThan(BUENOS_AIRES_RIVER.baseFlow);
		expect(riverAllowance(dry, BUENOS_AIRES_RIVER.abstractionShare)).toBeCloseTo(dry * 0.3);
	});

	test("a river's firm allowance is what a dry month at half the driest normal's rain allows", () => {
		let months = [{ rainfall: 120 }, { rainfall: 64 }, { rainfall: 90 }];

		let firm = firmRiverAllowance(BUENOS_AIRES_RIVER, months, DAYS);

		expect(firm).toBeCloseTo(riverMonth(BUENOS_AIRES_RIVER, 32, DAYS).allowance, 6);
		expect(firm).toBeLessThan(riverMonth(BUENOS_AIRES_RIVER, 64, DAYS).allowance);
		expect(firm).toBeGreaterThan(BUENOS_AIRES_RIVER.baseFlow * BUENOS_AIRES_RIVER.abstractionShare);
	});
});
