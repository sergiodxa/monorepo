/**
 * The head of Athena under a helmet with a crest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Athena under a helmet with a crest. */
export const HELMET: Bitmap = drawn(
	[
		"......ooooo.....",
		"....oozzyyyoo...",
		"...ozzyoooyyYo..",
		"..ozyoobbboyyYo.",
		"..ozobccbbaoyYo.",
		"..oyobcbbbaAoyYo",
		"...oobcbbbaAooYo",
		"...obccbbbaaAooo",
		"...obooobooooAo.",
		"...obo.ooo..oAo.",
		"...ooo......ooo.",
	],
	STATUE_COLORS,
);
