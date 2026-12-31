/**
 * The huge mushroom of the forest: a cap as wide as half a room that lights everything under it, with a younger
 * one across the room and the small ones that came up between both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Scenery } from "./scenery";

import { drawGreat } from "./mushroom/great";
import { drawRing } from "./mushroom/ring";
import { drawYoung } from "./mushroom/young";

/** The mushrooms, with the light of each cap. */
export const MUSHROOM: Scenery = {
	flat: [{ name: "ring", column: 4, row: 5, columns: 10, rows: 5, draw: drawRing }],
	stands: [
		{ name: "great", column: 1, row: 0, columns: 8, rows: 5, draw: drawGreat },
		{ name: "young", column: 13, row: 7, columns: 4, rows: 4, draw: drawYoung },
	],
	lamps: [
		{ kind: "mushroom", x: 62, y: 61, turn: null },
		{ kind: "mushroom", x: 80, y: 61, turn: null },
		{ kind: "mushroom", x: 98, y: 61, turn: null },
		{ kind: "mushroom", x: 240, y: 144, turn: null },
	],
};
