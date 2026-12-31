/**
 * How a jewel is put together: its own drawing over the hoop of a ring or under the cord of an amulet, in its own
 * metal and inside an outline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { EDGE, ICON_SIZE } from "../../icon-lines";

import { CORD } from "./cord";
import { HOOP } from "./hoop";

/** The names of what every ring and every cord is drawn with. */
type Tone = "light metal" | "metal" | "dark metal";

/** What tells a jewel from others, apart from its drawing. */
interface Jewel<Color extends string> {
	/** The light, middle and dark of its metal or its cord. */
	metal: readonly [light: string, middle: string, dark: string];
	/** The colors of its own drawing. */
	colors: Readonly<Record<Color, string>>;
	/** The color each key of its own drawing stands for. */
	keys: Readonly<Record<string, NoInfer<Color> | Tone>>;
}

/** Lays a drawing over what holds it, each from a row on. The drawing goes in the middle. */
function mounted(
	own: Grid,
	from: number,
	base: Bitmap<Tone>,
	start: number,
	{ colors, keys, metal }: Jewel<string>,
): Bitmap {
	let [light, middle, dark] = metal;
	let palettes: { default: Record<string, string> } = {
		default: { edge: EDGE, "light metal": light, metal: middle, "dark metal": dark, ...colors },
	};
	let jewel = Bitmap.parse(own, { palettes, keys });
	return new Bitmap<string, string>({ width: ICON_SIZE, height: ICON_SIZE, palettes })
		.stamp(base, 0, start)
		.stamp(jewel, Math.floor((ICON_SIZE - 1 - jewel.width) / 2), from)
		.outline("edge");
}

/** A ring, whose drawing stands on the hoop. */
export function ring<Color extends string>(own: Grid, jewel: Jewel<Color>): Bitmap {
	return mounted(own, 8 - own.length, HOOP, 6, jewel);
}

/** An amulet, whose drawing hangs from the cord. */
export function amulet<Color extends string>(own: Grid, jewel: Jewel<Color>): Bitmap {
	return mounted(own, 6, CORD, 1, jewel);
}
