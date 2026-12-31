/**
 * Rows of braids close to the scalp, from every side: the whole head with its face, and what hangs over the body. It
 * fits under the headbands, the crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

import { EARED_FACE } from "./shared";

/** Rows of braids close to the scalp. */
export const CORNROWS: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"................",
				"................",
				".....oooooo.....",
				"...oohShhShoo...",
				"..oShlShlShhSo..",
				".ohShlShlShhSHo.",
				".ohShhShhShhSHo.",
				".oHShHShHShHSHo.",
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
				"...oohhhhhhoo...",
				"..ohSSSSSSSSho..",
				".ohShhllhhhhSso.",
				".oShhSSSSSSSsso.",
				".ohhShhhhhhsooso",
				"ohHSSSSSSSsssso.",
				"oHhohhHoossssso.",
				"ohHooHosSssowso.",
				"oHho.osSsssesso.",
				"ohHooooSssssSo..",
				"oHho.ooSsssoo...",
			],
		],
		up: [
			0,
			[
				"................",
				"................",
				".....oooooo.....",
				"...oohShhShoo...",
				"..oShlShlShhSo..",
				".ohShlShlShhSHo.",
				".ohShhShhShhSHo.",
				".ohShhShhShhSHo.",
				".ohShhShhShhSHo.",
				".oHShhShhShhSHo.",
				".oHShHShHShHSHo.",
				".ohohHohHohHoho.",
				".oHoHhoHhoHhoHo.",
				".ohohHohHohHoho.",
			],
		],
	}),
	hang: sidesOf({
		side: [14, ["ohHo............", ".oo............."]],
		up: [14, [".oHoHhoHhoHhoHo.", "..oohHohHohHoo..", "....oo.oo.oo...."]],
	}),
};
