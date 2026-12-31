/**
 * The longbow of Robin Hood in a hand, at each moment of drawing it. It is as long as any other bow, with an upper
 * limb of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bowOf } from "../../weapons/pulls";
import { OUTLINE, PIECE_COLORS } from "../colors";

/** The longbow of Robin Hood: a plain bow of yew wrapped in green, with a feather tied near each tip. */
export const ROBIN = bowOf(
	[
		"oo......",
		"okoof...",
		".okKofo.",
		"..okKo..",
		"...okKo.",
		"...okkKo",
		"....okKo",
		"....ogGo",
		"....ogGo",
	],
	{ default: { o: OUTLINE, G: "#28683c", ...PIECE_COLORS.robin } },
);
