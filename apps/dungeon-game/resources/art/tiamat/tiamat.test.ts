/**
 * The drawings of the way to Tiamat: a door that shows its seals and its stair, and a lair whose nests and scales leave
 * the way in clear.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { expectWhole, keysOn } from "~/app/test/tiles";

import { DUNGEON_PALETTES } from "../tiles";

import type { DoorState } from "./door";

import { DOOR_SIZE, paintDoor, SEAL_SPOTS, stoneOf } from "./door";
import { createLair } from "./lair";
import { paintCarpet } from "./nests";
import { sealAt } from "./seals";

/** A door on the stone of the caves. */
function doorWith(state: Partial<DoorState> = {}): Uint32Array {
	let stone = stoneOf(DUNGEON_PALETTES[0]!);
	let shut = { lit: SEAL_SPOTS.map(() => false), hasKey: false, isOpen: false, stone };
	return new Uint32Array(paintDoor({ ...shut, ...state }).data.buffer);
}

/** The columns where two doors differ, from the middle of the door. */
function changes(one: Uint32Array, other: Uint32Array): number[] {
	return [...one.keys()]
		.filter((at) => one[at] !== other[at])
		.map((at) => (at % DOOR_SIZE.width) - DOOR_SIZE.width / 2);
}

describe("the door of the lair", () => {
	test.each([0, 1, 2, 3, 4])("changes at seal %i and its neck when it lights", (head) => {
		let lit = SEAL_SPOTS.map((_, index) => index === head);
		let changed = changes(doorWith(), doorWith({ lit }));
		let [middle] = SEAL_SPOTS[head]!;
		expect(changed.length).toBeGreaterThan(100);
		expect(Math.min(...changed)).toBeGreaterThanOrEqual(Math.min(middle, 0) - 13);
		expect(Math.max(...changed)).toBeLessThanOrEqual(Math.max(middle, 0) + 13);
	});

	test("shows a stair past its leaves", () => {
		let changed = changes(doorWith(), doorWith({ isOpen: true }));
		expect(changed.length).toBeGreaterThan(4000);
	});

	test.each([0, 1, 2, 3, 4])("has a face on seal %i, the same on both sides", (head) => {
		for (let down = -8; down < 8; down++) {
			for (let across = 1; across <= 2; across++) {
				let sides = [across, -across].map((x) => sealAt(head, x, down, true));
				expect(sides[0]).toBe(sides[1]);
				expect(sides[0]).not.toBeNull();
			}
		}
	});
});

describe("the lair", () => {
	test("has a color for every key of its tiles", () => {
		let { palette, tiles } = createLair();
		for (let [name, tile] of Object.entries(tiles)) expectWhole(tile, name);
		let keys = keysOn(...Object.values(tiles));
		expect([...keys].filter((key) => palette[key] === undefined)).toEqual([]);
	});

	test("leaves clear the floor in front of the way in", () => {
		let { data, height, width } = paintCarpet();
		expect({ height, width }).toEqual({ height: 452, width: 1280 });
		let last = data.subarray((height - 1) * width * 4);
		expect(last.every((part) => part === 0)).toBe(true);
	});
});
