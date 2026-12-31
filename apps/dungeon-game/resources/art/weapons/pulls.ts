/**
 * How a bow is drawn at each moment of drawing it. Its wood stays still and only the string moves, so the moments
 * of one bow are the frames of a sprite made from the upper half of its wood.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import type { Grid, Palette } from "../sprite";

/** The palettes of a bow, by name. */
type Looks<Name extends string> = Readonly<Record<Name | "default", Palette>>;

/** How far back the string of a bow is, in pixels, at each moment of drawing it. */
export const PULLS = { rest: 0, half: 3, full: 7 } as const;

/** A moment of drawing a bow. */
export type Pull = keyof typeof PULLS;

/** The column of a bow's string at rest, which leaves room behind it for the string pulled back. */
export const STRING_AT = 7;

/** A bow with its string at a distance from the wood. */
function strung<Name extends string>(limb: Grid, palettes: Looks<Name>, pull: number) {
	let wood = [...limb, ...limb.slice(0, -1).reverse()];
	let middle = (wood.length - 1) / 2;
	let rows = wood.map((row, y) => {
		let back = Math.round((1 - Math.abs(y - middle) / middle) * pull);
		let line = Array.from(`${".".repeat(STRING_AT)}${row}`);
		if (y > 0 && y < wood.length - 1 && line[STRING_AT - back] === ".")
			line[STRING_AT - back] = "w";
		return line.join("");
	});
	return Bitmap.parse(rows, { palettes });
}

/** A bow aimed to the right, from its upper limb down to the middle of its grip. The string is the color `w`. */
export function bowOf<Name extends string>(limb: Grid, palettes: Looks<Name>) {
	return new Sprite({
		frames: {
			rest: strung(limb, palettes, PULLS.rest),
			half: strung(limb, palettes, PULLS.half),
			full: strung(limb, palettes, PULLS.full),
		},
	});
}
