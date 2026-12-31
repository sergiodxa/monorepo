/**
 * A bun on top of the head, from every side: the whole head with its face. It fits under the headbands, the crowns
 * and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { EARED_FACE, SIDE_CHIN } from "./shared";

/** A bun on top of the head. */
export const BUN: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"....oooooooo....",
				"...ohhllhhhho...",
				"...ohlhhhhhHo...",
				"...oHhhhhhHHo...",
				"..ooooHHHHoooo..",
				".ohhhlhhhhhhhho.",
				".ohhlhHHHHhhhHo.",
				".ohhHssssssHhHo.",
				".oHHssssssssHHo.",
				".oHssssssssssHo.",
				...EARED_FACE,
			],
		],
		side: [
			0,
			[
				".ooooo..........",
				"ohhllho.........",
				"ohlhhhHo........",
				"ohhhhhHooooo....",
				"oHhhhHHohhhhoo..",
				".oHHHHohlhhhhho.",
				"..oooohlhhhhhHo.",
				".ohhhHhhhhHHsso.",
				".oHhhhhhHHsssso.",
				".oHHhhHosssssso.",
				".ooHHosSsssowso.",
				"..ooSosSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"....oooooooo....",
				"...ohhllhhhho...",
				"...ohlhhhhhHo...",
				"...ohhhhhhHHo...",
				"..ooHhhhhHHooo..",
				".ohhoHHHHHHohho.",
				".ohhhooooooHhHo.",
				".ohhHhHhhHhHhHo.",
				".oHhhHhhhhHhhHo.",
				".oHHhhHhhHhhHHo.",
				"oSoHHhhhhhhHHoSo",
				".ooSHHHHHHHHSoo.",
				"..oSSssssssSSo..",
				"...oooooooooo...",
			],
		],
	}),
};
