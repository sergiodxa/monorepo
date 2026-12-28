/**
 * The status fits on every screen without one part over another, and its map always has the room the
 * character is in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Room } from "~/app/services/game/types";

import { BELT_ITEMS } from "~/app/services/game/belt";
import { startingBelt } from "~/app/services/game/gear";
import { startGame } from "~/app/test/game";

import type { HudLayout } from "./hud-layout";

import { BELT, layHud, mapArea, mapWindow, panelsOf, statusOf } from "./hud-layout";

/** A floor with a row of rooms and a column of them, and the character in one. */
function floorWith(columns: number, rows: number, here = 0) {
	let { room } = startGame(7);
	let rooms = Array.from({ length: columns * rows }, (_, id): Room => {
		return { ...room, id, at: { x: (id % columns) - 2, y: Math.floor(id / columns) - 1 } };
	});
	return { place: "floor" as const, room: rooms[here]!, rooms };
}

/** The phones, with the units their status has across. */
const PHONES = [
	["sideways", 316],
	["sideways", 222],
	["upright", 146],
	["upright", 117],
	["upright", 106],
] as const;

describe.each(PHONES)("on a phone held %s with %i units", (shape, width) => {
	let layout = layHud(shape, width);

	test("a floor of any size keeps the character's room on the map", () => {
		for (let here = 0; here < 56; here++) {
			let game = floorWith(8, 7, here);
			let { at, columns, rows } = mapWindow(game, layout);
			expect(columns).toBeLessThanOrEqual(5);
			expect(rows).toBe(4);
			expect(game.room.at.x - at.x).toBeGreaterThanOrEqual(0);
			expect(game.room.at.x - at.x).toBeLessThan(columns);
			expect(game.room.at.y - at.y).toBeGreaterThanOrEqual(0);
			expect(game.room.at.y - at.y).toBeLessThan(rows);
		}
	});

	test("the belt, the gear and the map are apart, with room for the numbers", () => {
		let map = mapArea(floorWith(8, 7), layout)!;
		expect(map.right).toBeLessThan(width);
		let end = layout.belt + BELT.step + BELT.width;
		expect((layout.isBeside ? map.left : width) - end).toBeGreaterThanOrEqual(24);
		if (!layout.isBeside) expect(map.top).toBeGreaterThan(layout.height);
	});

	test.each(BELT_ITEMS)(
		"a full belt fits with the %s chosen, whose number always shows",
		(item) => {
			let full = { potions: 5, mana: 2, stamina: 2, stones: 1, selected: item };
			let { beltEnd, places, ...hud } = layHud(shape, width, full);
			expect(places.map((place) => place.item)).toEqual([...BELT_ITEMS]);
			expect(places.find((place) => place.item === item)!.hasCount).toBe(true);
			for (let [index, place] of places.slice(1).entries()) {
				let before = places[index]!;
				expect(place.x).toBeGreaterThanOrEqual(before.x + before.width - 1);
			}
			let map = mapArea(floorWith(8, 7), hud as typeof layout)!;
			let last = places.at(-1)!;
			expect((hud.isBeside ? map.left : width) - last.x - last.width).toBeGreaterThanOrEqual(24);
			let status = statusOf(floorWith(2, 2), { ...hud, beltEnd, places }, 2.5);
			expect(status.map!.left).toBeGreaterThanOrEqual(status.belt.right);
			expect(status.map!.right - status.map!.left).toBeGreaterThanOrEqual(48);
		},
	);

	test("a finger has room on the map and on the belt", () => {
		let { belt, map } = statusOf(floorWith(2, 2), layout, 2.5);
		for (let { bottom, left, right, top } of [belt, map!]) {
			expect(right - left).toBeGreaterThanOrEqual(48);
			expect(bottom - top).toBeGreaterThanOrEqual(48);
		}
		expect(map!.left).toBeGreaterThanOrEqual(belt.right);
	});
});

test("the belt shows two places until it carries something else", () => {
	let items = ({ places }: HudLayout) => places.map(({ item }) => item);
	expect(items(layHud("upright", 106))).toEqual(["potion", "stone"]);
	let belt = { ...startingBelt(), potions: 0, mana: 1 };
	expect(items(layHud("wide", 427, belt))).toEqual(["potion", "mana", "stone"]);
	expect(items(layHud("upright", 106, belt))).toEqual(["potion", "mana"]);
	expect(items(layHud("upright", 106, { ...belt, selected: "stone" }))).toContain("stone");
});

test("a computer has every part where it was, and the whole floor on its map", () => {
	let layout = layHud("wide", 427);
	expect(layout).toMatchObject({ height: 17, gear: { x: 33, y: 2 }, belt: 114, panel: 154 });
	expect(mapArea(floorWith(8, 7), layout)).toEqual({ left: 359, top: 24, right: 423, bottom: 66 });
	expect(panelsOf(floorWith(3, 3), layout)).toEqual([
		{ left: 0, top: 0, right: 154, bottom: 16 },
		{ left: 393, top: 0, right: 427, bottom: 44 },
	]);
});

test("there is a map only on a floor", () => {
	let layout = layHud("sideways", 316);
	expect(mapArea({ ...floorWith(3, 3), place: "town" }, layout)).toBeNull();
	expect(statusOf({ ...floorWith(3, 3), place: "home" }, layout, 3).map).toBeNull();
});
