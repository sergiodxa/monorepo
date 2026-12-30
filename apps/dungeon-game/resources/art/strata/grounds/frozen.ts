/**
 * The other grounds of the frozen floors: brick and flat stones in the first ones, large slabs and wood in the Castle,
 * brick and tiles laid on a corner in the Crypt, planks and gravel in the Mountain, and cracked rock and gravel in the Lair.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { boards, bricks, diamonds, herringbone, loose, slabs, stones } from "./patterns";

import type { Grounds } from "./index";

/** The grounds of each style of the Frozen. */
export const FROZEN = {
	frozen: {
		others: [
			{ pattern: bricks({ high: 24, wide: 48 }), color: "#36588e", light: 0.97, below: 1.02 },
			{
				pattern: stones(32, { joint: 1.8, salt: 8130 }),
				color: "#4a5a76",
				light: 0.94,
				below: 1.02,
			},
		],
		path: { pattern: loose(833), color: "#4a5c80", light: 1.06 },
	},
	castle: {
		others: [
			{ pattern: slabs({ high: 48, wide: 96 }), color: "#605c6c" },
			{ pattern: herringbone(), color: "#664e44" },
		],
		path: { pattern: loose(834), color: "#706670" },
	},
	crypt: {
		others: [
			{ pattern: bricks({ high: 16, wide: 32 }), color: "#4c4a5e" },
			{ pattern: diamonds(48), color: "#504e60" },
		],
		path: { pattern: loose(835), color: "#605c68" },
	},
	mountain: {
		others: [
			{ pattern: boards(16), color: "#5c4c3e" },
			{ pattern: stones(16, { joint: 2, salt: 8140 }), color: "#525c58" },
		],
		path: { pattern: loose(836), color: "#686654" },
	},
	lair: {
		others: [
			{ pattern: stones(48, { joint: 1.4, salt: 8150 }), color: "#56504e" },
			{
				pattern: slabs({ high: 24, wide: 48 }, { gone: 0.45, under: loose(816) }),
				color: "#5a5450",
			},
		],
		path: { pattern: loose(837), color: "#6a5e52" },
	},
} as const satisfies Record<string, Grounds>;
