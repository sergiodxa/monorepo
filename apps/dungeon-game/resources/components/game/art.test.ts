/**
 * Every drawing is well formed: rows of one length, a known size, and a color for each key, so a
 * slip in a grid fails here instead of showing as a hole in a figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DEFAULT_LOOK, DYES, HAIRSTYLES } from "~/app/services/game/look";

import type { Material } from "./hero-art";
import type { Grid, Palette } from "./sprite";

import {
	BAT_FRAMES,
	BAT_PALETTES,
	FLASH,
	FOE_PALETTES,
	GUARD_FRAMES,
	SKELETON_FRAMES,
} from "./foe-art";
import { heroFrames, heroPalette } from "./hero-art";
import * as home from "./home-art";
import * as items from "./item-art";
import { flip, ink } from "./sprite";

/** Checks a grid's size and that its palette knows every key. */
function expectWhole(grid: Grid, palette: Palette, size?: { width: number; height: number }): void {
	let widths = new Set(grid.map((row) => row.length));
	expect([...widths]).toHaveLength(1);
	if (size !== undefined) expect([grid[0]!.length, grid.length]).toEqual([size.width, size.height]);
	let keys = new Set(grid.join("").replaceAll(".", ""));
	expect([...keys].filter((key) => palette[key] === undefined)).toEqual([]);
}

const MATERIALS: (Material | null)[] = [null, "leather", "iron", "steel", "orichalcum"];

describe("the character", () => {
	test.each(HAIRSTYLES)("%s hair is whole in every pose, with and without armor", (hair) => {
		for (let material of MATERIALS) {
			let look = { ...DEFAULT_LOOK, hair, paint: "scarlet-gold" as const };
			let outfit = { head: material, body: material, feet: material };
			let palette = heroPalette(look, outfit);
			for (let views of Object.values(heroFrames(look, outfit))) {
				for (let frame of Object.values(views).flat()) {
					expectWhole(frame, palette, { width: 16, height: 24 });
				}
			}
		}
	});

	test.each(DYES)("%s has every color cloth and paint need", (dye) => {
		let palette = heroPalette(
			{ ...DEFAULT_LOOK, cloth: dye, paint: dye },
			{ head: null, body: "steel", feet: null },
		);

		expect(Object.values(palette).every((paint) => /^#[0-9a-f]{6}$/.test(paint))).toBe(true);
	});

	test("bare armor shows no paint", () => {
		let look = { ...DEFAULT_LOOK, paint: null };
		let { walk } = heroFrames(look, { head: null, body: "steel", feet: null });

		expect(walk.down[0]!.join("")).not.toMatch(/[pPQ]/);
	});
});

test("the skeleton is whole in every frame and color", () => {
	for (let palette of Object.values(FOE_PALETTES)) {
		for (let frame of SKELETON_FRAMES) expectWhole(frame, palette, { width: 16, height: 24 });
	}
});

test("the bat is whole in every frame and color, the flash included", () => {
	for (let palette of [...Object.values(BAT_PALETTES), FLASH]) {
		for (let frame of BAT_FRAMES) expectWhole(frame, palette, { width: 24, height: 14 });
	}
	expect(new Set(BAT_FRAMES.map((frame) => frame.join())).size).toBeGreaterThanOrEqual(2);
});

test("a guard's shield keeps its size as it cracks, from the front and from the side", () => {
	let { BONE_SHIELD, BONE_SHIELD_CRACKED, BONE_SHIELD_SPLIT } = items;
	let { BONE_SHIELD_SIDE, BONE_SHIELD_SIDE_CRACKED, BONE_SHIELD_SIDE_SPLIT } = items;

	for (let { grid, palette } of [BONE_SHIELD, BONE_SHIELD_CRACKED, BONE_SHIELD_SPLIT]) {
		expectWhole(grid, palette, { width: 12, height: 12 });
	}
	for (let shield of [BONE_SHIELD_SIDE, BONE_SHIELD_SIDE_CRACKED, BONE_SHIELD_SIDE_SPLIT]) {
		expectWhole(shield.grid, shield.palette, { width: 9, height: 14 });
	}
});

test("a guard off balance reaches past its body with its shield arm, on either side", () => {
	let { left, right } = GUARD_FRAMES;

	expect(left.map((frame) => flip(frame))).toEqual(right);
	for (let frame of right) {
		expectWhole(frame, FOE_PALETTES.common, { width: 24, height: 24 });
		expect(frame.some((row) => /[bB]/.test(row.slice(18)))).toBe(true);
	}
});

test("the fire burns and goes out on the same stones", () => {
	let { CAMPFIRE_1, CAMPFIRE_2, CAMPFIRE_3, EMBERS } = items;
	for (let { grid, palette } of [CAMPFIRE_1, CAMPFIRE_2, CAMPFIRE_3]) {
		expectWhole(grid, palette, { width: 44, height: 38 });
		expect(grid.slice(-8)).toEqual(EMBERS.grid.slice(-8));
	}
	expectWhole(EMBERS.grid, EMBERS.palette, { width: 44, height: 20 });
});

test("the pieces of a place are drawn at full detail, and what is carried is not", () => {
	let { ARROW, BAG, BED, BOW, PASSAGE, STATUE } = items;

	expectWhole(PASSAGE.grid, PASSAGE.palette, { width: 44, height: 32 });
	expectWhole(BED.grid, BED.palette, { width: 44, height: 50 });
	expectWhole(STATUE.grid, STATUE.palette, { width: 36, height: 48 });
	expect([BED, PASSAGE, STATUE].map((piece) => piece.detail)).toEqual([2, 2, 2]);
	expect([ARROW, BAG, BOW].filter((item) => item.detail === 2)).toEqual([]);
});

test("every item is whole", () => {
	let { CRYSTALS, ...single } = items;
	let { furnish: _, ...furniture } = home;
	let drawings = [...CRYSTALS, ...Object.values(single), ...Object.values(furniture)];
	for (let { grid, palette } of drawings) expectWhole(grid, palette);
});

test("layers keep what is under their dots, and mirroring turns a row around", () => {
	expect(ink(["ab", "cd"], 1, [".x"])).toEqual(["ab", "cx"]);
	expect(flip(["ab."])).toEqual([".ba"]);
});
