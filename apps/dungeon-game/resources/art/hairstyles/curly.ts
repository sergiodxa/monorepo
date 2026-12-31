/**
 * Curls, from every side: the whole head with its face. It fits under the headbands, the crowns and the features of
 * a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { BACK_NAPE, FRONT_FACE, SIDE_CHIN } from "./shared";

/** Curls. */
export const CURLY: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"....ooo.ooo.....",
				"..oohhhohhhoo...",
				".ohllhhhllhhho..",
				".ohllhhhhhhhhho.",
				"ohhhhhllhhhhhhHo",
				"ohllhhhhhhHhhhho",
				"ohhhhhhHhhhhhHho",
				"oHhHoHhHohHohhHo",
				"ohhosoHosoosohho",
				"oHHossssssssoHHo",
				...FRONT_FACE,
			],
		],
		side: [
			0,
			[
				"....ooo.ooo.....",
				"..oohhhohhhoo...",
				".ohllhhhllhhho..",
				".ohllhhhhhhhhho.",
				"ohhhhhllhhhhhhHo",
				"ohllhhhhhhHhhhho",
				"ohhhhhhHhhhhHhho",
				"oHhhhHhhhHohHoo.",
				"oHhhHhhhHososso.",
				"ohhHhhHHossssso.",
				"oHhhHosSsssowso.",
				".oHHoosSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"....ooo.ooo.....",
				"..oohhhohhhoo...",
				".ohllhhhllhhho..",
				".ohllhhhhhhhhho.",
				"ohhhhhllhhhhhhHo",
				"ohllhhhhhhHhhhho",
				"ohhhhhhhhhhhhHho",
				"ohhHhhhhHhhhhhHo",
				"oHhhhhHhhhhHhhHo",
				"oHHhhhhhhHhhhHHo",
				".oHhHhhHhhhHhHo.",
				".osoHHhHHhHHoso.",
				...BACK_NAPE,
			],
		],
	}),
};
