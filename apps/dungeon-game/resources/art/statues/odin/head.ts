/**
 * The head of Odin, with one eye under a wide hat and a long beard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Odin, with one eye under a wide hat and a long beard. */
export const HEAD: Bitmap = drawn(
	[
		".......oooo.......",
		"......oaaDDo......",
		".....oabaaDDo.....",
		".....obbaaDDo.....",
		".....oyyyyyYo.....",
		"..oooobbbaaDoooo..",
		"obccbbbbbaaaaaDDDo",
		".oooooooooooooooo.",
		"....oDcbbbboDo....",
		"....oAoobbooDo....",
		"....oAbbcbooDo....",
		"....oDbDDDDADo....",
		"....oDDaooaDDo....",
		"....oDcDaaDADo....",
		".....oDcDaADo.....",
		".....oDaDDADo.....",
		"......oDaADo......",
		"......oDaADo......",
		".......oDDo.......",
		"........oo........",
	],
	STATUE_COLORS,
);
