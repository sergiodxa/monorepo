/**
 * The slime of the temple, with a shell inside. One of the variants of the slime.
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
const COLORS: Palette = { a: "#b8fff0", b: "#38c8bc", c: "#187080", p: "#fff0d0", q: "#e09070" };

/** A shell that curls. */
const SHELL = Bitmap.parse(["..pppp.", ".pqppqp", "pqpqpqp", "pqpppqp", ".pqqqp."], {
	palettes: only(COLORS),
});

/** The slime of the temple, with a shell inside. */
export const turquoiseSlime: Variant = {
	palettes: dyed(COLORS, { b: "#e87890" }),
	isEmpty: true,
	inside(figure, at, moment) {
		if (!isFlat(moment)) set(figure, SHELL, at(0.12, 0.46));
	},
};
