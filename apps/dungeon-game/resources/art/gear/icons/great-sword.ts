/**
 * The icon of the long sword of orichalcum, wider than those of the other metals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The wider sword of orichalcum, with a stone in its guard. */
export const GREAT_SWORD_ICON = Bitmap.parse(
	[
		"............oooo",
		"...........obbbo",
		"..........obbaAo",
		".........obbaAAo",
		"........obbaAAo.",
		".......obbaAAo..",
		"..oo..obbaAAo...",
		".oggoobbaAAo....",
		".ogggobaAAo.....",
		"..oggrrAAo......",
		"...orrrgo.......",
		"...oggrggo......",
		"..okoogggo......",
		".okko.oggo......",
		"oggo...oo.......",
		"ooo.............",
	],
	{
		palettes: {
			default: {
				o: EDGE,
				b: "#fffbc8",
				a: "#ffd048",
				A: "#d87820",
				g: "#e08828",
				r: "#58f0e0",
				k: "#a83850",
			},
		},
	},
);
