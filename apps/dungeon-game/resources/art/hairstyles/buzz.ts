/**
 * Hair cut to the skin, from every side: the whole head with its face. It fits under the headbands, the crowns and
 * the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { EARED_FACE, SIDE_CHIN } from "./shared";

/** Hair cut to the skin. */
export const BUZZ: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"................",
				"................",
				".....oooooo.....",
				"...ooddddddoo...",
				"..oddddddddddo..",
				".odddddddddddDo.",
				".odddddddddddDo.",
				".oddDssssssDdDo.",
				".oDssoossoossDo.",
				".oDssssssssssDo.",
				...EARED_FACE,
			],
		],
		side: [
			0,
			[
				"................",
				"................",
				".....oooooo.....",
				"...ooddddddoo...",
				"..oddddddddddoo.",
				".oddddddddddddo.",
				".odddddddddDsso.",
				".oddddddddDooso.",
				".oDddddDDssssso.",
				".oDDdDoosssssso.",
				"..oDDosSsssowso.",
				"..ooSosSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"................",
				"................",
				".....oooooo.....",
				"...ooddddddoo...",
				"..oddddddddddo..",
				".odddddddddddDo.",
				".odddddddddddDo.",
				".odddddddddddDo.",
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
