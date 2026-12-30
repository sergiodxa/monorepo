/**
 * What a house of the town shows once somebody opened a place in it: its sign, a lantern by the door, and
 * something of its own that is seen from the street. The house stays the one it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PlaceId } from "~/app/services/game/neighborhood/state";

import { HOUSES } from "~/app/services/game/neighborhood/places";
import { BUILDINGS } from "~/app/services/game/town";

import type { TileSet } from "../tiles";

import { Sketch } from "../sketch";

import type { Stand } from "./build";

import { Stack } from "./build";
import { outline } from "./props";

/** The pole of a barber, on the wall beside the door: red, white and blue that go around it. */
function drawPole(): string[] {
	let sketch = new Sketch().fill(12, 3, 8, 4, "7").fill(12, 3, 8, 1, "g").fill(12, 25, 8, 4, "7");
	sketch.each((x, y) => {
		if (x < 13 || x > 18 || y < 7 || y > 24) return null;
		let turn = (x + y) % 12;
		if (turn < 3) return "3";
		return turn > 5 && turn < 9 ? "β" : "g";
	});
	return outline(sketch).tile();
}

/** A board on its feet with the dish of the day written in chalk. */
function drawSlate(): string[] {
	let sketch = new Sketch().fill(6, 5, 20, 22, "E").fill(8, 7, 16, 17, "G").fill(9, 8, 14, 15, "8");
	for (let [x, y, width] of [
		[11, 10, 9],
		[11, 14, 6],
		[11, 17, 10],
		[11, 20, 4],
	] as const) {
		sketch.fill(x, y, width, 1, "g");
	}
	sketch.fill(7, 27, 3, 3, "F").fill(22, 27, 3, 3, "F");
	return outline(sketch).tile();
}

/** The tiles only these places use. */
export const PLACE_TILES: TileSet = { "barber-pole": drawPole(), "kitchen-slate": drawSlate() };

/** What each place puts on its front, from its door and its foot, in tiles. */
const FRONTS = {
	kitchen: [
		["sign-kitchen", 1, -1],
		["kitchen-slate", -1.1, 0.1],
	],
	barber: [
		["sign-barber", -1, -1],
		["barber-pole", 1, -0.4],
	],
} as const satisfies Record<PlaceId, ReadonlyArray<readonly [string, number, number]>>;

/** Puts the things of a place on the front of its house. */
export function layPlace(id: PlaceId): Stand {
	let { door, row, rows } = BUILDINGS.find((one) => one.id === HOUSES[id])!;
	let foot = row + rows - 1;
	let stack = new Stack(foot);
	for (let [tile, x, y] of FRONTS[id]) stack.put(tile, door + x, foot + y);
	return stack.stand();
}
