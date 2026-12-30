/**
 * The status fits on every screen without one part over another, and its map always has the room the
 * character is in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Belt, Room } from "~/app/services/game/types";
import type { MaybeWorld } from "~/app/services/game/world/geometry";
import type { RoomWorld } from "~/app/services/game/world/types";

import { startingBelt } from "~/app/services/game/gear";
import { startGame } from "~/app/test/game";

import { BELT, layHud, mountLineOf, mapArea, mapWindow, panelsOf, statusOf } from "./hud-layout";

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
		let end = layout.beltEnd - 2;
		expect((layout.isBeside ? map.left : width) - end).toBeGreaterThanOrEqual(24);
		if (!layout.isBeside) expect(map.top).toBeGreaterThan(layout.height);
	});

	test.each([4, 5])("a belt of %i places fits whole, with the stone apart", (count) => {
		let full = { potions: 2, mana: 1, stamina: count - 3, stones: 1, selected: "mana" as const };
		let { beltEnd, places, ...hud } = layHud(shape, width, full, count);
		expect(places).toHaveLength(count + 1);
		for (let [index, place] of places.slice(1).entries()) {
			let before = places[index]!;
			let gap = place.item === "stone" ? BELT.gap : -1;
			expect(place.x - before.x - before.width).toBe(gap);
		}
		let map = mapArea(floorWith(8, 7), hud as typeof layout)!;
		let last = places.at(-1)!;
		expect((hud.isBeside ? map.left : width) - last.x - last.width).toBeGreaterThanOrEqual(24);
		let status = statusOf(floorWith(2, 2), { ...hud, beltEnd, places }, 2.5);
		expect(status.map!.left).toBeGreaterThanOrEqual(status.belt.right);
		expect(status.map!.right - status.map!.left).toBeGreaterThanOrEqual(48);
	});

	test("a finger has room on the map and on the belt", () => {
		let { belt, map } = statusOf(floorWith(2, 2), layout, 2.5);
		for (let { bottom, left, right, top } of [belt, map!]) {
			expect(right - left).toBeGreaterThanOrEqual(48);
			expect(bottom - top).toBeGreaterThanOrEqual(48);
		}
		expect(map!.left).toBeGreaterThanOrEqual(belt.right);
	});
});

describe("the map of the floor with the lair of Tiamat", () => {
	test.each([["wide", 480] as const, ...PHONES])(
		"is the one it has without it, %s with %i units",
		(shape, width) => {
			let layout = layHud(shape, width);
			let game = floorWith(4, 3, 5);
			let world = { kind: "lair" } as RoomWorld;
			let lair: MaybeWorld = { ...game.room, id: 12, at: { x: -64, y: -64 }, world };
			let withLair = { ...game, rooms: [...game.rooms, lair] };
			expect(mapWindow(withLair, layout)).toEqual(mapWindow(game, layout));
			expect(mapArea(withLair, layout)).toEqual(mapArea(game, layout));
		},
	);
});

describe("the places of the belt", () => {
	/** What each place holds with a belt, and which of them are chosen. */
	function shown(belt: Partial<Belt>) {
		let { places } = layHud("upright", 117, { ...startingBelt(), potions: 0, ...belt });
		return {
			items: places.map(({ isFull, item }) => (isFull ? item : null)),
			chosen: places.flatMap(({ isChosen }, index) => (isChosen ? [index] : [])),
		};
	}

	test("hold a bottle each, by kind, and every one of the chosen kind is marked", () => {
		expect(shown({ potions: 2, stamina: 1, stones: 1 })).toEqual({
			items: ["potion", "potion", "stamina", null, "stone"],
			chosen: [0, 1],
		});
		expect(shown({ potions: 1, mana: 3, selected: "mana" }).chosen).toEqual([1, 2, 3]);
		expect(shown({ potions: 1, stones: 1, selected: "stone" }).chosen).toEqual([4]);
	});

	test("mark the first free one when nothing is left of what was chosen", () => {
		expect(shown({ mana: 2 })).toEqual({ items: ["mana", "mana", null, null, null], chosen: [2] });
	});

	test("show everything carried, even over the places there are", () => {
		expect(shown({ potions: 6 }).items).toHaveLength(7);
	});
});

test("a computer has every part where it was, and the whole floor on its map", () => {
	let layout = layHud("wide", 427);
	expect(layout).toMatchObject({ height: 17, gear: { x: 33, y: 2 }, belt: 114, panel: 169 });
	expect(mapArea(floorWith(8, 7), layout)).toEqual({ left: 359, top: 24, right: 423, bottom: 66 });
	expect(panelsOf(floorWith(3, 3), layout)).toEqual([
		{ left: 0, top: 0, right: 169, bottom: 16 },
		{ left: 393, top: 0, right: 427, bottom: 44 },
	]);
});

test("there is a map only on a floor", () => {
	let layout = layHud("sideways", 316);
	expect(mapArea({ ...floorWith(3, 3), place: "town" }, layout)).toBeNull();
	expect(statusOf({ ...floorWith(3, 3), place: "home" }, layout, 3).map).toBeNull();
});

test.each([
	["wide", 320, 5],
	["sideways", 230, 5],
	["upright", 125, 2],
	["upright", 125, 5],
] as const)(
	"the line of a mount has room on a %s screen of %i units with %i things worn",
	(shape, width, worn) => {
		let { end, x } = mountLineOf(layHud(shape, width), worn);
		expect(end - x).toBeGreaterThanOrEqual(40);
		expect(end).toBeLessThan(width);
	},
);
