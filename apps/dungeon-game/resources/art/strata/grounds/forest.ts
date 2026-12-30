/**
 * The other grounds of the Forest: planks and stepping stones under the trees, slabs and furrows in the Garden, cobbles
 * and broken slabs in the Marsh, feathers and planks in the Nest, and slate and cloth in the Loom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { boards, checks, furrows, loose, scales, slabs, stones, weave } from "./patterns";

import type { Grounds } from "./index";

/** The grounds of each style of the Forest. */
export const FOREST = {
	forest: {
		others: [
			{ pattern: boards(16), color: "#5e5a42" },
			{ pattern: stones(32, { joint: 3.2, salt: 8020 }), color: "#585a48" },
		],
		path: { pattern: loose(817), color: "#6e5e46" },
	},
	garden: {
		others: [
			{
				pattern: slabs({ high: 32, wide: 64 }, { gone: 0.25, under: loose(803) }),
				color: "#66705c",
			},
			{ pattern: furrows(), color: "#5c4a34", light: 1.05 },
		],
		path: { pattern: loose(818), color: "#74664a" },
	},
	marsh: {
		others: [
			{ pattern: stones(16, { joint: 2, salt: 8040 }), color: "#5c4e60" },
			{
				pattern: slabs({ high: 24, wide: 64 }, { gone: 0.4, under: loose(805) }),
				color: "#5a5056",
			},
		],
		path: { pattern: loose(819), color: "#6e5c5a" },
	},
	aerie: {
		others: [
			{ pattern: scales(32), color: "#7a683e" },
			{ pattern: boards(16), color: "#6c5238" },
		],
		path: { pattern: loose(820), color: "#80704c" },
	},
	loom: {
		others: [
			{ pattern: checks(48), color: "#4e5468" },
			{ pattern: weave(24), color: "#565468" },
		],
		path: { pattern: loose(821), color: "#646270" },
	},
} as const satisfies Record<string, Grounds>;
