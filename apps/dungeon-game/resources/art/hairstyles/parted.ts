/**
 * Hair with a parting, from every side: the whole head with its face. It fits under the headbands, the crowns and
 * the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { FRONT_FACE, SIDE_CHIN } from "./shared";

/** Hair with a parting. */
export const PARTED: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"................",
				".....oooooo.....",
				"...oohhhhhhoo...",
				"..ohhhHhlllhho..",
				".ohhhHhllhhhhho.",
				".ohhHhlhhhhhhho.",
				".ohhHshhhhhhhHo.",
				".ohHsssHhhhhhHo.",
				".oHHsssssHHhhHo.",
				".oHossssssssHHo.",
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
				".ohhhhhhhhhhhhHo",
				".ohhhhhhhhhhhhHo",
				".ohhhhhhhhHHHHo.",
				".oHhhhhhHHsssso.",
				".oHHhhHosssssso.",
				".ooHHosSsssowso.",
				"..ooSosSsssesso.",
				...SIDE_CHIN,
			],
		],
		up: [
			0,
			[
				"................",
				".....oooooo.....",
				"...oohhhhhhoo...",
				"..ohhlllhHhhho..",
				".ohhllhhhhHhhho.",
				".ohhlhhhhhHhhho.",
				".ohhhhhhhhhhhHo.",
				".ohhhhhhhhhhhHo.",
				".oHhhhhhhhhhhHo.",
				".oHhhhhhhhhhHHo.",
				".oHHhhhhhhhHHHo.",
				".osoHHHHHHHHoso.",
				"..oSSssssssSSo..",
				"...oooooooooo...",
			],
		],
	}),
};
