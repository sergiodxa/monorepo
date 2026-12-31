/**
 * The mark of a trophy: a pair of horns, for what a boss leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { RARITY_COLORS } from "../rarities";

const [LIGHT, BODY] = RARITY_COLORS.trophy;

/** The mark of a trophy: a pair of horns, for what a boss leaves. */
export const HORNS: Bitmap = Bitmap.parse(
	["oo.......oo", "owo.....owo", "owwooooowwo", "olwwwowwwlo", ".olllolllo.", "..oolmloo.."],
	{
		palettes: { default: { o: EDGE, l: LIGHT, m: BODY, w: "#ffffff" } },
	},
);
