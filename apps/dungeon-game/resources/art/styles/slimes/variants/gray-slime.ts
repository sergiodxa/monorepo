/**
 * The slime of the catacombs, with a skull and bones inside. One of the variants of the slime.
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
const COLORS: Palette = {
	a: "#d4d4dc",
	b: "#94949c",
	c: "#54545f",
	i: "#fffbe8",
	j: "#c8bca0",
	k: "#2c2c38",
};

/** The skull inside of the gray one, whole and seen from the side. */
const SKULL = Bitmap.parse(
	[".iiiii.", "iiiiiii", "iiiiiij", "ikkikkj", "ikkikkj", "iiikiij", ".iiiij.", ".ijiji."],
	{ palettes: only(COLORS) },
);

/** A long bone with a knob at each end. */
const BONE = Bitmap.parse(["ii....", "iii...", ".iii..", "..iii.", "...iij", "....jj"], {
	palettes: only(COLORS),
});

/** The slime of the catacombs, with a skull and bones inside. */
export const graySlime: Variant = {
	palettes: dyed(COLORS, { a: "#e0c8f0", b: "#a484c4", c: "#60487c" }),
	isEmpty: true,
	inside(figure, at, moment) {
		if (isFlat(moment)) return;
		set(figure, BONE, at(-0.46, 0.34));
		let isAway = moment.view === "up";
		set(figure, isAway ? BONE : SKULL, at(moment.view === "side" ? 0.34 : 0.2, 0.5));
	},
};
