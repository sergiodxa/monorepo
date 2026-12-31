/**
 * Long hair that falls over the back, from every side: the whole head with its face, and what hangs over the body.
 * It fits under the headbands, the crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { FRONT_FACE, SIDE_CHIN } from "./shared";

/** Long hair that falls over the back. */
export const LONG: Style = {
	head: sidesOf({
		down: [
			0,
			[
				".....ooooooo....",
				"...oohhhhhhhoo..",
				"..ohhhhhhlhhhho.",
				".ohhhhhhlllhhho.",
				".ohhhhhhhllhhhho",
				"ohhhhhhHhhhhhhho",
				"ohhhhhHoHhhhhhHo",
				"ohhhHHosoHhhhhHo",
				"oHHHoosssoHHhhHo",
				".oHosssssssoHHo.",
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
				".oHhhHhhhhHhhHo.",
				".oHhhHhhhhHhhHo.",
				".oHhhHhhhhHhhHo.",
				".oHhHHhhHhHhhHo.",
			],
		],
	}),
	hang: sidesOf({
		side: [
			10,
			[
				"oHhhHo..........",
				"oHhhHHo.........",
				"oHhhhHo.........",
				"oHhhhHHo........",
				"oHhhhHHo........",
				".oHhhHHo........",
				".oHHhHo.........",
				"..oHHo..........",
				"...oo...........",
			],
		],
		up: [
			14,
			[
				"..oHhHhhHhHhHo..",
				"..oHhHhHHhHhHo..",
				"...oHHhHHhHHo...",
				"...oHoHHHHoHo...",
				"....o.oHHo.o....",
				".......oo.......",
			],
		],
	}),
};
