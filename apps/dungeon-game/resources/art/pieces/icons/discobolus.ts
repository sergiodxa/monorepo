/**
 * The icon of the disc of the Discobolus, for the menus and for what lies on the floor, in the colors it has in a
 * hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The disc of the Discobolus, inside an outline that also reads on dark windows. */
export const DISCOBOLUS_ICON = Bitmap.parse(
	[
		"................",
		".....bbbbba.....",
		"...bbaaaaaaAA...",
		"..bagggggggaaA..",
		"..bgbbbbaaaGaA..",
		".bagbbbaaaaGaaA.",
		".bgbbbggggaaGaA.",
		".bgbbgbbaGaaGaA.",
		".agbagbaaGaaGaA.",
		".agaagaaAGaAGAA.",
		".aagaaGGGaAGaAA.",
		"..agaaaaAAAGAA..",
		"..aaGGGGGGGaAA..",
		"...AAaaaaaAAA...",
		".....AAAAAA.....",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.discobolus } } },
).outline("o");
