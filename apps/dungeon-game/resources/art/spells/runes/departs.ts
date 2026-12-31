/**
 * The valkyrie going back: her light goes up, and feathers are left on the way down. One of the animations of
 * the magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { limb } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { RUNE } from "./colors";
import { feather } from "./feather";

/** The valkyrie going back: her light goes up, and feathers are left on the way down. */
export const departs: Animation = animate(
	{ width: 68, height: 92, anchor: [34, 76], frames: 10, rate: 13, loops: false },
	RUNE,
	(effect, frame) => {
		let share = frame / 9;
		let rises = share ** 1.4 * 46;
		if (share < 0.85) {
			let beam = (width: number, key: string): Shape =>
				limb(
					[
						[0, -rises],
						[0, -rises - 26],
					],
					width * (1 - share),
					width * 0.4 * (1 - share) + 0.4,
					key,
				);
			effect.mark(beam(13, "D"), beam(9, "g"), beam(5, "i"), beam(2.6, "w"));
		}
		effect.mark(ring(8 + share * 14, 1.8 * (1.1 - share), share < 0.5 ? "b" : "g", 0.6));
		for (let index = 0; index < 11; index++) {
			let turn = index / 11 + scatter(index, 94) * 0.2;
			let [outX, outY] = around(turn, (8 + scatter(index, 95) * 15) * Math.sqrt(share), 0.5);
			let up = -20 - scatter(index, 96) * 12 * Math.sin(share * Math.PI) + share ** 2 * 22;
			let sway = Math.sin(share * 7 + index);
			if (share > 0.8 && index % 2 === frame % 2) continue;
			effect.draw(feather([outX + sway * 2, outY + up], sway, 3, index % 3 === 0 ? "i" : "w"));
		}
	},
);
