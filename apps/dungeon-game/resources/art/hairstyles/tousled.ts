/**
 * Tousled hair, from every side: the whole head with its face. It fits under the headbands, the crowns and the
 * features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { BACK_NAPE, FRONT_FACE, SIDE_CHIN } from "./shared";

/** Tousled hair. */
export const TOUSLED: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"......ooo.oo....",
				"....oohhhohho...",
				"...ohhhhhhhhoo..",
				"..ohllllhhhhhho.",
				".ohlllhhhhhhhho.",
				".ohllhhhhhhhhHho",
				"ohhlhhhHhhHhhHho",
				"ohhhhHoHhhohHhHo",
				"oHhHHosoHhosoHHo",
				".oHosssoosssoHo.",
				...FRONT_FACE,
			],
		],
		side: [
			0,
			[
				"......ooo.oo....",
				"....oohhhohho...",
				"...ohhhhhhhhoo..",
				"..ohhllllhhhhho.",
				".ohhlllhhhhhhho.",
				".ohhllhhhhhhhhho",
				"ohhhlhhhhhHhhHho",
				"ohhhhhhhHhoHhoHo",
				"oHhhhhHhosoHoso.",
				".oHhhHHosssssso.",
				".oHHhosSsssowso.",
				"..oHHosSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"....oo.ooo......",
				"...ohhohhhoo....",
				"..oohhhhhhhho...",
				".ohhllllhhhhho..",
				".ohlllhhhhhhhho.",
				"ohhllhhhhhhhhho.",
				"oHhlhhhhhhhhhhHo",
				"oHhhhhhhhhhhhhHo",
				"oHhhhHhhhhHhhhHo",
				".oHhhHhhhhHhhHo.",
				".ooHhHHhhHHhHoo.",
				".osoHHoHHoHHoso.",
				...BACK_NAPE,
			],
		],
	}),
};
