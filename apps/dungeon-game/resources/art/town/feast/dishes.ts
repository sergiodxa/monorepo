/**
 * What the people of the town bring to a feast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** What people bring, each on a plate as wide as a tile. */
const DISHES: ReadonlyArray<Grid> = [
	[
		"......000000......",
		"....00vvvvvv00....",
		"...0vuvEvuvEvv0...",
		"..0vEvuvEvuvEvw0..",
		"..0wwwwwwwwwwww0..",
		".0URRRRRRRRRRRRV0.",
		"..00000000000000..",
	],
	[
		"......00..........",
		".....0J00.00......",
		"...0033300J00.....",
		"..0322330333300...",
		".03233330323330...",
		".033333332333340..",
		"0RRRRRRRRRRRRRRV0.",
		".0000000000000000.",
	],
	[
		"......0000........",
		"....00QQQQ00......",
		"...0QRQQQQRQ0.....",
		"..0AAAAAAAAAA0....",
		"..0vCvvCvvCvv0....",
		"..0BBBBBBBBBB0....",
		".0RRRRRRRRRRRR0...",
		"..000000000000....",
	],
	[
		"...000000000......",
		"..0666666666770...",
		".006IJxIJxIJ6700..",
		"070066666667700700",
		"000667777777780000",
		"..0677777777780...",
		"...08888888880....",
		"....000000000.....",
	],
	[
		"........000.......",
		"...00000qqq000.0..",
		"..0qrrrrrrrrrr00s0",
		".0q0rrpprrpprrsss0",
		"..0prrrrrrrrrr00s0",
		"...0000000000..0..",
		".0RRRRRRRRRRRRRV0.",
		"..000000000000000.",
	],
	[
		"....00....00......",
		"...0vu0..0vu0.....",
		"..0vvvw00vvvw0....",
		"..0vvww00vvww0....",
		"...000uv0000......",
		"..0E0vvvw0EEF0....",
		".0EEE0000EEEFF0...",
		"..00000000000.....",
	],
];

/** The dishes, each one on a tile of the table. */
export const FEAST_DISHES: Family = familyOf(
	Object.fromEntries(DISHES.map((grid, index) => [index, new Sketch().stamp(grid, 7, 18)])),
	TOWN_PALETTE,
);
