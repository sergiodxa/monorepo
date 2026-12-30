/**
 * The dungeon a seed makes is the one it always made: its rooms, doors, stairs, fixtures and rules, and who
 * waits on the first three floors of each stratum. Only the looks and the dwellers of the rest may change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { COMPARED_WORLDS, dwellersOf, shapesOf } from "../../../test/floor-shape";
import { KNOWN_BRANCHED, KNOWN_FLOORS } from "../../../test/known-floors";

import { newWorld } from "./memory";

/** The signs of a text, one for each floor, so a failure names the floor. */
function signs(text: string): string[] {
	return text.match(/.{5}/g) ?? [];
}

describe("the dungeon of a seed", () => {
	test.each(COMPARED_WORLDS.map((one, index) => ({ ...one, known: KNOWN_FLOORS[index]! })))(
		"keeps its ninety first floors on seed $seed",
		({ known, seed, world }) => {
			expect(known.seed).toBe(seed);
			expect(signs(shapesOf(seed, world))).toEqual(signs(known.shapes));
		},
	);

	test.each(COMPARED_WORLDS.map((one, index) => ({ ...one, known: KNOWN_FLOORS[index]! })))(
		"keeps who waits on the first three floors of each stratum on seed $seed",
		({ known, seed, world }) => {
			expect(signs(dwellersOf(seed, world))).toEqual(signs(known.dwellers));
		},
	);

	test("keeps the floors known with rooms of every shape and only dead ends", () => {
		let { seed, shapes } = KNOWN_BRANCHED;
		let world = { ...newWorld({ seed, run: "a" }), branched: 200 };

		expect(signs(shapesOf(seed, world))).toEqual(signs(shapes));
	});
});
