/**
 * What takes the place of the face in a game from a later version, in the list of the games.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** An arrow up, as large as a face, for the update the game waits for. */
export const NEWER = Bitmap.parse(
	[
		"..................",
		"..................",
		"........gg........",
		".......gggg.......",
		"......gggggg......",
		".....gggggggg.....",
		"....gggggggggg....",
		"...gggggggggggg...",
		"......gggggg......",
		"......gggggg......",
		"......gggggg......",
		"......gggggg......",
		"......gggggg......",
		"..................",
		"......gggggg......",
		"......gggggg......",
		"..................",
		"..................",
	],
	{ palettes: { default: { g: "#8a90b8" } } },
);
