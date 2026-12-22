/**
 * Fuel prices and the electric share: the pump follows the world price over months, and fuel
 * policy moves electric adoption in the direction households feel at the pump. A subsidy slows
 * it, a tax speeds it up, and removing a subsidy speeds it up again only as the fleet turns over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	electricTarget,
	energyCostPerKm,
	FLEET_TURNOVER_PER_MONTH,
	nextElectricShare,
	nextWholesale,
	pumpPrice,
	subsidyDrag,
	wholesaleTarget,
} from "./fuel";
import { OIL_BASE_PRICE } from "./oil";

/** The household electricity tariff the default flat scheme bills, per kWh. */
const TARIFF = 0.18;

/** The present era's availability of electric cars. */
const AVAILABILITY = 0.35;

/** The electric share after `months` from `share` with a fuel tax and subsidy at the base price. */
function shareAfter(months: number, tax: number, subsidy: number, from = 0): number {
	let pump = pumpPrice(wholesaleTarget(OIL_BASE_PRICE), tax, subsidy);
	let target = electricTarget(pump, TARIFF, AVAILABILITY);
	let share = from;
	for (let month = 0; month < months; month++) share = nextElectricShare(share, target);
	return share;
}

describe("fuel prices", () => {
	test("the local wholesale price closes a third of the gap to the world level each month", () => {
		let local = wholesaleTarget(OIL_BASE_PRICE);
		let doubled = wholesaleTarget(2 * OIL_BASE_PRICE);
		let first = nextWholesale(local, 2 * OIL_BASE_PRICE);
		let path = [first];
		for (let month = 1; month < 6; month++) {
			path.push(nextWholesale(path.at(-1) ?? first, 2 * OIL_BASE_PRICE));
		}

		expect(first - local).toBeCloseTo((doubled - local) / 3);
		expect(path.at(-1) ?? 0).toBeGreaterThan(local + 0.9 * (doubled - local));
		expect(path.at(-1) ?? 0).toBeLessThan(doubled);
	});

	test("the pump price adds taxes and takes away subsidies, and never goes below zero", () => {
		expect(pumpPrice(0.8, 0.3, 0)).toBeCloseTo(1.1);
		expect(pumpPrice(0.8, 0, 0.3)).toBeCloseTo(0.5);
		expect(pumpPrice(0.8, 0, 2)).toBe(0);
	});

	test("energy per km weighs fuel and electricity by the electric share", () => {
		expect(energyCostPerKm(1, TARIFF, 0)).toBeCloseTo(0.08);
		expect(energyCostPerKm(1, TARIFF, 1)).toBeCloseTo(TARIFF * 0.18);
	});
});

describe("electric share", () => {
	test("a fuel subsidy slows the switch to electric cars", () => {
		expect(shareAfter(120, 0, 0.3)).toBeLessThan(shareAfter(120, 0, 0));
	});

	test("a fuel tax speeds the switch to electric cars", () => {
		expect(shareAfter(120, 0.3, 0)).toBeGreaterThan(shareAfter(120, 0, 0));
	});

	test("removing a subsidy speeds the switch up again, gradually as the fleet turns over", () => {
		let subsidised = shareAfter(60, 0, 0.3);
		let afterRemoval = shareAfter(1, 0, 0, subsidised);
		let stillSubsidised = shareAfter(1, 0, 0.3, subsidised);
		let year = shareAfter(12, 0, 0, subsidised);

		expect(afterRemoval).toBeGreaterThan(stillSubsidised);
		expect(afterRemoval - subsidised).toBeLessThan(FLEET_TURNOVER_PER_MONTH);
		expect(year).toBeLessThan(shareAfter(72, 0, 0));
	});

	test("follows the pump price, not the world price", () => {
		let cheap = wholesaleTarget(OIL_BASE_PRICE / 2);
		let dear = wholesaleTarget(OIL_BASE_PRICE * 1.5);
		let gap = (dear - cheap) / 2;
		let taxedCheapOil = pumpPrice(cheap, gap, 0);
		let subsidisedDearOil = pumpPrice(dear, 0, gap);

		expect(taxedCheapOil).toBeCloseTo(subsidisedDearOil);
		expect(electricTarget(taxedCheapOil, TARIFF, AVAILABILITY)).toBeCloseTo(
			electricTarget(subsidisedDearOil, TARIFF, AVAILABILITY),
		);
	});

	test("names a subsidy that keeps the electric target five points lower", () => {
		let pump = pumpPrice(wholesaleTarget(OIL_BASE_PRICE), 0, 0.3);

		expect(subsidyDrag(pump, 0.3, TARIFF, AVAILABILITY)).toBeGreaterThan(0.05);
		expect(subsidyDrag(pump, 0, TARIFF, AVAILABILITY)).toBe(0);
	});

	test("an era with no electric cars keeps the share at zero", () => {
		expect(electricTarget(5, TARIFF, 0)).toBe(0);
	});
});
