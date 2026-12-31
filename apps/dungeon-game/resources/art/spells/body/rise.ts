/**
 * The star that comes down, and the light it opens on the floor for Castor to step out of. One of the
 * animations of the magic of the body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { animate, around, rays, ring } from "../effect";

import { BODY } from "./colors";
import { moved } from "./moved";
import { star } from "./star";

/** The star that comes down, and the light it opens on the floor for Castor to step out of. */
export const rise = animate(
	{ width: 64, height: 92, anchor: [32, 76], frames: 10, rate: 13, loops: false },
	BODY,
	(effect, frame) => {
		let share = frame / 9;
		let down = Math.min(1, share * 2);
		effect.mark(ring(8 + share * 14, 1.6, share > 0.8 ? "g" : "r", 0.45, 8, share * 0.3));
		effect.mark(ball(0, 0, 18 * down, 8 * down, "D"));
		if (down < 1) {
			let y = -62 + down * 50;
			effect.mark(
				limb(
					[
						[0, y],
						[0, y - 14],
					],
					3,
					0.4,
					"h",
				),
			);
			effect.draw(star([0, y], 8, "y", frame * 0.05));
			effect.mark(star([0, y], 4.4, "w", frame * 0.05));
			return;
		}
		let open = (share - 0.5) * 2;
		if (open < 0.5)
			effect.mark(...rays(8, 4, 26 - open * 20, 2, "y").map((ray) => moved(ray, 0, -12)));
		if (open < 0.4) effect.mark(ball(0, -12, 6 - open * 8, 6 - open * 8, "w"));
		for (let index = 0; index < 8; index++) {
			let [x, y] = around(index / 8, 8 + open * 14, 0.6);
			effect.mark(
				star([x, y - 12 - open * 10], 3 * (1.2 - open), index % 2 === 0 ? "y" : "s", open),
			);
		}
	},
);
