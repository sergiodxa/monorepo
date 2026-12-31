/**
 * A tall crest between two shaven sides, from every side: the whole head with its face, and what hangs over the
 * body. It fits under the headbands, the crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { EARED_FACE, SIDE_CHIN } from "./shared";

/** A tall crest between two shaven sides. */
export const MOHAWK: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"......oooo......",
				".....ohlhHo.....",
				".....ohlhHo.....",
				"...ooohlhHooo...",
				"..oddohlhHoddo..",
				".odddohlhHoddDo.",
				".odddohhhHoddDo.",
				".odDsohhHHosDDo.",
				".oDsssoHHosssDo.",
				".oDssssoossssDo.",
				...EARED_FACE,
			],
		],
		side: [
			0,
			[
				"....oo.oo.oo....",
				"..oohhohhohhoo..",
				".ohhlhhlhhlhhho.",
				"ohhlhhlhhlhhhhHo",
				"ohhhhhhhhhhhhHo.",
				"ohhHHHHHHHHHHo..",
				"ohHodddddddDsso.",
				"ohHoddddddDooso.",
				"oHHodddDDssssso.",
				"oHHoDDoosssssso.",
				".oHoDosSsssowso.",
				"..ooSosSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"......oooo......",
				".....ohlhHo.....",
				".....ohlhHo.....",
				"...ooohlhHooo...",
				"..oddohlhHoddo..",
				".odddohlhHoddDo.",
				".odddohhhHoddDo.",
				".odddohhhHoddDo.",
				".odddohhhHoddDo.",
				".oDddohhhHodDDo.",
				"oSoDdohhHHodDoSo",
				".ooDDohhHHoDDoo.",
				"..oSSoHHHHoSSo..",
				"...oooHHHHooo...",
			],
		],
	}),
	hang: sidesOf({ up: [14, ["......oooo......"]] }),
};
