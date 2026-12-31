/**
 * The head of Poseidon, with his crown and a beard that falls in waves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Poseidon, with his crown and a beard that falls in waves. */
export const HEAD: Bitmap = drawn(
	[
		"........oo........",
		".......oico.......",
		"...o...oiIo...o...",
		"..ozo.ooyoo..ozo..",
		"..oyzoozyyoozyYo..",
		"..oyyyzyyyyyyyYo..",
		"..oyyyyyyyyyYYYo..",
		"..oooooooooooooo..",
		"..oDbccbbbaaDDo...",
		".obDcoobbooaDADo..",
		".oaDbbbccbbaDADo..",
		".oaADcbDDDbADaDo..",
		".obDoccbaaabaADDo.",
		".oaDobcbcabbaDaDo.",
		"..oAoDbcbbaaADoDo.",
		"....obDcbaDAo.....",
		".....oDbAaDo......",
		"......obDAo.......",
		".......oDo........",
		"........o.........",
	],
	STATUE_COLORS,
);
