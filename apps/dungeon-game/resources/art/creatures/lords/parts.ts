/**
 * What the lords of the elements share in their drawings: shapes that taper along a line, points that stand out all
 * around a place, and the swirl of a body that never touches the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { choose, curve, flat, limb, reach } from "../figure";

/** A lock, a flame or a ribbon: a soft line that ends in a point. */
export function lock(places: ReadonlyArray<Point>, wide: number, tones: string): Shape {
	return limb(curve(places), wide, 0.5, tones);
}

/** Points all around a place, long and short in turn, as a star or a blaze has. */
export function burst(
	at: Point,
	{
		count,
		inner,
		outer,
		turn = 0,
	}: { count: number; inner: number; outer: ReadonlyArray<number>; turn?: number },
	key: string,
): Shape {
	let corners = Array.from({ length: count * 2 }, (_, index): Point => {
		let far = index % 2 === 0 ? outer[(index / 2) % outer.length]! : inner;
		return reach(at, turn + (index * 180) / count, far);
	});
	return flat(corners, key);
}

/** A line that turns back on itself as a bolt does, thick in the middle and sharp at both ends. */
export function bolt([x, y]: Point, [toX, toY]: Point, wide: number, key: string): Shape {
	let [dx, dy] = [toX - x, toY - y];
	let long = Math.hypot(dx, dy) || 1;
	let on = (along: number, out: number): Point => [
		x + dx * along - (dy / long) * out,
		y + dy * along + (dx / long) * out,
	];
	return flat(
		[
			on(0, -wide * 0.4),
			on(0.42, wide * 0.7),
			on(0.4, wide * 0.1),
			on(0.74, wide * 0.8),
			on(1, 0),
			on(0.6, -wide * 0.9),
			on(0.62, -wide * 0.2),
			on(0.3, -wide),
		],
		key,
	);
}

/** How a floating body sways in a moment, and how far it leans. */
export function driftOf({ frame, isHurt, step, thrust, view }: Moment): {
	sway: number;
	lean: number;
} {
	let lean = view === "side" ? choose(-thrust * 4, [isHurt, 3]) : 0;
	return { sway: (frame % 2 === 0 ? 1.6 : -1.6) + step * 1.6, lean };
}

/** Whether a moment is a call or any other thing done with both arms up. */
export function isRaising({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** Whether a moment is the last of all, with the body on the floor. */
export function isDown({ frame, pose }: Moment): boolean {
	return pose === "fall" && frame === 1;
}
