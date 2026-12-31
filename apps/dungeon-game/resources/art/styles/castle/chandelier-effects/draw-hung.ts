/**
 * Draws a candle with its flame, by the point of the ring it stands on. Shared by the effects of the
 * chandeliers of the castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../../creatures/figure";
import type { Effect } from "../../../spells/effect";

import { ball, flat, limb } from "../../../creatures/figure";

import { drawRing } from "./draw-ring";

/** How high over the floor the ring of a chandelier hangs, in units. */
export const HUNG = 46;

/** Where each candle stands on the ring, the far ones first. */
const CANDLES: ReadonlyArray<Point> = [
	[-9, -3],
	[9, -3],
	[-15, 0],
	[15, 0],
	[-6, 3.4],
	[6, 3.4],
];

/** Draws one that hangs, leaning to a side by some units and with its flames in one of two shapes. */
export function drawHung(effect: Effect, lean: number, flicker: number): void {
	let [x, y] = [lean, -HUNG];
	effect.draw(
		limb(
			[
				[lean * 0.2, y - 32],
				[x, y - 12],
			],
			1.2,
			1.2,
			"bc",
		),
	);
	for (let side of [-1, 1])
		effect.draw(
			limb(
				[
					[x, y - 12],
					[x + side * 14, y - 1],
				],
				0.9,
				0.9,
				"bc",
			),
		);
	effect.draw(ball(x, y - 12, 2.6, 2.2, "abc"));
	drawRing(effect, [x, y]);
	for (let [index, [across, down]] of CANDLES.entries())
		drawCandle(effect, [x + across, y + down], (index + flicker) % 2);
}

/** Draws a candle with its flame, by the point of the ring it stands on. */
function drawCandle(effect: Effect, [x, y]: Point, flicker: number): void {
	effect.draw(
		flat(
			[
				[x - 1.5, y - 5],
				[x + 1.5, y - 5],
				[x + 1.5, y],
				[x - 1.5, y],
			],
			"w",
		),
	);
	effect.mark(
		ball(x, y - 7.4 - flicker * 0.6, 1.6, 2.6 + flicker * 0.6, "r"),
		ball(x, y - 6.9, 0.8, 1.5, "f"),
	);
}
