/**
 * What the marks of every state share: the shape they are handed over in, and the size of the picture that goes
 * around a figure of a width.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

/** A mark on a figure. The anchor of one that goes `over` is the top of the head, and the feet for the rest. */
export interface MarkAnimation extends Animation {
	over: boolean;
}

/** The size of a mark that covers a figure of a width, by its feet. */
export function aroundFeet(width: number) {
	return {
		width: width + 16,
		height: width + 16,
		anchor: [width / 2 + 8, width + 10] as const,
		loops: true,
	};
}

/** How many pieces a mark has for a figure of a width. */
export function countFor(width: number): number {
	return Math.round(width / 5);
}
