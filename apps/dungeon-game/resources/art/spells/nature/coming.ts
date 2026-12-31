/**
 * The grass grows in a circle and leaves climb around whoever comes. One of the animations of the magic of
 * nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate, around, ring, scatter } from "../effect";

import { NATURE } from "./colors";
import { grass } from "./grass";
import { leaf } from "./leaf";
import { tintOf } from "./tint-of";

/** The grass grows in a circle and leaves climb around whoever comes. */
export function coming(size: number): Animation {
	let [width, height] = [Math.ceil(size * 2.8), Math.ceil(size * 3)];
	let anchor = [width / 2, height * 0.72] as const;
	return animate(
		{ frames: 10, rate: 13, loops: false, width, height, anchor },
		NATURE,
		(effect, frame) => {
			let share = frame / 9;
			let open = Math.sin(Math.min(1, share * 1.1) * Math.PI);
			let wide = size * (0.55 + 0.4 * Math.min(1, share * 2.2));
			effect.mark((x, y) => (Math.hypot(x, y / 0.45) < wide * open ? "D" : null));
			effect.mark(ring(wide, 1.4, share > 0.7 ? "g" : "j", 0.45, share > 0.5 ? 9 : 0, share));
			grass(effect, wide * 0.94, open);
			for (let index = 0; index < 9; index++) {
				let climbs = Math.min(1, Math.max(0, share * 1.5 - scatter(index, 1) * 0.45));
				if (climbs <= 0 || climbs >= 1) continue;
				let [x, y] = around(index / 9 + climbs * 0.9, wide * (1 - climbs * 0.45), 0.45);
				let turn = scatter(index, 2) + climbs * 1.4;
				effect.draw(...leaf(x, y - climbs * size * 1.5, turn, 2.6, tintOf(index, 4)));
			}
		},
	);
}
