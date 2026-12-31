/**
 * Two braids tied at their ends, from every side: the whole head with its face, and what hangs over the body. It
 * fits under the headbands, the crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

/** Two braids tied at their ends. */
export const BRAIDS: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"................",
				"....oooooooo....",
				"..oohhhHHhhhoo..",
				".ohhlhhHHhhhhho.",
				".ohllhHhhHhhhho.",
				".ohlhhHssHhhhHo.",
				".ohhhHssssHhhHo.",
				".ohhHssssssHhHo.",
				".ohHssssssssHHo.",
				".oHossssssssoHo.",
				".oHswossssowsHo.",
				"ohHssessssesshHo",
				"orroSssssssSorro",
				"ohHooSssssSoohHo",
			],
		],
		side: [
			0,
			[
				"................",
				"....oooooooo....",
				"..oohhhhhhhhoo..",
				".ohhlllhhhhhhho.",
				".ohllhhhhhhhhho.",
				".ohhhhhhhhhhhHo.",
				".ohhhhhhhhhHHso.",
				".ohhhhhhhhHssso.",
				".oHhhhhhhHsssso.",
				".oHHhhhhHssssso.",
				"..oHHhhHsssowso.",
				"..oSohhHsssesso.",
				"...oorrrossSSo..",
				"....ohhHooooo...",
			],
		],
		up: [
			0,
			[
				"................",
				"....oooooooo....",
				"..oohhhHHhhhoo..",
				".ohhlhhHHhhhhho.",
				".ohllhhHHhhhhho.",
				".ohlhhhHHhhhhHo.",
				".ohhhhhHHhhhhHo.",
				".ohhhhhHHhhhhHo.",
				".ohhhhhHHhhhhHo.",
				".oHhhhhHHhhhhHo.",
				".oHhhhHHHHhhhHo.",
				"ohHHHHHssHHHHhHo",
				"orroHHssssHHorro",
				"ohHoooooooooohHo",
			],
		],
	}),
	hang: sidesOf({
		down: [
			14,
			[
				"oHho........oHho",
				"ohHo........ohHo",
				"oHho........oHho",
				"orro........orro",
				"oHHo........oHHo",
				".oo..........oo.",
			],
		],
		side: [
			14,
			[
				"....oHhho.......",
				"....ohhHo.......",
				"....oHhho.......",
				"....orrro.......",
				"....oHHHo.......",
				".....ooo........",
			],
		],
		up: [
			14,
			[
				"oHho........oHho",
				"ohHo........ohHo",
				"oHho........oHho",
				"orro........orro",
				"oHHo........oHHo",
				".oo..........oo.",
			],
		],
	}),
};
