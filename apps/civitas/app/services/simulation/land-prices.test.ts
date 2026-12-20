/**
 * Tests for land and rent prices: the rent index moving toward its target vacancy, the
 * commuting cost each district's residents bear and the rent premium it supports, assessed
 * values from past premiums, reserve prices and how a tender clears.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	adjustRentIndex,
	assessedValue,
	clearTender,
	commutingCosts,
	commutingPremiums,
	DEFAULT_RENT_MARKET,
	reservePrice,
} from "./land-prices";

describe("adjustRentIndex", () => {
	let market = { targetVacancy: 0.05, elasticity: 0.5, maxMonthlyChange: 0.02 };

	test("rents rise when vacancy is below target and fall when above", () => {
		expect(adjustRentIndex(10, 0.03, market)).toBeCloseTo(10 * (1 + 0.5 * 0.02), 12);
		expect(adjustRentIndex(10, 0.07, market)).toBeCloseTo(10 * (1 - 0.5 * 0.02), 12);
	});

	test("rents hold at the target vacancy", () => {
		expect(adjustRentIndex(10, 0.05, market)).toBe(10);
	});

	test("a month's change is capped both ways", () => {
		expect(adjustRentIndex(10, 0, { ...market, elasticity: 5 })).toBeCloseTo(10.2, 12);
		expect(adjustRentIndex(10, 0.9, market)).toBeCloseTo(9.8, 12);
	});

	test("the defaults are a sensible market", () => {
		expect(DEFAULT_RENT_MARKET.targetVacancy).toBeGreaterThan(0);
		expect(DEFAULT_RENT_MARKET.maxMonthlyChange).toBeLessThan(0.1);
	});
});

describe("commutingCosts", () => {
	/** Three districts in a line, 1 km apart, all jobs in the first. */
	let distances = {
		km: [
			[0, 1, 2],
			[1, 0, 1],
			[2, 1, 0],
		],
		minutes: [
			[0, 2, 4],
			[2, 0, 2],
			[4, 2, 0],
		],
	};

	test("is the job-weighted distance times the cost of a trip-kilometre and trips a month", () => {
		let costs = commutingCosts(distances, [100, 0, 0], {
			costPerKm: 0.3,
			valuePerMinute: 0,
			tripsPerMonth: 44,
		});
		expect(costs[0]).toBe(0);
		expect(costs[1]).toBeCloseTo(1 * 0.3 * 44, 12);
		expect(costs[2]).toBeCloseTo(2 * 0.3 * 44, 12);
	});

	test("adds each trip's minutes at the household's value of time", () => {
		let costs = commutingCosts(distances, [100, 0, 0], {
			costPerKm: 0.3,
			valuePerMinute: 0.1,
			tripsPerMonth: 44,
		});
		expect(costs[2]).toBeCloseTo((2 * 0.3 + 4 * 0.1) * 44, 12);
	});

	test("spreads trips over every district with jobs", () => {
		let costs = commutingCosts(distances, [50, 0, 50], {
			costPerKm: 1,
			valuePerMinute: 0,
			tripsPerMonth: 1,
		});
		expect(costs).toEqual([1, 1, 1]);
	});

	test("a city with no jobs costs nobody a commute", () => {
		expect(
			commutingCosts(distances, [0, 0, 0], { costPerKm: 1, valuePerMinute: 0, tripsPerMonth: 40 }),
		).toEqual([0, 0, 0]);
	});

	test("an unreachable district with jobs makes the commute from a cut-off one unaffordable", () => {
		let cut = {
			km: [
				[0, Infinity],
				[Infinity, 0],
			],
			minutes: [
				[0, Infinity],
				[Infinity, 0],
			],
		};
		expect(
			commutingCosts(cut, [10, 0], { costPerKm: 1, valuePerMinute: 0, tripsPerMonth: 1 })[1],
		).toBe(Infinity);
	});
});

describe("commutingPremiums", () => {
	test("each occupied district earns what it saves over the costliest occupied one", () => {
		expect(commutingPremiums([0, 13.2, 26.4], [true, true, true])).toEqual([26.4, 13.2, 0]);
	});

	test("an empty district neither sets nor earns the reference", () => {
		expect(commutingPremiums([0, 13.2, 99], [true, true, false])).toEqual([13.2, 0, 0]);
	});

	test("an unreachable district earns nothing and leaves the reference to the rest", () => {
		expect(commutingPremiums([0, 10, Infinity], [true, true, true])).toEqual([10, 0, 0]);
	});
});

describe("assessedValue", () => {
	test("is the last premium per m², moved by the rent index since, times the area", () => {
		expect(
			assessedValue({ premiumPerSquareMeter: 200, indexThen: 9, indexNow: 9.9 }, 300),
		).toBeCloseTo(200 * 1.1 * 300, 9);
	});
});

describe("reservePrice", () => {
	test("is the reserve share of the assessed value, never negative", () => {
		expect(reservePrice(100_000, 1)).toBe(100_000);
		expect(reservePrice(100_000, 0.5)).toBe(50_000);
		expect(reservePrice(-5, 1)).toBe(0);
	});
});

describe("clearTender", () => {
	test("the highest bid at or above the reserve wins and pays its bid", () => {
		expect(
			clearTender(
				[
					{ bidder: "a", amount: 90 },
					{ bidder: "b", amount: 120 },
					{ bidder: "c", amount: 110 },
				],
				100,
			),
		).toEqual({ status: "sold", bidder: "b", price: 120 });
	});

	test("ties go to the bidder whose id sorts first", () => {
		expect(
			clearTender(
				[
					{ bidder: "z", amount: 120 },
					{ bidder: "m", amount: 120 },
				],
				100,
			),
		).toEqual({ status: "sold", bidder: "m", price: 120 });
	});

	test("a bid exactly at the reserve wins", () => {
		expect(clearTender([{ bidder: "a", amount: 100 }], 100)).toEqual({
			status: "sold",
			bidder: "a",
			price: 100,
		});
	});

	test("no bid at the reserve leaves the parcel unsold, with the best bid for the record", () => {
		expect(clearTender([{ bidder: "a", amount: 80 }], 100)).toEqual({
			status: "unsold",
			cause: "bid-below-reserve",
			bestBid: 80,
		});
	});

	test("no bidder at all is its own cause", () => {
		expect(clearTender([], 100)).toEqual({ status: "unsold", cause: "no-bidders", bestBid: null });
	});
});
