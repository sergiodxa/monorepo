/**
 * Everything to find or own has a whole icon, each rank is told without its color, and what waits in
 * a room and the effects of a fight keep their size from frame to frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { DYES } from "~/app/services/game/look";

import type { Drawing } from "./item";

import { flatOf } from "./bitmap";
import { ARROW_HIT, ARROW_TRAIL, FINISHER_FLASH, SLAM_RING, STUN_STARS } from "./combat-effects";
import { CHESTS, FALLEN, GLINTS, onFloor } from "./loot";
import {
	FRAME,
	ICON_SIZE,
	LOOT_ICONS,
	RARITIES,
	RARITY_FRAMES,
	wearIcon,
	weaponIcon,
} from "./loot-icons";
import { METALS, WEAPON_KINDS } from "./weapons";

/** Checks that a drawing is a rectangle, of a size if given, and knows every color it uses. */
function expectWhole({ grid, palette }: Drawing, width?: number, height = width): void {
	expect(new Set(grid.map((row) => row.length)).size).toBe(1);
	if (width !== undefined) expect([grid[0]!.length, grid.length]).toEqual([width, height]);
	let keys = [...new Set(grid.join("").replaceAll(".", ""))];
	expect(keys.filter((key) => palette[key] === undefined)).toEqual([]);
}

test.each(WEAPON_KINDS)("the %s has an icon in every metal", (kind) => {
	for (let metal of METALS) expectWhole(weaponIcon(kind, metal), ICON_SIZE);
});

test("every kind of weapon has an outline of its own", () => {
	let outlines = WEAPON_KINDS.map((kind) =>
		weaponIcon(kind, "iron")
			.grid.join("\n")
			.replaceAll(/[^.\n]/g, "#"),
	);
	expect(new Set(outlines).size).toBe(WEAPON_KINDS.length);
});

test("every piece of armor has an icon in every material, and paint only changes the body", () => {
	for (let material of ["leather", "iron", "steel", "orichalcum"] as const) {
		for (let slot of ["head", "body", "feet"] as const) {
			let bare = wearIcon(slot, material);
			for (let dye of DYES) {
				let painted = wearIcon(slot, material, dye);
				expectWhole(painted, ICON_SIZE);
				if (slot !== "body") expect(painted.grid.join("")).not.toContain("p");
			}
			expectWhole(bare, ICON_SIZE);
		}
	}
});

test.each(Object.entries(LOOT_ICONS))("the icon of %s is whole", (_, icon) => {
	expectWhole(icon, ICON_SIZE);
});

test("a frame has one gem for each rank over the common one, and a mark for a trophy and a set", () => {
	let gems = RARITIES.slice(0, 6).map((rarity) => {
		let { grid } = RARITY_FRAMES[rarity];
		expectWhole(RARITY_FRAMES[rarity], FRAME.size);
		return grid.at(-3)!.match(/w+/g)?.length ?? 0;
	});

	expect(gems).toEqual([0, 1, 2, 3, 4, 5]);
	let marks = (["common", "trophy", "set"] as const).map((rarity) => {
		expectWhole(RARITY_FRAMES[rarity], FRAME.size);
		return RARITY_FRAMES[rarity].grid.slice(-4).join("");
	});
	expect(new Set(marks).size).toBe(3);
});

test("a chest stays in its place as it opens and empties", () => {
	let { closed, empty, open } = CHESTS;
	for (let chest of [closed, open, empty]) {
		expectWhole(chest, closed.grid[0]!.length, closed.grid.length);
		expect(chest.grid.slice(-8)).toEqual(closed.grid.slice(-8));
	}
});

test("an item on the floor keeps its icon inside a pale line, over a shadow", () => {
	let { bitmap } = onFloor(LOOT_ICONS.ring);
	let inside = bitmap.crop({ x: 1, y: 1, width: 16, height: 16 }).paint((_x, _y, color) => {
		return color === "pale edge" ? null : undefined;
	});
	expect([bitmap.width, bitmap.height]).toEqual([18, 20]);
	expect(inside.toImage()).toEqual(flatOf(LOOT_ICONS.ring).toImage());
	expect(bitmap.get(9, 18)).toBe("floor shadow");
	expect(bitmap.toJSON().colors).toContain("pale edge");
});

test("a fallen adventurer keeps their size once searched, and their blade is gone", () => {
	for (let { searched, untouched } of FALLEN) {
		expectWhole(untouched, 24, 19);
		expectWhole(searched, 24, 19);
		expect(untouched.grid.join("")).toMatch(/[1-7]/);
		expect(searched.grid.join("")).not.toMatch(/[1-7]/);
	}
});

test.each([
	["arrow trail", ARROW_TRAIL],
	["arrow hit", ARROW_HIT],
	["stun", STUN_STARS],
	["slam", SLAM_RING],
	["finisher", FINISHER_FLASH],
	["glint", GLINTS],
])("every frame of the %s has something and one size", (_, frames) => {
	let [first] = frames;
	for (let frame of frames) {
		expectWhole(frame, first!.grid[0]!.length, first!.grid.length);
		expect(frame.grid.join("")).toMatch(/[^.]/);
	}
});
