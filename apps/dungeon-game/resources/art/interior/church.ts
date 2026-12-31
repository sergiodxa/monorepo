/**
 * The inside of the church: pale stone under a blue roof, a bay with the rose window behind the statue in
 * the middle, colored glass that leaves its light on the floor, and candles. Like every room it is put
 * together from tiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";
import type { Tiles } from "../tileset";

import { DUNGEON_PALETTES } from "../tiles";
import { cut, cutFrames, join, named } from "../tileset";

import { AISLES } from "./church/aisle";
import { BAY } from "./church/bay";
import { CANDLE_FLAMES } from "./church/candle";
import { NAVE_COLUMN } from "./church/column";
import { DAIS, GREAT_DAIS } from "./church/dais";
import { ALTAR } from "./church/far-altar";
import { GLASS } from "./church/glass";
import { MEMORIAL_SLAB } from "./church/memorial";
import { NICHE } from "./church/niche";
import { OFFERING_CANDLES, VIGIL } from "./church/offerings";
import { CANDLE_STAND } from "./church/stand";
import { SUNBEAM } from "./church/sunbeam";

/** The colors of the walls and the floor: pale stone, with the edges of the blue roof over it. */
export const CHURCH_PALETTE: Palette = {
	...DUNGEON_PALETTES[0],
	0: "#2c2a40",
	a: "#c4bfc6",
	b: "#d6d1d4",
	c: "#b8b2bc",
	d: "#9b95a5",
	e: "#bfb9c2",
	f: "#e4dfdd",
	A: "#f3ecdf",
	B: "#e2dad2",
	C: "#cfc7c6",
	D: "#aba3ae",
	E: "#7f788d",
	G: "#d5cdca",
	H: "#aea6b0",
	I: "#8f889b",
	J: "#6b657c",
	T: "#9cc4ec",
	U: "#4f7cc0",
	V: "#2a4275",
	X: "#120e1c",
	Y: "#1a1526",
	Z: "#0d0a15",
};

/** Every piece of the church. */
export const CHURCH_TILES: Tiles = join(
	cut("glass", GLASS),
	cut("niche", NICHE),
	cut("bay", BAY),
	cut("dais", DAIS),
	cut("great-dais", GREAT_DAIS),
	named("offering", OFFERING_CANDLES),
	cut("vigil", VIGIL),
	cut("candles", CANDLE_STAND),
	cut("column", NAVE_COLUMN),
	cut("far-altar", ALTAR),
	cut("memorial", MEMORIAL_SLAB),
	cutFrames("aisle", AISLES),
	cut("sunbeam", SUNBEAM),
	named("candle", CANDLE_FLAMES),
);

export { CANDLE_FRAMES } from "./church/candle";
export { FAR_CANDLES } from "./church/far-altar";
export { MEMORIAL_CANDLES, MEMORIAL_LEDGE } from "./church/memorial";
export { OFFERINGS } from "./church/offerings";
export { SUNBEAM_COLORS } from "./church/sunbeam";
