/**
 * Long ringlets, from every side: the whole head with its face, and what hangs over the body. It fits under the
 * headbands, the crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

/** Long ringlets. */
export const RINGLETS: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"...ooo.oooo.....",
				".oohhhohhhhoo...",
				".ohlhhhllhhhhoo.",
				"ohllhhhhhhhHhhho",
				"ohlhhhhlhhhhhhHo",
				"ohhhHhhhhhHhhHho",
				"ohhHohhhHHohhhHo",
				"oHhhosHHosshhHho",
				"ohhHosssssssHhHo",
				"oHhosssssssshHho",
				"ohHswossssowsHho",
				"oHhssessssesshHo",
				"ohhoSssssssSoHho",
				"oHhHoSssssSohhHo",
			],
		],
		side: [
			0,
			[
				"...ooo.oooo.....",
				".oohhhohhhhoo...",
				".ohlhhhllhhhhoo.",
				"ohllhhhhhhhHhhho",
				"ohlhhhhlhhhhhhHo",
				"ohhhHhhhhhHhhHho",
				"ohhHhhhHhhhHhHHo",
				".ohhhhHhhhHHoso.",
				"ohhHhhhHhhHosso.",
				"oHhhhHhhHhHssso.",
				".oHHhhHhhHsowso.",
				"ohhhHhhhHhsesso.",
				"ohhHhhHhhHssSo..",
				".oHhhHhhHhooo...",
			],
		],
		up: [
			0,
			[
				"...ooo.oooo.....",
				".oohhhohhhhoo...",
				".ohlhhhllhhhhoo.",
				"ohllhhhhhhhHhhho",
				"ohlhhhhlhhhhhhHo",
				"ohhhHhhhhhHhhHho",
				".ohhhhHhhhHhhHo.",
				"ohhHhhhhHhhhhhHo",
				"ohhhhHhhhhHhhHho",
				".oHhhhhHhhhhHHo.",
				"ohhhHhhhhHhhhhHo",
				"ohhHhhhHhhhhHhHo",
				".oHhhhHhhhhHhHo.",
				"ohhhHhhhhHhhhhHo",
			],
		],
	}),
	hang: sidesOf({
		down: [14, ["ohhHo......oHhHo", "oHhho......ohhHo", ".oHHo......oHHo.", "..oo........oo.."]],
		side: [14, ["ohhHhhhHhHo.....", "oHhhhHhhHHo.....", ".oHHhooHHo......", "..ooo..oo......."]],
		up: [
			14,
			[
				"ohhHhhhHhhhHhhHo",
				".oHhhHhhhHhhHHo.",
				"..oHHohhHooHHo..",
				"...oo.oHHo.oo...",
				".......oo.......",
			],
		],
	}),
};
