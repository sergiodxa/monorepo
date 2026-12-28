/**
 * Where the window looks in a place larger than itself: it follows the character, stops at the edges
 * of the map, and looks further south near the bottom, so the whole gate of the town fits. In the church it
 * looks up instead, at the statue over the altar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { snap } from "~/resources/art/sprite";

/** How far from the bottom of the map the view starts to go down, and where it is all the way down. */
const SOUTH = { from: 176, to: 104 } as const;

/** How far below the character's feet the middle of the view is, over the map and at its bottom. */
const MIDDLE = { usual: -12, south: 12 } as const;

/** How far over the character the middle of the view is in the church, so the head of the statue is in it. */
const CHURCH_ABOVE = 52;

/** Where the view starts along one way so it follows a place and stays inside of what there is. */
export function follow(at: number, view: number, whole: number): number {
	if (view >= whole) return Math.round((view - whole) / 2);
	return -snap(Math.min(whole - view, Math.max(0, snap(at) - Math.floor(view / 2))));
}

/** The height the middle of the view goes to in the church, for a character whose feet are at `y`. */
export function churchMiddleOf(y: number): number {
	return y - CHURCH_ABOVE;
}

/** The height the middle of the view goes to, for a character whose feet are at `y`; a low view goes further south. */
export function middleOf(y: number, whole: number, view: number): number {
	let share = (y - (whole - SOUTH.from)) / (SOUTH.from - SOUTH.to);
	let south = Math.max(MIDDLE.south, SOUTH.to - view / 2);
	return y + MIDDLE.usual + (south - MIDDLE.usual) * Math.min(1, Math.max(0, share));
}
