/**
 * The ground a banner covers: a border of red with points that look inwards, and a light that turns. One of
 * the animations of the magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, flat } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { WAR } from "./colors";

/** The ground a banner covers: a border of red with points that look inwards, and a light that turns. */
export function covering(radius: number): Animation {
	let size = Math.ceil(radius) + 3;
	let points = Math.round(radius / 7.2);
	return animate(
		{ width: size * 2, height: size * 2, anchor: [size, size], frames: 8, rate: 8, loops: true },
		WAR,
		(effect, frame) => {
			let turned = frame / 8 / points;
			effect.mark(ball(0, 0, radius, radius, "D"));
			effect.mark(ring(radius, 1.4, "g"), ring(radius - 4, 1, "G", 1, points, turned));
			for (let index = 0; index < points; index++) {
				let turn = index / points;
				let tip = around(turn, radius - 11);
				effect.mark(
					flat([around(turn - 0.008, radius - 5), tip, around(turn + 0.008, radius - 5)], "g"),
				);
			}
			for (let index = 0; index < 10; index++) {
				let life = (frame / 8 + scatter(index, 95)) % 1;
				let [x, y] = around(scatter(index, 96), radius * (0.25 + scatter(index, 97) * 0.6));
				let bright = Math.sin(life * Math.PI);
				effect.mark(ball(x, y - life * 7, 1.1 * bright + 0.2, 1.1 * bright + 0.2, "h"));
			}
		},
	);
}
