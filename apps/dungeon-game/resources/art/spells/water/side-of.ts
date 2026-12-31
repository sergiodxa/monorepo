/**
 * A swell that goes to the right: a wall of water that climbs behind and curls over at its front. One of the
 * animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, flat, limb } from "../../creatures/figure";
import { WATER, animate } from "../effect";
import { drop } from "../marks/drop";

import { foamOn } from "./foam-on";
import { wake } from "./wake";

/** A swell that goes to the right: a wall of water that climbs behind and curls over at its front. */
export function sideOf(turn: 1 | -1): Animation {
	return animate(
		{ width: 64, height: 58, anchor: [32, 44], frames: 4, rate: 10, loops: true },
		WATER,
		(effect, frame) => {
			let to = (x: number, y: number): Point => [x * turn, y];
			let lift = Math.sin((frame / 4) * Math.PI * 2);
			let top = -31 - lift;
			effect.mark(ball(0, 4, 19, 10, "d"));
			wake(effect, frame, [turn, 0]);
			let back = [
				to(-20, 9),
				to(-17, 0),
				to(-12, -12),
				to(-6, -23),
				to(1, top),
				to(8, top - 1),
				to(14, top + 4),
				to(17, top + 11),
			];
			let front = [
				to(12, top + 9),
				to(8, top + 9),
				to(4.5, top + 14),
				to(4, -8),
				to(7, 2),
				to(14, 9),
			];
			effect.mark(flat([...back, ...front], "J"));
			effect.mark(
				flat(
					[
						to(-20, 9),
						to(-17, 0),
						to(-12, -12),
						to(-6, -23),
						to(1, top),
						to(6, top),
						to(-1, -16),
						to(-5, -4),
						to(-8, 9),
					],
					"j",
				),
				flat(
					[
						to(4.5, top + 14),
						to(8, top + 9),
						to(4, top + 6),
						to(-1, -14),
						to(-2, 2),
						to(3, 9),
						to(14, 9),
						to(7, 2),
						to(4, -8),
					],
					"K",
				),
			);
			for (let line = 0; line < 3; line++) {
				let from = 6 - ((frame * 2 + line * 6) % 18);
				effect.mark(
					limb(
						[to(-13 + line * 4, from), to(-9 + line * 4, from - 8), to(-3 + line * 3, from - 16)],
						0.5,
						0.6,
						"i",
					),
				);
			}
			effect.draw(
				...foamOn(
					[
						to(0, top + 1),
						to(5, top - 1),
						to(10, top),
						to(14.5, top + 4),
						to(17, top + 9),
						to(17, top + 14),
					],
					3,
					frame,
					80,
				),
			);
			effect.draw(...foamOn([to(4, 8), to(9, 9), to(14, 9), to(18, 7)], 3.2, frame, 82));
			effect.draw(
				...drop(to(19 + (frame % 2), top + 19 + frame * 3), 1.5),
				...drop(to(13, top + 17 + ((frame + 2) % 4) * 4), 1.3),
			);
		},
	);
}
