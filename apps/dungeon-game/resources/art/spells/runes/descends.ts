/**
 * The light of a bridge from the sky, which the valkyrie comes down with a ring of signs at its foot. One of
 * the animations of the magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { limb } from "../../creatures/figure";
import { animate, ring, scatter } from "../effect";

import { RUNE } from "./colors";
import { feather } from "./feather";
import { glyph } from "./glyph";

/** The light of a bridge from the sky, which the valkyrie comes down with a ring of signs at its foot. */
export const descends: Animation = animate(
	{ width: 76, height: 116, anchor: [38, 96], frames: 10, rate: 13, loops: false },
	RUNE,
	(effect, frame) => {
		let share = frame / 9;
		let open = Math.sin(Math.min(1, share * 0.85 + 0.15) * Math.PI);
		let wide = 14 * open;
		let column = (width: number, key: string): Shape =>
			limb(
				[
					[0, -92],
					[0, 0],
				],
				width * 0.55 + 0.6,
				width + 0.6,
				key,
			);
		effect.mark(column(wide, "D"), column(wide * 0.66, "G"), column(wide * 0.28, "g"));
		effect.mark(
			ring(12 + share * 14, 2 * (1.1 - share), share > 0.6 ? "g" : "b", 0.6),
			...glyph("elk", [0, 0], 8 * (0.6 + open * 0.4), 1.5, share > 0.75 ? "g" : "i"),
		);
		for (let index = 0; index < 9; index++) {
			let fall = (share * 1.2 + scatter(index, 91)) % 1;
			let sway = Math.sin(fall * 6 + index) * 5;
			let x = (scatter(index, 92) - 0.5) * 40 + sway;
			if (share > 0.9 && index % 2 === 0) continue;
			effect.draw(feather([x, -64 + fall * 62], sway * 0.2, 2.8, index % 3 === 0 ? "i" : "w"));
		}
	},
);
