/**
 * The strokes of each sign, in a square of two units around its middle. Shared by the animations of the magic
 * of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

/** The strokes of each sign, in a square of two units around its middle. */
export const GLYPHS = {
	/** The thorn, which strikes. */
	thorn: [
		[
			[-0.45, -1],
			[-0.45, 1],
		],
		[
			[-0.45, -0.5],
			[0.5, 0],
			[-0.45, 0.5],
		],
	],
	/** The need, which holds. */
	need: [
		[
			[0, -1],
			[0, 1],
		],
		[
			[-0.55, -0.35],
			[0.55, 0.35],
		],
	],
	/** The elk, which guards. */
	elk: [
		[
			[0, -1],
			[0, 1],
		],
		[
			[-0.65, -0.95],
			[0, -0.1],
			[0.65, -0.95],
		],
	],
	/** The torch, which a roll leaves. */
	torch: [
		[
			[0.4, -0.8],
			[-0.4, 0],
			[0.4, 0.8],
		],
	],
} as const satisfies Readonly<Record<string, ReadonlyArray<ReadonlyArray<Point>>>>;
