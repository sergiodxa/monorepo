/**
 * The fire some foes warm themselves by.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { PASTIME_COLORS } from "./colors";

/** Three moments of a fire small enough to put out with a foot. */
export const SMALL_FIRE = new Sprite({
	frames: {
		tall: Bitmap.parse(
			[
				".......o........",
				"......oro.......",
				"......orro......",
				".....orfro......",
				"....oRrffro.....",
				"....orffwro.....",
				"....orfwwfro....",
				"...oRrfwwfro....",
				"...oRrfwfrRo....",
				".oooRRrfrRRooo..",
				"ollLooRRRoolllo.",
				"oLLllllLLllLLLo.",
				".oooLLLllLLooo..",
				"....oooooo......",
			],
			{ palettes: PASTIME_COLORS },
		),
		low: Bitmap.parse(
			[
				"................",
				".......oo.......",
				".....oorro......",
				"....oRorro......",
				"....orrffo......",
				"....orfffro.....",
				"...oRrfwfro.....",
				"...orffwwfro....",
				"...oRrfwwfRo....",
				".oooRRrffRRooo..",
				"ollLooRRRoolllo.",
				"oLLllllLLllLLLo.",
				".oooLLLllLLooo..",
				"....oooooo......",
			],
			{ palettes: PASTIME_COLORS },
		),
		split: Bitmap.parse(
			[
				"........o.......",
				".......oro......",
				".....o.orro.....",
				"....orooffro....",
				"....orrffro.....",
				"....orfwfro.....",
				"....orfwffro....",
				"...oRffwwfRo....",
				"...oRrfwwfRo....",
				".oooRRrffRRooo..",
				"ollLooRRRoolllo.",
				"oLLllllLLllLLLo.",
				".oooLLLllLLooo..",
				"....oooooo......",
			],
			{ palettes: PASTIME_COLORS },
		),
	},
});
