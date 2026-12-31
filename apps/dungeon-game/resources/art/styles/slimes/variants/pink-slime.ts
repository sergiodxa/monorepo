/**
 * The slime of the garden, with a flower over it. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../../../sprite";
import type { Variant } from "../slime";

import { only } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { set } from "./set";

/** Its colors. */
const COLORS: Palette = { a: "#ffd0e0", b: "#f088b4", c: "#a84880", p: "#fff4ff", q: "#ffcc40" };

/** A flower with five petals. */
const FLOWER = Bitmap.parse([".pp.pp.", "pppqppp", ".pqqqp.", "pppqppp", ".pp.pp."], {
	palettes: only(COLORS),
});

/** The slime of the garden, with a flower over it. */
export const pinkSlime: Variant = {
	palettes: dyed(COLORS, { b: "#80c8f0" }),
	inside: (figure, at) => set(figure, FLOWER, at(0.34, 0.92)),
};
