/**
 * The light a being of energy closes its hands on before each shot. One of the animations of the magic of
 * energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, rays } from "../effect";

import { arms } from "./arms";
import { ENERGY } from "./colors";

/** The light a being of energy closes its hands on before each shot. */
export const gathers = animate(
	{ width: 24, height: 24, anchor: [12, 12], frames: 5, rate: 19, loops: false },
	ENERGY,
	(effect, frame) => {
		let share = (frame + 1) / 5;
		effect.mark(
			...arms(4, { from: 2, to: 11 * (1.15 - share), curl: 0.2, width: 1.3 }, "e", share * 0.6),
		);
		effect.mark(
			...rays(6, 0, 6 * share, 1, "h", share),
			ball(0, 0, 3.4 * share, 3.4 * share, "wic"),
		);
	},
);
