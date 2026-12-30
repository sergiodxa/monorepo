/**
 * The other grounds of the Forge: brick and iron in diamonds in the first floors, cobbles and logs in the Fortress,
 * brick and six-sided basalt by the Rivers, brick and tiles laid on a corner at the Gate, and zigzag and brick among the
 * bronze.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { boards, bricks, diamonds, herringbone, hexagons, loose, stones } from "./patterns";

import type { Grounds } from "./index";

/** The grounds of each style of the Forge. */
export const FORGE = {
	forge: {
		others: [
			{ pattern: bricks({ high: 16, wide: 32 }), color: "#54505a", light: 0.96, below: 0.93 },
			{ pattern: diamonds(24), color: "#4c525c" },
		],
		path: { pattern: loose(827), color: "#625c5a" },
	},
	fortress: {
		others: [
			{ pattern: stones(24, { joint: 2.2, salt: 8100 }), color: "#625848" },
			{ pattern: boards(16), color: "#5e462c" },
		],
		path: { pattern: loose(828), color: "#70603e" },
	},
	rivers: {
		others: [
			{ pattern: bricks({ high: 24, wide: 48 }), color: "#46424c" },
			{ pattern: hexagons(32), color: "#3a3060", light: 0.95 },
		],
		path: { pattern: loose(829), color: "#545058" },
	},
	gate: {
		others: [
			{ pattern: bricks({ high: 16, wide: 48 }), color: "#5c4c52", light: 0.95 },
			{ pattern: diamonds(48), color: "#584a50", light: 0.92 },
		],
		path: { pattern: loose(830), color: "#6c5c5c" },
	},
	bronze: {
		others: [
			{ pattern: herringbone(), color: "#5c5a42" },
			{ pattern: bricks({ high: 16, wide: 32 }), color: "#4e5250", light: 1.04 },
		],
		path: { pattern: loose(831), color: "#66644e" },
	},
} as const satisfies Record<string, Grounds>;
