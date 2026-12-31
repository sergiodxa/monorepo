/**
 * Hair combed over shaven sides, from every side: the whole head with its face. It fits under the headbands, the
 * crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { SIDE_CHIN } from "./shared";

/** Hair combed over shaven sides. */
export const UNDERCUT: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"....oooooooo....",
				"..oohhllhhhhoo..",
				".ohhllhhhhhhhho.",
				".ohllhhhhhhhhhHo",
				".ohlhhhhhhhhhhHo",
				".oHhhhhhhhhhhhHo",
				".odHHHhhhhhhhhHo",
				".oddssHHhhhhhHHo",
				".odssssssHhhhhHo",
				".oDsssssssHhhHo.",
				"oSsswosssssHhHo.",
				".osssesssssHHo..",
				"..oSsssssssoo...",
				"...ooSssssSoo...",
			],
		],
		side: [
			0,
			[
				".....ooooooo....",
				"...oohhhhhhhoo..",
				"..ohllhhhhhhhho.",
				".ohllhhhhhhhhhho",
				".ohhhhhhhhhhhhho",
				".oHHhhhhhhhhhhHo",
				".oddHHHhhhhhhhHo",
				".odddddHHhhhhHo.",
				".oDddddDsHhhHso.",
				".oDDdDoossHHsso.",
				"..oDDosSsssowso.",
				"..ooSosSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"....oooooooo....",
				"..oohhllhhhhoo..",
				".ohhllhhhhhhhho.",
				".ohllhhhhhhhhhHo",
				".ohhhhhhhhhhhhHo",
				".oHhhHhhhHhhhHHo",
				".oHHHhHHHhHHHHo.",
				".oddHHddHHdddDo.",
				".odddddddddddDo.",
				".oDdddddddddDDo.",
				"oSoDdddddddDDoSo",
				".ooDDDDDDDDDDoo.",
				"..oSSssssssSSo..",
				"...oooooooooo...",
			],
		],
	}),
};
