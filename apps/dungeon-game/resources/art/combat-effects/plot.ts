/**
 * What draws the light of a fight: a rule that is asked for the color of each pixel, measured from the middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The colors of a spark, from its heart to its last ember. */
export const LIGHT = {
	default: { white: "#ffffff", yellow: "#ffe890", orange: "#f0a030", ember: "#a84c28" },
} as const;

/** Draws a frame by asking for the color of each pixel, measured from its middle. */
export function plot<Color extends string>(
	width: number,
	height: number,
	palettes: { readonly default: Readonly<Record<Color, string>> },
	pick: (x: number, y: number) => NoInfer<Color> | null,
): Bitmap<Color> {
	return new Bitmap<Color>({ width, height, palettes }).paint((x, y) =>
		pick(x - (width - 1) / 2, y - (height - 1) / 2),
	);
}
