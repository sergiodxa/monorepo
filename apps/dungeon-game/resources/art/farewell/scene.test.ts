/**
 * The order of the last scene of an only life: dark and still, the light, the spirit that leaves and goes up,
 * and a calm image that no longer changes in anything that matters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { CUES, momentAt, STILL } from "./scene";

/** The moments of the scene, sixty for each second. */
const MOMENTS = Array.from({ length: STILL * 60 }, (_, frame) => momentAt(frame / 60));

describe("the last scene", () => {
	test("begins in the dark, with nobody but the character", () => {
		expect(momentAt(0)).toEqual({ open: 0, beam: 0, calm: 0, spirit: null });
		expect(momentAt(CUES.falls.at)).toMatchObject({ open: 1, beam: 0, spirit: null });
	});

	test("the spirit leaves the body only once the light is near, lying as the body does", () => {
		let first = MOMENTS.find(({ spirit }) => spirit !== null)!;
		expect(first.beam).toBeGreaterThan(0.8);
		expect(first.spirit!.turn).toBeCloseTo(-Math.PI / 2);
		expect(first.spirit!.height).toBeLessThan(0.01);
	});

	test("the spirit only goes up, a little at a time, and is gone by the time it gets there", () => {
		let spirits = MOMENTS.flatMap(({ spirit }) => (spirit === null ? [] : [spirit]));
		for (let [index, { height }] of spirits.slice(1).entries()) {
			let step = height - spirits[index]!.height;
			expect(step).toBeGreaterThanOrEqual(0);
			expect(step).toBeLessThan(0.02);
		}
		expect(spirits.at(-1)!.turn).toBeCloseTo(0);
		expect(spirits.at(-1)!.opacity).toBeLessThan(0.05);
		expect(spirits.at(-1)!.height).toBeGreaterThan(0.9);
	});

	test("ends with a thin light and nobody in it, which is what a player who asks for stillness sees", () => {
		expect(momentAt(STILL)).toEqual({ open: 1, beam: 1, calm: 1, spirit: null });
		expect(momentAt(STILL * 10)).toEqual(momentAt(STILL));
	});
});
