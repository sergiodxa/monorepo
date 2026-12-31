/**
 * An afro, from every side: the whole head with its face. It fits under the headbands, the crowns and the features
 * of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { SIDE_CHIN } from "./shared";

/** An afro. */
export const AFRO: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"....oooooooo....",
				"..oohhlhhhhhoo..",
				".ohlhhhlhhHhhho.",
				"ohhhlhhhhhhhHhho",
				"ohlhhhlhhHhhhhHo",
				"ohhhlhhhhhhHhhHo",
				"ohhhhhHHHHhhhHho",
				"ohhHHssssssHHhHo",
				"ohHhssssssssHhHo",
				"oHhHssssssssHHHo",
				"oHHswossssowsHHo",
				".oHssessssessHo.",
				"..oSssssssssSo..",
				"...ooSssssSoo...",
			],
		],
		side: [
			0,
			[
				"....oooooooo....",
				"..oohhlhhhhhoo..",
				".ohlhhhlhhHhhho.",
				"ohhhlhhhhhhhHhho",
				"ohlhhhlhhHhhhhHo",
				"ohhhlhhhhhhHhhHo",
				"ohhhhhhHhhhhhHHo",
				"ohhHhhhhhhHHssHo",
				"ohhhhhHhhHsssso.",
				"oHhhHhhhHssssso.",
				"oHhhhHoSsssowso.",
				".oHHHosSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"....oooooooo....",
				"..oohhlhhhhhoo..",
				".ohlhhhlhhHhhho.",
				"ohhhlhhhhhhhHhho",
				"ohlhhhlhhHhhhhHo",
				"ohhhlhhhhhhHhhHo",
				"ohhhhhHhhhhhhHho",
				"ohhHhhhhhHhhhhHo",
				"ohhhhhHhhhhHhhHo",
				"oHhhHhhhhHhhhHHo",
				"oHHhhhHhhhhHhHHo",
				".oHHhHhhHhhHHHo.",
				"..oHHHHHHHHHHo..",
				"...oooooooooo...",
			],
		],
	}),
};
