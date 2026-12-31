/**
 * Everything to find or own has a whole icon, each rank is told without its color, and what waits in
 * a room and the effects of a fight keep their size from frame to frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { DYES } from "~/app/services/game/look";
import { framesOf } from "~/app/test/pixel-art";

import type { Art, Plate } from "./bitmap";

import { flatOf } from "./bitmap";
import { ARROW_HIT } from "./combat-effects/arrow-hit";
import { ARROW_TRAIL } from "./combat-effects/arrow-trail";
import { FINISHER_FLASH } from "./combat-effects/finisher-flash";
import { SLAM_RING } from "./combat-effects/slam-ring";
import { STUN_STARS } from "./combat-effects/stun-stars";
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

/** Checks the size of something to show, if given; its rows and its colors are checked as it is read. */
function expectWhole(art: Art, width?: number, height = width): void {
	let bitmap = flatOf(art);
	if (width !== undefined) expect([bitmap.width, bitmap.height]).toEqual([width, height]);
}

/** The keys a bitmap uses, row by row, with a dot for each empty pixel. */
function keysOf({ bitmap }: Plate): string[] {
	return Array.from({ length: bitmap.height }, (_, y) =>
		Array.from({ length: bitmap.width }, (_key, x) => (bitmap.get(x, y) ?? ".").at(-1)).join(""),
	);
}

test.each(WEAPON_KINDS)("the %s has an icon in every metal", (kind) => {
	for (let metal of METALS) expectWhole(weaponIcon(kind, metal), ICON_SIZE);
});

test("every kind of weapon has an outline of its own", () => {
	let outlines = WEAPON_KINDS.map((kind) =>
		flatOf(weaponIcon(kind, "iron")).silhouette("#ffffff").toImage().data.join(),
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
				if (slot !== "body") expect(painted).toBe(bare);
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
		let rows = keysOf(RARITY_FRAMES[rarity]);
		expectWhole(RARITY_FRAMES[rarity], FRAME.size);
		return rows.at(-3)!.match(/w+/g)?.length ?? 0;
	});

	expect(gems).toEqual([0, 1, 2, 3, 4, 5]);
	let marks = (["common", "trophy", "set"] as const).map((rarity) => {
		expectWhole(RARITY_FRAMES[rarity], FRAME.size);
		return keysOf(RARITY_FRAMES[rarity]).slice(-4).join("");
	});
	expect(new Set(marks).size).toBe(3);
});

test("a chest stays in its place as it opens and empties", () => {
	let { closed, empty, open } = CHESTS;
	for (let chest of [closed, open, empty]) {
		expectWhole(chest, closed.bitmap.width, closed.bitmap.height);
		expect(keysOf(chest).slice(-8)).toEqual(keysOf(closed).slice(-8));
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
		expect(keysOf(untouched).join("")).toMatch(/[1-7]/);
		expect(keysOf(searched).join("")).not.toMatch(/[1-7]/);
	}
});

test.each([
	["arrow trail", framesOf(ARROW_TRAIL)],
	["arrow hit", framesOf(ARROW_HIT)],
	["stun", framesOf(STUN_STARS)],
	["slam", framesOf(SLAM_RING)],
	["finisher", framesOf(FINISHER_FLASH)],
	["glint", GLINTS],
])("every frame of the %s has something and one size", (_, frames) => {
	let [first] = frames;
	for (let frame of frames) {
		expectWhole(frame, flatOf(first!).width, flatOf(first!).height);
		expect(
			flatOf(frame)
				.toImage()
				.data.some((value) => value > 0),
		).toBe(true);
	}
});
