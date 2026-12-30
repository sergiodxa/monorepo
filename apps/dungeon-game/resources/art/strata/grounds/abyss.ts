/**
 * The other grounds of the only style the Abyss has for itself: flat stones and old slabs in the lair of the dragons.
 * Its other floors wear the styles of the strata, with their grounds under its violet dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { loose, slabs, stones } from "./patterns";

import type { Grounds } from "./index";

/** The grounds of the lair of the dragons. */
export const ABYSS = {
	dragons: {
		others: [
			{ pattern: stones(48, { joint: 1.6, salt: 8110 }), color: "#5a463e" },
			{
				pattern: slabs({ high: 48, wide: 96 }, { gone: 0.12, under: loose(812) }),
				color: "#54484a",
			},
		],
		path: { pattern: loose(832), color: "#6c5646" },
	},
} as const satisfies Record<string, Grounds>;
