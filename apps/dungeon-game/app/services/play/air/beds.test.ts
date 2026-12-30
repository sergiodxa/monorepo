/**
 * What can be heard of a bed can be measured: it is as loud as the others, never clips, and joins its
 * own beginning with no step and no dip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { BED_LEVEL, BED_RATE, bedNamed, BEDS, renderBed, TURN } from "./beds";

/** The average level of some samples. */
function levelOf(samples: Float32Array): number {
	return Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
}

describe.each(BEDS)("%s", (bed) => {
	let samples = renderBed(bed);

	test("lasts one turn at the level of every bed, and never clips", () => {
		let peak = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);

		expect(samples.length).toBe(TURN.lasts * BED_RATE);
		expect(levelOf(samples)).toBeCloseTo(BED_LEVEL, 3);
		expect(peak).toBeLessThan(1);
	});

	test("ends where it begins, with no step the ear would catch", () => {
		let largest = 0;
		for (let at = 1; at < samples.length; at++) {
			largest = Math.max(largest, Math.abs(samples[at]! - samples[at - 1]!));
		}

		expect(Math.abs(samples[0]! - samples.at(-1)!)).toBeLessThanOrEqual(largest);
	});

	test("is as loud where it joins as anywhere else", () => {
		let joins = levelOf(samples.slice(0, TURN.joins * BED_RATE));

		expect(Math.abs(20 * Math.log10(joins / BED_LEVEL))).toBeLessThan(3.5);
	});
});

test("only a bed of the game is found by its name", () => {
	expect(BEDS.map(bedNamed)).toEqual([...BEDS]);
	expect(["hum", "toString", null].map(bedNamed)).toEqual([null, null, null]);
});
