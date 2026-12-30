/**
 * The other grounds of the Frozen: brick and broken slabs in the first floors, large slabs and wood in the Castle, dark tiles in the Crypt, planks and
 * gravel in the Mountain, and cracked rock and gravel in the Lair.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { boards, bricks, checks, diamonds, herringbone, loose, slabs, stones } from "./patterns";

import type { Grounds } from "./index";

/** The grounds of each style of the Frozen. */
export const FROZEN = {
	frozen: {
		others: [
			{ pattern: bricks({ high: 24, wide: 48 }), color: "#36588e", light: 0.97 },
			{
				pattern: slabs({ high: 32, wide: 96 }, { gone: 0.2, under: loose(813) }),
				color: "#4a5a76",
				light: 0.94,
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
			{ pattern: checks(32), color: "#4c4a5e" },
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
