/**
 * Draws a door as open as it says: a ring of light around a night that turns, with a wing at each side. Shared
 * by the animations of the magic of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Effect } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { around, scatter } from "../effect";

import type { Side } from "./side";

import { feather } from "./feather";

/** Half of the width and the height of an open door, and how high its middle is over the floor. */
export const DOOR = { wide: 11, tall: 17.5, high: 19 } as const;

/** A point on the edge of a door, by its turn, for a share of its size. */
function rim(turn: number, share: number, open: number): Point {
	let [x, y] = around(turn, 1);
	return [x * DOOR.wide * share * open, y * DOOR.tall * share - DOOR.high];
}

/** Draws a door as open as it says: a ring of light around a night that turns, with a wing at each side. */
export function drawDoor(
	effect: Effect,
	turned: number,
	open: number,
	{ glow, light, shade }: Side,
): void {
	effect.mark(ball(0, 0, 15 * open, 6 * open, glow), ball(0, 0, 9 * open, 3.6 * open, "h"));
	let middle = -DOOR.high;
	for (let side of [-1, 1]) {
		for (let index of [2, 1, 0]) {
			let foot: Point = [side * DOOR.wide * open * 0.92, middle - 5 + index * 3.4];
			let lift = 0.09 - index * 0.07 + Math.sin(turned * Math.PI * 2) * 0.012;
			effect.draw(...feather(foot, side > 0 ? -lift : 0.5 + lift, (8.5 - index * 1.8) * open));
		}
	}
	effect.draw(ball(0, middle, DOOR.wide * open, DOOR.tall, shade));
	effect.mark(
		ball(0, middle, DOOR.wide * open - 1, DOOR.tall - 1, light),
		ball(0, middle, DOOR.wide * open - 2.4, DOOR.tall - 2.6, shade),
		ball(0, middle, DOOR.wide * open - 3.2, DOOR.tall - 3.4, "n"),
	);
	for (let arm = 0; arm < 3; arm++) {
		let sweep = Array.from({ length: 6 }, (_, index) =>
			rim(turned + arm / 3 + index * 0.07, 0.08 + index * 0.125, open),
		);
		effect.mark(limb(sweep, 0.5, 1.5 * open, "N"));
		effect.mark(limb(sweep.slice(1), 0.25, 0.5, shade));
	}
	for (let index = 0; index < 5; index++) {
		let at = rim(scatter(index, 61) + turned * 0.33, 0.25 + scatter(index, 62) * 0.4, open);
		effect.mark(ball(at[0], at[1], 0.6, 0.6, index % 2 === 0 ? "w" : light));
	}
	for (let index of [0, 1]) {
		let [x, y] = rim(turned + index / 2, 0.93, open);
		effect.mark(ball(x, y, 1.4, 1.4, "w"));
	}
}
