/**
 * A bob to the chin, from every side: the whole head with its face, and what hangs over the body. It fits under the
 * headbands, the crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

/** A bob to the chin. */
export const BOB: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"....oooooooo....",
				"..oohhhhhhhhoo..",
				".ohhlllhhhhhhho.",
				".ohllhhhhhhhhho.",
				"ohhlhhhhhhhhhhHo",
				"ohhhhhhhhhhhhhHo",
				"ohhhhhHhhhHhhhHo",
				"ohhhHhHhhHHhhhHo",
				"ohHHHHHHHHHHHhHo",
				"ohHossssssssoHHo",
				"ohHswossssowsHHo",
				"ohHssessssessHHo",
				"ohHoSssssssSoHHo",
				"oHHHoSssssSoHHHo",
			],
		],
		side: [
			0,
			[
				"....oooooooo....",
				"..oohhhhhhhhoo..",
				".ohhlllhhhhhhho.",
				".ohllhhhhhhhhhHo",
				"ohhlhhhhhhhhhhHo",
				"ohhhhhhhhhhhhhHo",
				"ohhhhhhhhhhhhhHo",
				"ohhhhhhhhhHhhHHo",
				"ohhhhhhhHHHHHHo.",
				"ohhhhhhHHosssso.",
				"ohhhhhhHossowso.",
				"ohhhhhhHossesso.",
				"oHhhhhhHosssSo..",
				"oHHHHHHHooooo...",
			],
		],
		up: [
			0,
			[
				"....oooooooo....",
				"..oohhhhhhhhoo..",
				".ohhlllhhhhhhho.",
				".ohllhhhhhhhhho.",
				"ohhlhhhhhhhhhhHo",
				"ohhhhhhhhhhhhhHo",
				"ohhhhhhhhhhhhhHo",
				"ohhhhhhhhhhhhhHo",
				"ohhhhhhhhhhhhhHo",
				"ohhhHhhhhhhHhhHo",
				"ohhhHhhhhhhHhhHo",
				"ohhhHhhHhhhHhhHo",
				"oHhhHhhHhhhHhHHo",
				"oHHHHHHHHHHHHHHo",
			],
		],
	}),
	hang: sidesOf({
		down: [14, [".ooo........ooo."]],
		side: [14, [".ooooooo........"]],
		up: [14, [".oooooooooooooo."]],
	}),
};
