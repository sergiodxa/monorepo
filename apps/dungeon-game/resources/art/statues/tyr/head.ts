/**
 * The head of Tyr, with his hair in a band and a long beard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Tyr, with his hair in a band and a long beard. */
export const HEAD: Bitmap = drawn(
	[
		".....oo.oooo....",
		"...ooaDobaDboo..",
		"..obDbbDabDaDAo.",
		".obDbcDbbDaADDo.",
		".oyyyyzzyyyyyYo.",
		"obDAbcccbbbaADAo",
		"oaDAoobbbooaDADo",
		"obDAcobbaocaDADo",
		"oaDabbccaaaADDAo",
		"obaDaDDDDDaDDADo",
		"oaDDbDaaADaADDoo",
		".ooDaboooaAADo..",
		"..oobbbaaaAAoo..",
		"...obabaaAaAo...",
		"...obabaAaAAo...",
		"....obabaAAo....",
		".....obaAAo.....",
		"......oooo......",
	],
	STATUE_COLORS,
);
