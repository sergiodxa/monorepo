/**
 * The hair of Loki.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The hair of Loki. */
export const HAIR: Bitmap = drawn(
	[
		"......oo....",
		"..ooooAAoo..",
		".oDAAAADAAo.",
		"oDAADAAADAAo",
		"oDADooooDDAo",
		"oAD......DAo",
		"oAo......oAo",
		"oDo......oDo",
		"oAo......oAo",
		".oo......oo.",
	],
	STATUE_COLORS,
);
