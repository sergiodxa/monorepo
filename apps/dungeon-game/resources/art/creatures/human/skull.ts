/**
 * The skull of the creatures of bones, from every side, with a light in its eyes that goes out when it hurts.
 * Each creature wears it in its own colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { only } from "../figure";

/** What the skull is drawn with: the bones of a skeleton and a yellow light in their eyes. */
const PALETTES = only({ o: "#1d1626", s: "#ece3cd", S: "#b3a48f", x: "#ffe860" });

/** The skull, by the side it is seen from. */
export const SKULL = new Sprite({
	frames: {
		down: Bitmap.parse(
			[
				"....oooooo....",
				"..oossssssoo..",
				".ossssssssssSo",
				".ossssssssssSo",
				"osssssssssssSo",
				"ossooossooosSo",
				"ossoxossoxosSo",
				"ossooossooosSo",
				".oSsssoosssSo.",
				"..oSsssssSSo..",
				"..osososoSSo..",
				"...oooooooo...",
			],
			{ palettes: PALETTES },
		),
		side: Bitmap.parse(
			[
				"....oooooo....",
				"..oossssssoo..",
				".ossssssssssoo",
				"osssssssssssso",
				"oSssssssssssso",
				"oSssssssooosso",
				"oSssssssoxosso",
				"oSSsssssooosso",
				".oSSsssssssoo.",
				"..ooSSsssssso.",
				"....oSsososo..",
				".....ooooooo..",
			],
			{ palettes: PALETTES },
		),
		up: Bitmap.parse(
			[
				"....oooooo....",
				"..oossssssoo..",
				".osssssssssSo.",
				"ossssssssssSSo",
				"ossssssssssSSo",
				"ossssssssssSSo",
				"ossssssssssSSo",
				"osssssssssSSSo",
				".oSssssssSSSo.",
				"..oSSSSSSSSo..",
				"...oSSooSSo...",
				"....oo..oo....",
			],
			{ palettes: PALETTES },
		),
	},
});

/** The same skull with its eyes out. */
export const DARK_SKULL = new Sprite({
	frames: { down: darkened("down"), side: darkened("side"), up: darkened("up") },
});

/** A side of the skull with the light of its eyes gone. */
function darkened(view: "down" | "side" | "up"): Bitmap {
	return SKULL.frame(view)
		.clone()
		.paint((_x, _y, color) => (color === "x" ? "o" : color));
}
