/**
 * Cropped hair, from every side: the whole head with its face. It fits under the headbands, the crowns and the
 * features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { FRONT_FACE, SIDE_CHIN } from "./shared";

/** Cropped hair. */
export const CROPPED: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"................",
				".....oooooo.....",
				"...oohhhhhhoo...",
				"..ohhlllhhhhho..",
				".ohhllhhhhhhhho.",
				".ohhlhhhhhhhhHo.",
				".ohHssssssssHHo.",
				".oHssssssssssHo.",
				".oHssoossoossHo.",
				".oossssssssssoo.",
				...FRONT_FACE,
			],
		],
		side: [
			0,
			[
				"................",
				".....oooooo.....",
				"...oohhhhhhoo...",
				"..ohhlllhhhhho..",
				".ohhllhhhhhhhho.",
				".ohhlhhhhhhhhHo.",
				".ohhhhhhhHsssso.",
				".oHhhhhHsssooso.",
				".oHHhhHssssssso.",
				".ooHHHossssssso.",
				".oossosSsssowso.",
				"..oosSSSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"................",
				".....oooooo.....",
				"...oohhhhhhoo...",
				"..ohhlllhhhhho..",
				".ohhllhhhhhhhho.",
				".ohhlhhhhhhhhHo.",
				".ohhhhhhhhhhhHo.",
				".oHhhhhhhhhhhHo.",
				".oHhhhhhhhhhhHo.",
				".oHHhhhhhhhhHHo.",
				".osHHHHHHHHHHso.",
				".ososHHHHHHsoso.",
				"..oSSssssssSSo..",
				"...oooooooooo...",
			],
		],
	}),
};
