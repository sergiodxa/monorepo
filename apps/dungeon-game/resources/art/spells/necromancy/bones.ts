/**
 * Bones that fly out of where a skeleton stood, land and fade, with its light leaving upwards. One of the
 * animations of the magic of necromancy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, limb, pixels } from "../../creatures/figure";
import { NECROMANCY, animate, around, scatter } from "../effect";

/** Bones that fly out of where a skeleton stood, land and fade, with its light leaving upwards. */
export const BONES: Animation = animate(
	{ frames: 9, rate: 13, loops: false, width: 56, height: 52, anchor: [28, 40] },
	NECROMANCY,
	(effect, frame) => {
		let share = frame / 8;
		for (let bone = 0; bone < 9; bone++) {
			if (share > 0.7 && bone % 3 === frame % 3) continue;
			let away = (scatter(bone, 1) - 0.5) * 44 * Math.min(1, share * 1.4);
			let start = -18 * scatter(bone, 2);
			let height = Math.min(1, share * 1.5);
			let y =
				start * (1 - height) - Math.sin(height * Math.PI) * 11 + height * scatter(bone, 3) * 5;
			let turn = scatter(bone, 4) + share * (bone % 2 === 0 ? 0.6 : -0.6);
			let [dx, dy] = around(turn, 2.6);
			effect.draw(
				limb(
					[
						[away - dx, y - dy],
						[away + dx, y + dy],
					],
					1,
					1,
					bone % 2 === 0 ? "b" : "B",
				),
			);
		}
		if (share < 0.45)
			effect.draw(
				ball(0, -15 + share * 24, 4.6, 4.2, "bB"),
				pixels(["o.o"], -1.5, -15 + share * 24),
			);
		for (let spark = 0; spark < 5; spark++) {
			let x = (scatter(spark, 6) - 0.5) * 18;
			effect.mark(ball(x, -8 - share * (14 + spark * 4), 1.2, 1.2, share > 0.6 ? "g" : "s"));
		}
	},
);
