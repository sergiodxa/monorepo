/**
 * The skull over the entrance to the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The skull over the entrance to the dungeon. */
export const SKULL: Bitmap = drawn(
	[
		".....0000.....",
		"...00gggg00...",
		"..0gNNNNNNO0..",
		"..0N!NNNN!O0..",
		".0gNNNNNNNNO0.",
		".0N000NN000O0.",
		".0N0?0NN0?0O0.",
		".0N000NN000O0.",
		".0NNNN00NNNO0.",
		"..0NNN00NNO0..",
		"...0NNNNNO0...",
		"...0N0N0NO0...",
		"...0N0N0NO0...",
		"....000000....",
	],
	TOWN_PALETTE,
);
