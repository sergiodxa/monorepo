/**
 * The slime of the mine, with stones caught in it. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../../../sprite";
import type { Variant } from "../slime";

import { ball, only } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { isFlat } from "./is-flat";
import { set } from "./set";

/** Its colors. */
const COLORS: Palette = { a: "#c89868", b: "#8c5c3c", c: "#54342c", g: "#b8b0a4", h: "#787078" };

/** A stone caught in the brown one, lit from the upper left. */
const STONE = Bitmap.parse([".gg.", "gggh", "ghhh", ".hh."], { palettes: only(COLORS) });

/** The slime of the mine, with stones caught in it. */
export const brownSlime: Variant = {
	palettes: dyed(COLORS, { a: "#e8b8a8", b: "#c0705c", c: "#7c3838" }),
	isEmpty: true,
	behind(figure, at) {
		let [x, y] = at(0.3, 0.92);
		figure.draw(ball(x, y, 3.4, 2.8, "gh"));
	},
	inside(figure, at, moment) {
		if (isFlat(moment)) return;
		for (let place of [
			[-0.42, 0.34],
			[0.12, 0.58],
			[0.46, 0.28],
		] as const)
			set(figure, STONE, at(place[0], place[1]));
	},
};
