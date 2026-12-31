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

import type { Tiles } from "../tileset";

import { join } from "../tileset";

import type { Stand } from "./build";

import { Stack } from "./build";
import { BARBER_POLE } from "./places/barber-pole";
import { KITCHEN_SLATE } from "./places/kitchen-slate";

/** The tiles only these places use. */
export const PLACE_TILES: Tiles = join({
	"barber-pole": BARBER_POLE,
	"kitchen-slate": KITCHEN_SLATE,
});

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
