/**
 * The face of the llama from the front, for the status and the button to ride.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COLORS } from "./colors";

/** Its face. */
export const FACE = Bitmap.parse(
	[
		"..oo........oo..",
		".oFFo......oFFo.",
		".oFiFo....oFiFo.",
		".oFiFooooooFiFo.",
		"..oFoaaaaaaoFo..",
		"...oaaaaaaaaao..",
		"..oaaaaaaaaaabo.",
		"..oaaaffffaabbo.",
		"..obvxffffxvbbo.",
		"..oafxffffxfabo.",
		"..oaffffffffabo.",
		"...offiiiiffbo..",
		"...ofinnnniffo..",
		"...offinniffo...",
		"....offFFffo....",
		".....oooooo.....",
	],
	{ palettes: { default: COLORS } },
);
