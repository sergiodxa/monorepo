/**
 * The icon of the staff of Lerna, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { SERPENT } from "../colors";

/** Three heads of the Hydra on one shaft, from corner to corner. */
export const LERNA_ICON = Bitmap.parse(
	[
		".......ooo.ooo..",
		"......ogggoxggo.",
		"......oxggogggo.",
		".......oggoggo..",
		".......oGgGgooo.",
		"........oGggggxo",
		".......oggGggggo",
		"......oggooGooo.",
		".....oGgo.oo....",
		"....oggo........",
		"...oGgo.........",
		"..oggo..........",
		".oGgo...........",
		"oggo............",
		"oGo.............",
		".o..............",
	],
	{ palettes: { default: { ...SERPENT, o: EDGE } } },
);
