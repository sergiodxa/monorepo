/**
 * Hair swept to one side and long behind, from every side: the whole head with its face, and what hangs over the
 * body. It fits under the headbands, the crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

/** Hair swept to one side and long behind. */
export const SWEPT: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"....oooooooo....",
				"..oohhlhhlhhoo..",
				".ohhlhhlhhlhhho.",
				".ohlhHhlhHhhhHo.",
				"ohhlhHhhhHhhhhHo",
				"ohhHhHHhhHHhHhHo",
				"ohHHssHHHHssHHHo",
				"ohHssssssssssHHo",
				"oHHsoossssoosHHo",
				"oHossssssssssoHo",
				"oHoswossssowsoHo",
				"oHossessssessoHo",
				"oHooSssssssSooHo",
				".oHooSssssSooHo.",
			],
		],
		side: [
			0,
			[
				".......oooooo...",
				"....ooohhhhhho..",
				"..oohhhhllhhhho.",
				".ohhhhllhhhhhhHo",
				"ohhhllhhhhHHHHo.",
				"ohhhhhhHHHhhHso.",
				"ohhHHHhhhhHHsso.",
				"ohhhhhhHHHsooso.",
				"oHhhHHHhhHsssso.",
				"oHHhhhHosssssso.",
				"ohHhhosSsssowso.",
				"ohHHhosSsssesso.",
				"oHhHhooSssssSo..",
				".oHHHHooSssoo...",
			],
		],
		up: [
			0,
			[
				"....oooooooo....",
				"..oohhlhhlhhoo..",
				".ohhlhhlhhlhhho.",
				".ohlhhhlhhhlhHo.",
				"ohhlhHhhhHhhhhHo",
				"ohhhhHhhhHhhHhHo",
				"ohhhHhhhHhhhHhHo",
				"ohHhHhhhHhhHhhHo",
				"oHHhhHhhHhhHhHHo",
				"oHhHhHhhhHhHhHHo",
				".oHHhhHhhHhhHHo.",
				".oHHhHhhhHhHHHo.",
				".ooHHhHhhHhHHoo.",
				"..oHHhHhhHhHHo..",
			],
		],
	}),
	hang: sidesOf({
		side: [14, [".ooHHo.........."]],
		up: [14, ["...oHHhHHhHHo...", "....ooHooHoo...."]],
	}),
};
