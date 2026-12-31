/**
 * The head of Thor, with a beard held by rings of gold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Thor, with a beard held by rings of gold. */
export const HEAD: Bitmap = drawn(
	[
		"...ooooooo...",
		"..obbbaaaAo..",
		".obcbbbaaaAo.",
		".obooooooaAo.",
		".obccbbbaaAo.",
		"obDcoobooaDAo",
		"obDcccbbaaDAo",
		"obbDDbbaDDaAo",
		"oabbDDDDDaaAo",
		".obabaabaaAo.",
		".obbaDbaDaAo.",
		"..obabaabAo..",
		"..oyyyYyyYo..",
		"...obbaaAo...",
		"...oyyyyYo...",
		"....obaAo....",
		".....ooo.....",
	],
	STATUE_COLORS,
);
