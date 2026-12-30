/**
 * Everybody in the town is drawn whole, walks from every side, and cannot be taken for anybody else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { TRAVELERS } from "~/app/services/game/requests/tales";

import { BONE_HOUND, SHEEPDOG } from "./hounds";
import {
	escortedFrames,
	fighterFrames,
	PERSON_IDS,
	PERSON_SIZE,
	personFrames,
	personPalette,
} from "./people";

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
			expect(frame).toHaveLength(PERSON_SIZE.height);
			for (let row of frame) expect(row).toHaveLength(PERSON_SIZE.width);
			let missing = [...new Set(frame.join(""))].filter((key) => key !== "." && !(key in palette));
			expect(missing).toEqual([]);
			expect(frame.at(-1)).toMatch(/o/);
		}
		expect(frames[1]).not.toEqual(frames[0]);
		expect(frames[3]).not.toEqual(frames[1]);
	}
});

test("nobody looks like anybody else from any side", () => {
	for (let view of ["down", "side", "up"] as const) {
		let drawings = PERSON_IDS.map((id) => {
			let palette = personPalette(id);
			return Array.from(personFrames(id)[view][0]!.join(""), (key) => palette[key]).join();
		});
		expect(new Set(drawings).size).toBe(PERSON_IDS.length);
	}
});

test("the child is shorter than the rest", () => {
	let heightOf = (id: (typeof PERSON_IDS)[number]) =>
		personFrames(id).down[0]!.filter((row) => /[^.]/.test(row)).length;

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
		expect(frame).toHaveLength(PERSON_SIZE.height);
		for (let row of frame) expect(row).toHaveLength(PERSON_SIZE.width);
		let missing = [...new Set(frame.join(""))].filter((key) => key !== "." && !(key in palette));
		expect(missing).toEqual([]);
	}
	let tall = (frame: string[]) => frame.filter((row) => /[^.]/.test(row)).length;
	expect(tall(kneel.down[0]!)).toBeLessThan(tall(walk.down[0]!));
});

test("whoever wears trousers keeps them on their knees", () => {
	for (let id of ["adventurer-6", "adventurer-21"] as const) {
		let palette = personPalette(id);
		for (let [frame] of Object.values(fighterFrames(id).kneel)) {
			let knees = Array.from(frame!.slice(-4).join(""), (key) => palette[key]);
			expect(knees).toContain(palette["d"]);
			expect(knees).not.toContain(palette["b"]);
		}
	}
});

test.each(TRAVELERS)(
	"%s is whole walking, crouching and on their knees, and shorter down",
	(id) => {
		let palette = personPalette(id);
		let { crouch, kneel, walk } = escortedFrames(id);
		for (let frame of [crouch, kneel, walk].flatMap((sides) => Object.values(sides).flat())) {
			expect(frame).toHaveLength(PERSON_SIZE.height);
			for (let row of frame) expect(row).toHaveLength(PERSON_SIZE.width);
			let missing = [...new Set(frame.join(""))].filter((key) => key !== "." && !(key in palette));
			expect(missing).toEqual([]);
		}
		let tall = (frame: string[]) => frame.filter((row) => /[^.]/.test(row)).length;
		expect(tall(crouch.down[0]!)).toBeLessThan(tall(walk.down[0]!));
		expect(tall(kneel.down[0]!)).toBeLessThan(tall(walk.down[0]!));
	},
);

test("the dogs of the companions are whole in every pose", () => {
	for (let { frames, palette } of [SHEEPDOG, BONE_HOUND]) {
		for (let grid of Object.values(frames).flatMap((poses) => Object.values(poses))) {
			expect(new Set(grid.map((row) => row.length)).size).toBe(1);
			let missing = [...new Set(grid.join(""))].filter((key) => key !== "." && !(key in palette));
			expect(missing).toEqual([]);
		}
	}
});
