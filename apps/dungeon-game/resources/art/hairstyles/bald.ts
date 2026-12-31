/**
 * A bare scalp, with a shine, from every side: the whole head with its face. It fits under the headbands, the crowns
 * and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { EARED_FACE, SIDE_CHIN } from "./shared";

/** A bare scalp, with a shine. */
export const BALD: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"................",
				"................",
				".....oooooo.....",
				"...oossssssoo...",
				"..osccssssssso..",
				".osccssssssssSo.",
				".osssssssssssSo.",
				".osssssssssssSo.",
				".osssoossoossSo.",
				".osssssssssssSo.",
				...EARED_FACE,
			],
		],
		side: [
			0,
			[
				"................",
				"................",
				".....oooooo.....",
				"...oossssssoo...",
				"..osccsssssssso.",
				".osccssssssssso.",
				".osssssssssssso.",
				".oSssssssssooso.",
				".oSssssssssssso.",
				".oSSssoosssssso.",
				"..oSSosSsssowso.",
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
				"...oossssssoo...",
				"..osccssssssso..",
				".osccssssssssSo.",
				".osssssssssssSo.",
				".osssssssssssSo.",
				".osssssssssssSo.",
				".oSssssssssssSo.",
				"oSoSssssssssSoSo",
				".ooSSssssssSSoo.",
				"..oSSSSSSSSSSo..",
				"...oooooooooo...",
			],
		],
	}),
};
