/**
 * The glass that shows what is under a finger: where it goes on the page, so neither the finger nor the
 * edge of the page hides it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "~/app/services/game/types";

/** The size of the glass in pixels of the page, and how much larger things look in it. */
export const LENS = { width: 144, height: 104, zoom: 2 } as const;

/** Pixels between the finger and the glass, and between the glass and the edge of the page. */
const GAP = 46;
const EDGE = 34;

/** The top left corner of the glass: over the finger, or beside it when there is no room above. */
export function lensAt(finger: Point, width: number): Point {
	let top = finger.y - GAP - LENS.height;
	let left = finger.x - LENS.width / 2;
	if (top < EDGE) {
		top = EDGE;
		let isLeft = finger.x > width / 2;
		left = isLeft ? finger.x - GAP - LENS.width : finger.x + GAP;
	}
	return { x: Math.max(8, Math.min(width - LENS.width - 8, left)), y: top };
}
