/**
 * The mark of a set: three rings linked together, for what goes with others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { RARITY_COLORS } from "../rarities";

const [LIGHT, BODY] = RARITY_COLORS.set;

/** The mark of a set: three rings linked together, for what goes with others. */
export const RINGS: Bitmap = Bitmap.parse(
	[
		"...............",
		"...............",
		"..ooo.ooo.ooo..",
		".owwwowwwowwwo.",
		"owooowooowooowo",
		".olllolllolllo.",
	],
	{
		palettes: { default: { o: EDGE, l: LIGHT, m: BODY, w: "#ffffff" } },
	},
);
