/**
 * The black sun, over the room while the eclipse lasts. One of the animations of the magic of darkness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball, limb } from "../../creatures/figure";
import { DARKNESS, animate, around, ring, scatter } from "../effect";

/** The tongues of the crown of the sun, which swing without leaving their place. */
function crown(count: number, from: number, to: number, key: string, time: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let turn = index / count;
		let swing = Math.sin((time + scatter(index, 67)) * Math.PI * 2);
		let far = to * (0.76 + scatter(index, 68) * 0.18 + swing * 0.06);
		return limb([around(turn, from), around(turn + 0.012 * swing, far)], from * 0.16, 0.4, key);
	});
}

/** The black sun, over the room while the eclipse lasts. */
export const sun = animate(
	{ width: 72, height: 72, anchor: [36, 36], frames: 8, rate: 8, loops: true },
	DARKNESS,
	(effect, frame) => {
		let time = frame / 8;
		effect.mark(ball(0, 0, 34, 34, "d"), ball(0, 0, 26, 26, "G"));
		effect.mark(...crown(18, 14, 33, "g", time), ...crown(18, 14, 27, "P", time + 0.3));
		effect.mark(...crown(18, 13, 22, "p", time + 0.6));
		effect.draw(ball(0, 0, 15.6, 15.6, "p"), ball(0, 0, 14.6, 14.6, "K"));
		effect.mark(
			ring(15.6, 1, "w", 1, 2, time),
			ball(-3, -4, 9, 8, "V"),
			ball(1, 1, 11.6, 11.2, "K"),
		);
	},
);
