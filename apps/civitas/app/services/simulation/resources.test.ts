/**
 * Tests for resource deposits: extraction never gives more than a deposit holds and the stock
 * always adds up, hidden deposits appear only after a survey or when the game reveals them, and
 * deeper deposits cost more per unit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	BUENOS_AIRES_DEPOSITS,
	RESOURCES,
	depositsFor,
	depositsUnder,
	extract,
	survey,
	unitCost,
	visibleDeposits,
} from "./resources";

describe("deposits", () => {
	test("extraction never takes more than remains, and the stock adds up", () => {
		let [sand] = depositsFor(BUENOS_AIRES_DEPOSITS, 128, 96);
		if (sand === undefined) throw new Error("missing deposit");
		let start = sand.remaining;
		let taken = 0;
		let deposit = sand;
		let cause: string | undefined;
		for (let day = 0; day < 10_000 && cause === undefined; day++) {
			let result = extract(deposit, start / 37.5, 1);
			taken += result.taken;
			deposit = result.deposit;
			cause = result.cause;
		}
		expect(cause).toBe("deposit-exhausted");
		expect(deposit.remaining).toBe(0);
		expect(taken).toBe(start);
		expect(Number.isInteger(taken)).toBe(true);
	});

	test("hidden deposits appear only after a survey or when revealed", () => {
		let deposits = depositsFor(BUENOS_AIRES_DEPOSITS, 128, 96);
		expect(visibleDeposits(deposits, "survey").map((deposit) => deposit.id)).toEqual([
			"dep-estuary-sand",
		]);
		expect(visibleDeposits(deposits, "revealed")).toHaveLength(3);
		let tosca = deposits.find((deposit) => deposit.id === "dep-plateau-tosca");
		let area = tosca?.extent[0];
		if (area === undefined) throw new Error("missing extent");
		let surveyed = survey(deposits, { x: area.x, y: area.y, width: 1, height: 1 });
		expect(visibleDeposits(surveyed, "survey").map((deposit) => deposit.id)).toContain(
			"dep-plateau-tosca",
		);
		expect(depositsUnder(surveyed, { x: area.x, y: area.y, width: 1, height: 1 })).toHaveLength(1);
	});

	test("deeper deposits cost more per unit", () => {
		let [sand] = depositsFor(BUENOS_AIRES_DEPOSITS, 128, 96);
		let resource = RESOURCES.sand;
		if (sand === undefined || resource === undefined) throw new Error("missing data");
		expect(unitCost(resource, { ...sand, depth: 30 })).toBeGreaterThan(unitCost(resource, sand));
		expect(Object.values(RESOURCES).every((entry) => entry.price > entry.extractionCost)).toBe(
			true,
		);
	});
});
