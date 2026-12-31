/**
 * Two round puffs, from every side: the whole head with its face. It fits under the headbands, the crowns and the
 * features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { EARED_FACE, SIDE_CHIN } from "./shared";

/** Two round puffs. */
export const PUFFS: Style = {
	head: sidesOf({
		down: [
			0,
			[
				".oooo......oooo.",
				"ohlhho....ohlhho",
				"olhhhHo..olhhhHo",
				"ohhhHHoooohhhHHo",
				"oHHHHohhhhoHHHHo",
				".ooohhhHHhhhooo.",
				".ohhlhHssHhhhHo.",
				".ohhHssssssHhHo.",
				".oHHssssssssHHo.",
				".oHossssssssoHo.",
				...EARED_FACE,
			],
		],
		side: [
			0,
			[
				"...ooooo........",
				"..ohlhhho.......",
				".ohlhhhhHo......",
				".ohhhhhHHooo....",
				".oHhhhHHohhhoo..",
				"..oHHHoohhhhhho.",
				".ohoooHhhhhhhHo.",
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
				".oooo......oooo.",
				"ohlhho....ohlhho",
				"olhhhHo..olhhhHo",
				"ohhhHHoooohhhHHo",
				"oHHHHohHHhoHHHHo",
				".ooohhhHHhhhooo.",
				".ohhhhhHHhhhhHo.",
				".ohhhhhHHhhhhHo.",
				".oHhhhhHHhhhhHo.",
				".oHHhhhHHhhhHHo.",
				"oSoHHhhHHhhHHoSo",
				".ooSHHHSSHHHSoo.",
				"..oSSssssssSSo..",
				"...oooooooooo...",
			],
		],
	}),
};
