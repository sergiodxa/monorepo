/**
 * The icon of the long sword of iron and that of steel, one shape in two palettes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The sword, point to the upper right, in iron as it is. */
export const SWORD_ICON = Bitmap.parse(
	[
		".............ooo",
		"............obbo",
		"...........obaAo",
		"..........obaAo.",
		".........obaAo..",
		"........obaAo...",
		".......obaAo....",
		"..o...obaAo.....",
		".ogo.obaAo......",
		".oggobaAo.......",
		"..oggaAo........",
		"...oggo.........",
		"..okoggo........",
		".oko.oggo.......",
		"okko..oo........",
		"ooo.............",
	],
	{
		palettes: {
			default: { o: EDGE, b: "#ccd2dc", a: "#98a0b0", A: "#646c80", g: "#5c6274", k: "#8c5034" },
			steel: { b: "#ffffff", a: "#c8dcf8", A: "#7c9cd0", g: "#4878d0", k: "#e8ecf8" },
		},
	},
);
