/**
 * Draws a net as far as a radius, with a knot of gold where its outer threads meet. Shared by the animations
 * of the magic of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Effect } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { around } from "../effect";

import { hangs } from "./hangs";

/** The spokes of a net, and how far each of its rings is. */
const NET = { spokes: 8, rings: [0.24, 0.46, 0.7, 0.94] } as const;

/** Draws a net as far as a radius, with a knot of gold where its outer threads meet. */
export function drawNet(effect: Effect, radius: number, turned: number, lit: number): void {
	let { rings, spokes } = NET;
	effect.mark(ball(0, 0, radius, radius, "D"));
	for (let spoke = 0; spoke < spokes; spoke++) {
		let end = around((spoke + turned) / spokes, radius);
		effect.mark(limb([[0, 0], end], 0.75, 0.75, "d"), limb([[0, 0], end], 0.5, 0.5, "b"));
	}
	for (let [index, share] of rings.entries()) {
		for (let spoke = 0; spoke < spokes; spoke++) {
			let from = around((spoke + turned) / spokes, radius * share);
			let to = around((spoke + 1 + turned) / spokes, radius * share);
			let isLit = (spoke + index) % spokes === lit;
			let resting = index === 3 ? "i" : "B";
			effect.mark(hangs(from, to, 0.9, 0.45, isLit ? "w" : resting));
		}
	}
	for (let spoke = 0; spoke < spokes; spoke++) {
		let [x, y] = around((spoke + turned) / spokes, radius * rings[3]);
		effect.draw(ball(x, y, 1.3, 1.3, spoke === lit ? "w" : "yY"));
	}
	effect.draw(ball(0, 0, 2, 2, "wy"));
}
