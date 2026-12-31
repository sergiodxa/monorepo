/**
 * The slime of the forest, with drops of poison inside. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../../../sprite";
import type { Variant } from "../slime";

import { only } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { isFlat } from "./is-flat";
import { set } from "./set";

/** Its colors. */
const COLORS: Palette = { a: "#d8a0f8", b: "#9854cc", c: "#542c84", g: "#a0f060", h: "#f0ffc0" };

/** A drop of poison about to fall. */
const DROP = Bitmap.parse([".g.", "ghg", "ggg", ".g."], { palettes: only(COLORS) });

/** The slime of the forest, with drops of poison inside. */
export const purpleSlime: Variant = {
	palettes: dyed(COLORS, { b: "#5c9ce0" }),
	isEmpty: true,
	inside(figure, at, moment) {
		if (isFlat(moment)) return;
		set(figure, DROP, at(-0.4, 0.36));
		set(figure, DROP, at(0.12, 0.6));
		set(figure, DROP, at(0.5, 0.3));
	},
};
