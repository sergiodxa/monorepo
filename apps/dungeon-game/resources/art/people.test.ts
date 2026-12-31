/**
 * Everybody in the town is drawn whole, walks from every side, and cannot be taken for anybody else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { expect, test } from "vitest";

import { TRAVELERS } from "~/app/services/game/requests/tales";
import { flatten } from "~/app/test/pixel-art";

import { BONE_HOUND } from "./hounds/bone-hound";
import { SHEEPDOG } from "./hounds/sheepdog";
import {
	escortedFrames,
	fighterFrames,
	PERSON_IDS,
	PERSON_SIZE,
	personFrames,
	personPalette,
} from "./people";

/** The size of a drawing. */
function sizeOf({ height, width }: Bitmap): { width: number; height: number } {
	return { width, height };
}

/** How many rows of a drawing have something in them. */
function rowsDrawn(frame: Bitmap): number {
	return Array.from({ length: frame.height }, (_, y) =>
		Array.from({ length: frame.width }, (_, x) => frame.get(x, y)),
	).filter((row) => row.some((color) => color !== null)).length;
}

test("the town has eight neighbors, twenty-one adventurers, four keepers and a carrier", () => {
	expect(PERSON_IDS.filter((id) => id.startsWith("neighbor-"))).toHaveLength(8);
	expect(PERSON_IDS.filter((id) => id.startsWith("adventurer-"))).toHaveLength(21);
	expect(PERSON_IDS.filter((id) => id.startsWith("keeper-"))).toHaveLength(4);
	expect(PERSON_IDS).toContain("carrier");
});

test.each(PERSON_IDS)("%s is whole in the four frames of each side", (id) => {
	let palette = personPalette(id);
	for (let frames of Object.values(personFrames(id))) {
		expect(frames).toHaveLength(4);
		for (let frame of frames) {
			expect(sizeOf(frame)).toEqual(PERSON_SIZE);
			expect(frame.colors).toEqual(palette);
			let floor = frame.crop({ x: 0, y: frame.height - 1, width: frame.width, height: 1 });
			expect(rowsDrawn(floor)).toBe(1);
		}
		let [standing, step, , other] = frames.map((frame) => frame.toImage());
		expect(step).not.toEqual(standing);
		expect(other).not.toEqual(step);
	}
});

test("nobody looks like anybody else from any side", () => {
	for (let view of ["down", "side", "up"] as const) {
		let drawings = PERSON_IDS.map((id) => {
			return personFrames(id)[view][0]!.toImage().data.join();
		});
		expect(new Set(drawings).size).toBe(PERSON_IDS.length);
	}
});

test("the child is shorter than the rest", () => {
	let heightOf = (id: (typeof PERSON_IDS)[number]) => rowsDrawn(personFrames(id).down[0]!);

	for (let id of PERSON_IDS) {
		if (id !== "neighbor-3") expect(heightOf(id)).toBeGreaterThan(heightOf("neighbor-3"));
	}
});

/** Everybody of the Guild who fights. */
const ADVENTURERS = PERSON_IDS.filter((id) => id.startsWith("adventurer-"));

test.each(ADVENTURERS)("%s is whole in every pose of a fight, and shorter on their knees", (id) => {
	let palette = personPalette(id);
	let { kneel, walk, ...poses } = fighterFrames(id);
	let views = [kneel, walk, ...Object.values(poses)].flatMap((sides) => Object.values(sides));
	for (let frame of views.flat()) {
		expect(sizeOf(frame)).toEqual(PERSON_SIZE);
		expect(frame.colors).toEqual(palette);
	}
	expect(rowsDrawn(kneel.down[0]!)).toBeLessThan(rowsDrawn(walk.down[0]!));
});

test("whoever wears trousers keeps them on their knees", () => {
	for (let id of ["adventurer-6", "adventurer-21"] as const) {
		let { b: shirt, d: trousers } = personPalette(id);
		for (let [frame] of Object.values(fighterFrames(id).kneel)) {
			let knees = Array.from({ length: PERSON_SIZE.width * 4 }, (_, at) => {
				let y = PERSON_SIZE.height - 4 + Math.floor(at / PERSON_SIZE.width);
				return frame!.colors[frame!.get(at % PERSON_SIZE.width, y) ?? ""];
			});
			expect(knees).toContain(trousers);
			expect(knees).not.toContain(shirt);
		}
	}
});

test.each(TRAVELERS)(
	"%s is whole walking, crouching and on their knees, and shorter down",
	(id) => {
		let palette = personPalette(id);
		let { crouch, kneel, walk } = escortedFrames(id);
		for (let frame of [crouch, kneel, walk].flatMap((sides) => Object.values(sides).flat())) {
			expect(sizeOf(frame)).toEqual(PERSON_SIZE);
			expect(frame.colors).toEqual(palette);
		}
		expect(rowsDrawn(crouch.down[0]!)).toBeLessThan(rowsDrawn(walk.down[0]!));
		expect(rowsDrawn(kneel.down[0]!)).toBeLessThan(rowsDrawn(walk.down[0]!));
	},
);

test("the dogs of the companions are whole in every pose", () => {
	for (let hound of [SHEEPDOG, BONE_HOUND]) {
		expect([hound.side, hound.down, hound.up].map((side) => side.frames.length)).toEqual([4, 4, 4]);
		for (let [, frame] of Object.values(hound).flatMap((side) => [...side])) {
			let { grid, palette } = flatten(frame);
			expect(new Set(grid.map((row) => row.length)).size).toBe(1);
			let missing = [...new Set(grid.join(""))].filter((key) => key !== "." && !(key in palette));
			expect(missing).toEqual([]);
		}
	}
});
