/**
 * How a room draws the double: the character in their own colors, as solid as they are, with a line of rose
 * light around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyDrawing } from "./drawing";

import { asTwin, TWIN_SHOT } from "./twin";

/** How a room draws the double. */
export const DOUBLE_DRAWING: AllyDrawing = {
	...asTwin(() => ({
		edge: "#ff5cac",
		wash: "#ff70b8",
		strength: 0.16,
		opacity: 1,
	})),
	shot: TWIN_SHOT,
};
