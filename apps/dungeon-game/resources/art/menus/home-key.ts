/**
 * The key the Guild gives to a new character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The key of the character's home, as tall and wide as the icons of the items. */
export const HOME_KEY = Bitmap.parse(
	[
		"................",
		"..ooooo.........",
		".owyyyyo........",
		"owyooodyo.......",
		"oyo...oyo.......",
		"oyo...oyo.......",
		"oyyooodyo.......",
		".oyyyydyyo......",
		"..oooooyydo.....",
		".......oyydo....",
		"........oyydo...",
		".........oyydo..",
		"........oydyydo.",
		".........oo.odyo",
		".............oo.",
		"................",
	],
	{
		palettes: {
			default: {
				o: "#241410",
				y: "#ffd35a",
				w: "#fff6cc",
				d: "#c08030",
			},
		},
	},
);
