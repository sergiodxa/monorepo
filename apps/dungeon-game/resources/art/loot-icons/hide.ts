/**
 * The hide a foe can leave of itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE, outline } from "../icon-lines";

/** The hide of an animal, stretched. */
export const HIDE = Bitmap.parse(
	outline([
		"................",
		"..aa........aa..",
		"..abaa....aabb..",
		"...abbaaaabbb...",
		"....abbbbbbb....",
		"....abbAbbbb....",
		"....abbbbAbb....",
		"...aabbbbbbbb...",
		"...abbAbbbbbb...",
		"....abbbbAbb....",
		"....abbbbbbb....",
		"...abbbAAbbbb...",
		"..abbA.AA.Abbb..",
		"..bAA..AA..AAb..",
		".......A........",
		"................",
	]),
	{ palettes: { default: { o: EDGE, a: "#d8a068", b: "#a06838", A: "#684024" } } },
);
