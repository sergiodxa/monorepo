/**
 * A spark that flies to the right, by its middle. One of the animations of the magic of lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { LIGHTNING, animate, jagged, rays } from "../effect";

import { drawBolt } from "./draw-bolt";

/** A spark that flies to the right, by its middle. */
export const flight = animate(
	{ width: 30, height: 18, anchor: [20, 9], frames: 4, rate: 18, loops: true },
	LIGHTNING,
	(effect, frame) => {
		drawBolt(effect, jagged([-17, 0], [0, 0], 4, 4.4, frame + 2), 0.75);
		effect.draw(
			...rays(4, 0, frame % 2 === 0 ? 7.6 : 6, 1.7, "y", frame % 2 === 0 ? 0 : 0.5),
			ball(0, 0, 3.8, 3.8, "y"),
		);
		effect.mark(ball(0, 0, 2.7, 2.7, "w"), ...rays(4, 0, 5, 0.8, "w", frame % 2 === 0 ? 0 : 0.5));
	},
);
