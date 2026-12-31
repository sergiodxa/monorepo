/**
 * The spikes from the moment they hurt until they are gone. One of the animations of the magic of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";
import type { Effect } from "../effect";

import { ball, flat } from "../../creatures/figure";
import { EARTH, animate, around, puffs, ring, scatter } from "../effect";

/** A spike of stone that stands on its foot and leans, with a lit side. */
function spike([x, y]: Point, wide: number, tall: number, lean: number): Shape[] {
	let top: Point = [x + lean, y - tall];
	return [
		flat([top, [x - wide, y], [x, y + wide * 0.45], [x + wide, y]], "R"),
		flat([top, [x - wide, y], [x - wide * 0.05, y + wide * 0.4]], "r"),
		flat([top, [x - wide, y], [x - wide * 0.5, y + wide * 0.2]], "e"),
	];
}

/** The spikes of a place, as much out of the floor as asked, with the stones they lift. */
function drawSpikes(effect: Effect, grown: number, share: number): void {
	effect.mark(ball(0, 1, 14, 8, "d"));
	let teeth: [Point, number, number, number][] = [
		[[-7.5, -3], 3.4, 15, -3.5],
		[[7.5, -3], 3.4, 16, 3.5],
		[[0, 0], 5.4, 27, 0.6],
		[[-9, 3], 2.8, 10, -3],
		[[8.6, 3.6], 3, 11, 3.2],
	];
	for (let [foot, wide, tall, lean] of teeth) {
		if (grown > 0.12)
			effect.draw(...spike(foot, wide * (0.6 + grown * 0.4), tall * grown, lean * grown));
	}
	for (let index = 0; index < 7; index++) {
		let [x, y] = around(index / 7 + 0.04, 8 + share * 6, 0.6);
		let up = Math.sin(Math.min(1, share * 1.6) * Math.PI) * (4 + scatter(index, 44) * 7);
		effect.draw(ball(x, y - up + 2, 1.5 - share * 0.6, 1.3 - share * 0.5, "er"));
	}
}

/** The spikes from the moment they hurt until they are gone. */
export const rises = animate(
	{ width: 34, height: 48, anchor: [17, 36], frames: 8, rate: 15, loops: false },
	EARTH,
	(effect, frame) => {
		let grown = [0.75, 1.12, 1, 1, 1, 0.75, 0.42, 0.14][frame]!;
		drawSpikes(effect, grown, frame / 7);
		if (frame < 2) effect.mark(ring(10 + frame * 4, 1.6, "h", 0.6));
		if (frame > 4) effect.mark(...puffs(6, 8, 3.4 - (frame - 5) * 0.8, "hg", frame / 9));
	},
);
