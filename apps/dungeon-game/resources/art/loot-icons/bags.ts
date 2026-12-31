/**
 * The icons of the magic bags, one body that swells with its size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Plate } from "../bitmap";
import type { Palette } from "../sprite";

import { EDGE, trace } from "../icon-lines";

/** The magic bags, from the smallest. */
export type BagSize = "basic" | "good" | "fine" | "master";

/** How each bag looks: how far it swells from its middle, its cloth and its clasp. */
const BAGS: Readonly<
	Record<BagSize, { half: number; top: number; pockets: boolean; colors: Palette }>
> = {
	basic: {
		half: 4,
		top: 7,
		pockets: false,
		colors: { a: "#d8a068", b: "#a87040", A: "#704828", g: "#c0b098", x: "#c0b098" },
	},
	good: {
		half: 5,
		top: 6,
		pockets: false,
		colors: { a: "#88c078", b: "#488050", A: "#285038", g: "#e0e8f0", x: "#e0e8f0" },
	},
	fine: {
		half: 6,
		top: 5,
		pockets: true,
		colors: { a: "#80a8f0", b: "#4068b8", A: "#284080", g: "#ffd850", x: "#7de8ff" },
	},
	master: {
		half: 6,
		top: 4,
		pockets: true,
		colors: { a: "#c090f0", b: "#7848b0", A: "#482870", g: "#ffd850", x: "#7de8ff" },
	},
};

/** The icon of a bag: a tied neck over a body that swells with its size. */
function bag(size: BagSize): Plate {
	let { colors, half, pockets, top } = BAGS[size];
	let rows = trace((x, y) => {
		let off = Math.abs(x - 7.5);
		if (y === top - 3) return off < 3 && x % 2 === 1 ? "a" : null;
		if (y === top - 2) return off < 2 ? "b" : null;
		if (y === top - 1) return off < 3 ? "g" : null;
		if (y < top) return null;
		let depth = y - top;
		let width = Math.min(half, 2.5 + depth * 1.5) - (y === 14 ? 1.5 : 0);
		if (off > width + 0.5) return null;
		let middle = Math.floor((top + 14) / 2) + 1;
		if (Math.abs(x - 7.5) + Math.abs(y - middle) < 2) return "x";
		if (pockets && y === middle + 2 && off > 2) return "g";
		if (size === "master" && y === 13) return "g";
		if (x - 7.5 < -width + 1.5 || (depth < 2 && x < 7)) return "a";
		return x - 7.5 > width - 2 || y > 12 ? "A" : "b";
	});
	return { bitmap: Bitmap.parse(rows, { palettes: { default: { o: EDGE, ...colors } } }) };
}

/** The icon of each bag. */
export const BAG_ICONS = {
	"bag-basic": bag("basic"),
	"bag-good": bag("good"),
	"bag-fine": bag("fine"),
	"bag-master": bag("master"),
} as const satisfies Readonly<Record<`bag-${BagSize}`, Plate>>;
