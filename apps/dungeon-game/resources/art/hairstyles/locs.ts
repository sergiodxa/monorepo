/**
 * Locs to the shoulders, from every side: the whole head with its face, and what hangs over the body. It fits under
 * the headbands, the crowns and the features of a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Style } from "./style";

/** Locs to the shoulders. */
export const LOCS: Style = {
	head: sidesOf({
		down: [
			0,
			[
				"....oooooooo....",
				"..oohhHhhHhhoo..",
				".ohlhHhllhHhlho.",
				".olhHhlhhlhHhlo.",
				"ohhHhhHhhHhhHhho",
				"ohhHhHhhhhHhHhho",
				"ohHhhHHssHHhhHho",
				"ohHhHossssoHhHho",
				"ohHhHssssssHhHho",
				"oHhoossssssoohHo",
				"ohHswossssowsHho",
				"ohHssessssessHho",
				"ohHooSssssSooHho",
				"oHhooSssssSoohHo",
			],
		],
		side: [
			0,
			[
				"....oooooooo....",
				"..oohhHhhHhhoo..",
				".ohlhHhllhHhhho.",
				".olhHhlhhHhhHhho",
				"ohhHhhHhhHhHhhHo",
				"ohhHhHhhHhhHhHHo",
				"ohHhhHhhHhHhHHo.",
				"ohHhHhhHhhHhoso.",
				"ohHhHhHhhHhssso.",
				"oHhohHhohHhssso.",
				"ohHohHhohHsowso.",
				"ohHohhHohhsesso.",
				"oHhohHhohHhsSo..",
				"ohHohHhohHhoo...",
			],
		],
		up: [
			0,
			[
				"....oooooooo....",
				"..oohhHhhHhhoo..",
				".ohlhHhllhHhhho.",
				".olhHhlhhHhhHhho",
				"ohhHhhHhhHhhHhho",
				"ohhHhhHhhHhhHhHo",
				"ohHhhHhhHhhHhhHo",
				"ohHhhHhhHhhHhhHo",
				"ohHohhHohHhohhHo",
				"oHhohHhohhHohHho",
				"ohHohhHohhHohhHo",
				"ohHohhHohHhohhHo",
				"oHhohHhohhHohHho",
				"ohHohhHohhHohhHo",
			],
		],
	}),
	hang: sidesOf({
		down: [14, ["ohHo........oHho", "ohHo........oHho", "oHho........ohHo", ".oo..........oo."]],
		side: [
			14,
			[
				"ohHohHhohHho....",
				"oHhohhHohHho....",
				"ohHohHhooHo.....",
				".oo.ohHo.o......",
				".....oo.........",
			],
		],
		up: [
			14,
			[
				"ohHohhHohHhohhHo",
				"oHhohHhohhHohHho",
				"ohHohhHohHhohhHo",
				".oo.oHhohhHo.oo.",
				".....oo.oHo.....",
				".........o......",
			],
		],
	}),
};
