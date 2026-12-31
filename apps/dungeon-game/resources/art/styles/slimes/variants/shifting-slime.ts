/**
 * The slime of the dragons, which changes with each of the three breaths. One of the variants of the slime.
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
	a: "#ffd890",
	b: "#f0683c",
	c: "#a02838",
	i: "#f4fcff",
	j: "#a8d8f4",
	k: "#5c84c0",
	m: "#d0f090",
	n: "#58b060",
	l: "#286050",
	p: "#fff4c0",
};

/** The signs of the three breaths the one of the dragons goes through. */
const FLAME = Bitmap.parse(["..p..", ".pp..", ".ppp.", "ppppp", "ppppp", ".ppp."], {
	palettes: only(COLORS),
});

const FLAKE = Bitmap.parse(["p.p.p", ".ppp.", "ppppp", ".ppp.", "p.p.p"], {
	palettes: only(COLORS),
});

const LEAF = Bitmap.parse(["...pp", "..ppp", ".pppp", ".ppp.", "p.p..", "p...."], {
	palettes: only(COLORS),
});

/** The slime of the dragons, which changes with each of the three breaths. */
export const shiftingSlime: Variant = {
	palettes: dyed(COLORS, { b: "#e060b0", j: "#d0b0f8", n: "#c0b048" }),
	isEmpty: true,
	tones: ({ phase }) => ["abc", "ijk", "mnl"][phase % 3]!,
	inside(figure, at, moment) {
		if (isFlat(moment)) return;
		let sign = [FLAME, FLAKE, LEAF][moment.phase % 3]!;
		set(figure, sign, at(0.14, 0.44));
	},
};
