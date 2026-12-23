/**
 * Checks the light of the sky: white by day, blue and still bright enough to play at night, without a
 * jump in between, and lamps that come on one after another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { darknessAt } from "~/app/services/game/time";

import { lampAt, tintAt } from "./daylight";

describe("the light of the sky", () => {
	test("is white by day, orange at dusk, pink at dawn and blue at night", () => {
		expect(tintAt(12)).toEqual([255, 255, 255]);
		let [red, green, blue] = tintAt(19);
		expect(red).toBeGreaterThan(green);
		expect(green).toBeGreaterThan(blue);
		let dawn = tintAt(6);
		expect(dawn[2]).toBeGreaterThan(dawn[1]);
		let night = tintAt(0);
		expect(night[2]).toBeGreaterThan(night[0]);
	});

	test.each([false, true])("changes little by little, indoors %s", (isIndoors) => {
		for (let hour = 0; hour < 24; hour += 0.02) {
			let [one, next] = [tintAt(hour, isIndoors), tintAt((hour + 0.02) % 24, isIndoors)];
			for (let index of [0, 1, 2] as const) {
				expect(Math.abs(one[index] - next[index])).toBeLessThan(8);
			}
		}
	});

	test("never gets so dark that the streets cannot be told apart", () => {
		for (let hour = 0; hour < 24; hour++) expect(Math.min(...tintAt(hour))).toBeGreaterThan(70);
	});
});

describe("the lamps", () => {
	test("are off by day and all on at night", () => {
		for (let turn of [0, 0.5, 1]) {
			expect(lampAt(darknessAt(12), turn)).toBe(0);
			expect(lampAt(darknessAt(23), turn)).toBe(1);
		}
	});

	test("come on one after another at dusk", () => {
		let hourOf = (turn: number) => {
			let hour = 18;
			while (lampAt(darknessAt(hour), turn) < 1) hour += 0.01;
			return hour;
		};

		expect(hourOf(0.5)).toBeGreaterThan(hourOf(0) + 0.1);
		expect(hourOf(1)).toBeGreaterThan(hourOf(0.5) + 0.1);
	});
});
