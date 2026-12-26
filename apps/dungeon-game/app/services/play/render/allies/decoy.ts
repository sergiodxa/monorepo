/**
 * How a room draws the decoy: the character in rose light that lets the floor through, and flickers before it
 * is gone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyDrawing } from "./drawing";

import { asTwin } from "./twin";

/** The seconds before its end in which it flickers. */
const FLICKERS = 1.6;

/** How a room draws the decoy. */
export const DECOY_DRAWING: AllyDrawing = asTwin(({ left }, time) => {
	let isOut = left < FLICKERS && Math.floor(time * 12) % 2 === 0;
	let sway = 0.05 * Math.sin(time * 5);
	return { edge: "#ff8cc8", wash: "#ff78bc", strength: 0.38, opacity: isOut ? 0.3 : 0.75 + sway };
});
