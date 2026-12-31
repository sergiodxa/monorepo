/**
 * What a bitmap is made of once its pixels are ready, so a transformation or a file becomes a
 * bitmap in one step. It stays inside the package: whoever hands parts over promises that they fit
 * each other and that nobody else writes on the pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Look } from "./palette.js";
import type { Point } from "./stored.js";

/** Finished parts, which the constructor takes as they are. */
export class BitmapParts {
	/** Hands over pixels nobody else writes on. */
	constructor(
		readonly width: number,
		readonly height: number,
		readonly anchor: Point,
		readonly look: Look,
		readonly pixels: Uint16Array,
	) {}
}
