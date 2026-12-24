/**
 * The logo of the wiki: the first word of the game's name in the gold letters of its title, and the rest small
 * and silver under it, so it stays legible in the bar at the top of a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Pixels } from "./sprite";
import type { Dot } from "./title";

import { GLYPHS } from "./pixel-font";
import { engrave, GOLD, write } from "./title";

/** How many pixels of the file each pixel of the drawing takes, so it stays sharp on dense screens. */
export const LOGO_SCALE = 4;

/** The size of the drawing, with room for the dark edge and the shadow. */
const LOGO_SIZE = { width: 84, height: 28 } as const;

/** A bright silver: strokes one pixel wide are all edge, so the edge is light here. */
const BRIGHT_SILVER = ["#ffffff", "#d3e2f4", "#d3e2f4", "#b4c6e0", "#c4d4ea"] as const;

/** Writes with the small letters of the game, stretched apart to reach a width. */
function writeSmall(words: readonly string[]): Grid {
	let rows = words.map((word) =>
		Array.from({ length: 7 }, (_, row) =>
			Array.from(word, (letter) => GLYPHS[letter]!.rows[row]!).join(".."),
		),
	);
	return rows[0]!.map((_, row) => rows.map((word) => word[row]!).join("......"));
}

/** The logo, on nothing. */
export function drawWikiLogo(): Pixels {
	let { height, width } = LOGO_SIZE;
	let across = width * LOGO_SCALE;
	let pixels = new DataView(new ArrayBuffer(across * height * LOGO_SCALE * 4));
	let dot: Dot = (x, y, paint) => {
		if (x < 0 || y < 0 || x >= width || y >= height) return;
		let value = Number.parseInt(`${paint.slice(1)}ff`, 16);
		for (let row = 0; row < LOGO_SCALE; row++) {
			for (let column = 0; column < LOGO_SCALE; column++) {
				let place = (y * LOGO_SCALE + row) * across + x * LOGO_SCALE + column;
				pixels.setUint32(place * 4, value);
			}
		}
	};
	let small = writeSmall(["GAME", "WIKI"]);
	engrave(dot, write("DUNGEON", 2), 1, 1, GOLD, 2);
	engrave(dot, small, Math.floor((width - small[0]!.length) / 2), 18, BRIGHT_SILVER, 1);
	return {
		width: across,
		height: height * LOGO_SCALE,
		data: new Uint8ClampedArray(pixels.buffer as ArrayBuffer),
	};
}
