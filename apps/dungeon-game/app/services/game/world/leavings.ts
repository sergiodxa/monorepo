/**
 * What a breath or a slime leaves on the floor of a room for a while: puddles, ice, shadow and sprouts. They hurt
 * nobody by themselves; they change how whoever stands in them walks, rolls and sees, foes and allies included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "../types";

/** What can be left on the floor. */
export type LeavingKind = "puddle" | "frost" | "shade" | "sprouts" | "ink";

/** Something left on the floor. Times are seconds and distances art pixels. */
export interface Leaving extends Vector {
	kind: LeavingKind;
	radius: number;
	time: number;
	lasts: number;
}

/** The part of a room that is read here. */
export type Littered = Pick<Room, "leavings">;

/**
 * What each one changes: how much farther a roll goes over frost, the share of its speed that sprouts and ink leave
 * to whoever they grab, and the share of the light that is left inside a shadow.
 */
export const LEAVINGS = { slide: 1.7, sprouts: 0.55, ink: 0.5, shade: 0.45 } as const;

/** The most a room keeps at once; the oldest ones go first. */
const MOST = 48;

/** Leaves something on the floor of a room. */
export function leave(room: Littered, leaving: Omit<Leaving, "time">): void {
	let known = room.leavings ?? [];
	room.leavings = [...known.slice(-(MOST - 1)), { ...leaving, time: 0 }];
}

/** Whether a point is in something of a kind. */
export function isIn(room: Littered, kind: LeavingKind, { x, y }: Vector): boolean {
	return (room.leavings ?? []).some(
		(one) => one.kind === kind && Math.hypot(one.x - x, one.y - y) <= one.radius,
	);
}

/** Takes away what has been on the floor for as long as it lasts. */
export function stepLeavings(room: Littered, seconds: number): void {
	if (room.leavings === undefined) return;
	for (let one of room.leavings) one.time += seconds;
	let left = room.leavings.filter(({ lasts, time }) => time < lasts);
	if (left.length === 0) delete room.leavings;
	else room.leavings = left;
}
