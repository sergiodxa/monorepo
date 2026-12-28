/**
 * The line a wall stands on: which side of it a point is on, how far along and how far from it. The spell that
 * raises the wall and the fight around it ask the same questions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "../../../types";
import type { SpellZone } from "../../field";

/** A wall as far as its line goes. */
export type Line = Pick<SpellZone, "half" | "x" | "y">;

/** Where a point is from a wall: the pixels along it from its middle, and across it, with a sign for each side. */
export function placeBy({ half, x, y }: Line, point: Vector): { along: number; across: number } {
	let long = Math.hypot(half.x, half.y);
	let [dx, dy] = [point.x - x, point.y - y];
	return {
		along: (dx * half.x + dy * half.y) / long,
		across: (dx * half.y - dy * half.x) / long,
	};
}

/** How far a point is from the nearest shield of a wall. */
export function gapTo(line: Line, point: Vector): number {
	let { across, along } = placeBy(line, point);
	let past = Math.max(0, Math.abs(along) - Math.hypot(line.half.x, line.half.y));
	return Math.hypot(across, past);
}

/** Whether going straight from one point to another meets a wall. */
export function isCrossed(line: Line, from: Vector, to: Vector): boolean {
	let [one, other] = [placeBy(line, from), placeBy(line, to)];
	if (one.across * other.across > 0 || one.across === other.across) return false;
	let share = one.across / (one.across - other.across);
	let along = one.along + (other.along - one.along) * share;
	return Math.abs(along) <= Math.hypot(line.half.x, line.half.y);
}
