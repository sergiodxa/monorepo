/**
 * Light that goes up around whoever has just been healed. One of the animations of the magic of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { LIGHT, animate, ring } from "../effect";

import { star } from "./star";

/** Light that goes up around whoever has just been healed. */
export const mended = animate(
	{ width: 40, height: 52, anchor: [20, 40], frames: 8, rate: 12, loops: false },
	LIGHT,
	(effect, frame) => {
		let share = frame / 7;
		effect.mark(ring(12 + share * 5, 1.6 - share, "y", 0.45));
		for (let index = 0; index < 7; index++) {
			let life = share * 1.35 - index * 0.05;
			if (life <= 0 || life >= 1) continue;
			let x = Math.cos(index * 2.4) * 12;
			let y = Math.sin(index * 2.4) * 4 - life * 28;
			let size = 2.6 * Math.sin(life * Math.PI) + 0.5;
			if (index % 2 === 0) {
				let [long, thick] = [size * 1.25, size * 0.42];
				effect.draw(
					ball(x, y, thick, thick, "w"),
					limb(
						[
							[x - long, y],
							[x + long, y],
						],
						thick,
						thick,
						"w",
					),
					limb(
						[
							[x, y - long],
							[x, y + long],
						],
						thick,
						thick,
						"w",
					),
				);
			} else effect.mark(...star([x, y], size * 1.3, "Y"));
		}
	},
);
