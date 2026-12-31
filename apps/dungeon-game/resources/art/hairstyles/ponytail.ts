/**
 * A ponytail tied with a ribbon at the crown, from every side: the whole head with its face, and what hangs over the
 * body. It fits under the headbands, the crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { FRONT_FACE, SIDE_CHIN } from "./shared";

/** A ponytail tied with a ribbon at the crown. */
export const PONYTAIL: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"......oooo......",
				".....ohhlho.....",
				".....oHhhHo.....",
				"....oorRRroo....",
				"..oohhllhhhhoo..",
				".ohhllhhhhhhhho.",
				".ohlhhhHhhHhhHo.",
				".ohhhHoHhhoHhHo.",
				".oHHosoHhosoHHo.",
				".oHosssoosssoHo.",
				...FRONT_FACE,
			],
		],
		side: [
			0,
			[
				"...ooo..........",
				"..ohhhoo........",
				".ohlhhhhooooo...",
				"ohlhhHrRhhhhhoo.",
				"ohhhHoohhllhhhho",
				"ohhHoohhllhhhhho",
				"ohhHoohhhhHhhHho",
				"ohhHoHhhhHoHhoHo",
				"oHhHoHhHosoHoso.",
				".oHHoHHosssssso.",
				".oHHoosSsssowso.",
				".ooHoosSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"......oooo......",
				".....ohhlho.....",
				".....oHhhHo.....",
				"....oorRRroo....",
				"..oohohhlhohoo..",
				".ohhhohlhhohhho.",
				".ohhhohhhHohhHo.",
				".oHhhohhhHohhHo.",
				".oHhhohhhHohhHo.",
				".oHHhohhhHohHHo.",
				".ooHHohhHHoHHoo.",
				".osooohhHHoooso.",
				"..oSSoHhHHoSSo..",
				"...oooHHHHooo...",
			],
		],
	}),
	hang: sidesOf({ up: [14, [".....ooHHoo.....", ".......oo......."]] }),
};
