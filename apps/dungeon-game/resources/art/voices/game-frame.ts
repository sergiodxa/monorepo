/**
 * The frame around the words of the game itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GAME_COLORS } from "./game-colors";

/** A thin square line and nothing else, for the game giving a notice. */
export const GAME_FRAME = Bitmap.parse(["kkkkk", "klllk", "klnlk", "klllk", "kkkkk"], {
	palettes: GAME_COLORS,
});
