/**
 * The other grounds of the Caves: round stones and broken slabs in their first floors, straw and flat stones in the
 * Burrow, bricks and cobbles in the Catacombs, cobbles and planks in the Mine, and laid brick and long slabs in the
 * Labyrinth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { boards, bricks, herringbone, loose, slabs, stones, weave } from "./patterns";

import type { Grounds } from "./index";

/** The grounds of each style of the Caves. */
export const CAVES = {
	caves: {
		others: [
			{ pattern: stones(24, { joint: 2.4 }), color: "#6a6470" },
			{
				pattern: slabs({ high: 48, wide: 96 }, { gone: 0.14, under: loose(752) }),
				color: "#5e5c6c",
			},
		],
		path: { pattern: loose(753), color: "#6e6258" },
	},
	burrow: {
		others: [
			{ pattern: weave(24), color: "#7c6844" },
			{ pattern: stones(32, { joint: 1.4 }), color: "#6a5448" },
		],
		path: { pattern: loose(754), color: "#7a604a" },
	},
	catacombs: {
		others: [
			{ pattern: bricks({ high: 16, wide: 32 }), color: "#6c685c", light: 0.92, below: 1 },
			{ pattern: stones(24, { joint: 2.8, salt: 7590 }), color: "#746a50", light: 0.93, below: 1 },
		],
		path: { pattern: loose(755), color: "#7a7462" },
	},
	mine: {
		others: [
			{ pattern: stones(24, { joint: 2.2, salt: 7560 }), color: "#57505a", light: 0.95 },
			{ pattern: boards(), color: "#644a3a" },
		],
		path: { pattern: loose(757), color: "#6e5a48" },
	},
	labyrinth: {
		others: [
			{ pattern: herringbone(), color: "#6e5a54", light: 0.95, below: 1 },
			{ pattern: slabs({ high: 48, wide: 192 }), color: "#626470" },
		],
		path: { pattern: loose(758), color: "#706a66" },
	},
} as const satisfies Record<string, Grounds>;
