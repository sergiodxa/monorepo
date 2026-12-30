/**
 * The other grounds of the Ruins: slabs and zigzag tiles in the first floors, cobbles and a broken street in the Swamp,
 * bricks and tiles laid on a corner in the Temple, scales and brick in that of the Serpents, and flat stones and shells
 * in the Reef.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bricks, diamonds, herringbone, loose, scales, slabs, stones } from "./patterns";

import type { Grounds } from "./index";

/** The grounds of each style of the Ruins. */
export const RUINS = {
	ruins: {
		others: [
			{
				pattern: slabs({ high: 32, wide: 64 }, { gone: 0.12, under: loose(806) }),
				color: "#686a62",
			},
			{ pattern: herringbone(), color: "#5e6660" },
		],
		path: { pattern: loose(822), color: "#767060" },
	},
	swamp: {
		others: [
			{ pattern: stones(24, { joint: 2.4, salt: 8070 }), color: "#5a584a" },
			{
				pattern: slabs({ high: 32, wide: 96 }, { gone: 0.35, under: loose(808) }),
				color: "#5c5c50",
			},
		],
		path: { pattern: loose(823), color: "#6c6248" },
	},
	temple: {
		others: [
			{ pattern: bricks({ high: 12, wide: 24 }), color: "#74583e" },
			{ pattern: diamonds(32), color: "#64584e" },
		],
		path: { pattern: loose(824), color: "#7c6a50" },
	},
	serpents: {
		others: [
			{ pattern: scales(32), color: "#584a54" },
			{ pattern: bricks({ high: 16, wide: 48 }), color: "#5e5250" },
		],
		path: { pattern: loose(825), color: "#6e5e58" },
	},
	reef: {
		others: [
			{ pattern: stones(32, { joint: 1.6, salt: 8090 }), color: "#5c5470" },
			{ pattern: scales(24), color: "#665a6c" },
		],
		path: { pattern: loose(826), color: "#746a74" },
	},
} as const satisfies Record<string, Grounds>;
