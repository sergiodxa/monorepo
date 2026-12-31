/**
 * The points of the ribs that show and shake around the slab, to warn how far they will reach. One of the
 * effects of the slabs of bone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { BONES } from "./colors";
import { RIBS } from "./ribs-parts";

/** The points of the ribs that show and shake around the slab, to warn how far they will reach. */
export const ribsComing = animate(
	{ width: 56, height: 52, anchor: [28, 34], frames: 4, rate: 14, loops: true },
	BONES,
	(effect, frame) => {
		for (let index = 0; index < RIBS.count; index++) {
			let turn = ((index + 0.5) / RIBS.count) * Math.PI * 2;
			let shake = (index + frame) % 2 === 0 ? -0.8 : 0.8;
			let [x, y] = [Math.cos(turn) * RIBS.across + shake, Math.sin(turn) * RIBS.down];
			effect.mark(ball(x, y + 1, 3, 1.4, "d"));
			effect.draw(
				limb(
					[
						[x, y],
						[x, y - 3 - (frame % 2)],
					],
					1.4,
					0.6,
					"ab",
				),
			);
		}
	},
);
