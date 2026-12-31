/**
 * The wide hat of Pachamama.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The wide hat of Pachamama. */
export const HAT: Bitmap = drawn(
	[
		"......ooooooo......",
		".....obccbbaAo.....",
		".....obcbbbaAo.....",
		".....oyzyyzyYo.....",
		"..oooobbbbbaAoooo..",
		".obcccccbbbbbaaaAo.",
		"obbbbbbbaaaaaaAAADo",
		".ooooooooooooooooo.",
	],
	STATUE_COLORS,
);
