/**
 * The logo of the wiki: the first word of the game's name in the gold letters of its title, and the rest small
 * and silver under it, so it stays legible in the bar at the top of a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Font } from "@sdxc/pixel-art/font";

import type { Pixels } from "./sprite";
import type { Dot } from "./title";

import { LETTERS } from "./pixel-font";
import { engrave, GOLD, logoFont } from "./title";

/** How many pixels of the file each pixel of the drawing takes, so it stays sharp on dense screens. */
export const LOGO_SCALE = 4;

/** The size of the drawing, with room for the dark edge and the shadow. */
const LOGO_SIZE = { width: 84, height: 28 } as const;

/** A bright silver: strokes one pixel wide are all edge, so the edge is light here. */
const BRIGHT_SILVER = ["#ffffff", "#d3e2f4", "#d3e2f4", "#b4c6e0", "#c4d4ea"] as const;

/** The room between two small words, which with the gaps around it is of six pixels. */
const BLANK = LETTERS.write(" ").crop({ x: 0, y: 0, width: 2, height: 1 });

/** The small letters of the game, stretched apart to reach a width. */
const SMALL = new Font({ ...Object.fromEntries(LETTERS), " ": BLANK }, { gap: 2 });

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
	let small = SMALL.write("GAME WIKI").trim();
	engrave(dot, logoFont(2).write("DUNGEON"), 1, 1, GOLD, 2);
	engrave(dot, small, Math.floor((width - small.width) / 2), 18, BRIGHT_SILVER, 1);
	return {
		width: across,
		height: height * LOGO_SCALE,
		data: new Uint8ClampedArray(pixels.buffer as ArrayBuffer),
	};
}
