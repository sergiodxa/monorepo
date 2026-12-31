/**
 * The ground opens in a circle of pale fire, which climbs and goes out. One of the animations of the magic of
 * necromancy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { NECROMANCY, animate, around, flame, ring, scatter } from "../effect";

import { PALE } from "./pale";

/** The ground opens in a circle of pale fire, which climbs and goes out. */
export function rising(size: number): Animation {
	let [width, height] = [Math.ceil(size * 2.6), Math.ceil(size * 2.6)];
	let anchor = [width / 2, height * 0.72] as const;
	return animate(
		{ frames: 9, rate: 12, loops: false, width, height, anchor },
		NECROMANCY,
		(effect, frame) => {
			let share = frame / 8;
			let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
			let wide = size * (0.5 + 0.45 * Math.min(1, share * 2.5));
			effect.mark(ring(wide, 1.6, share > 0.75 ? "g" : "s", 0.45, share > 0.5 ? 9 : 0, share));
			if (open < 0.15) return;
			effect.mark((x, y) => (Math.hypot(x, y / 0.45) < wide * open * 0.8 ? "D" : null));
			for (let tongue = 0; tongue < 7; tongue++) {
				let [x, y] = around(tongue / 7 + 0.07, wide * 0.92, 0.45);
				let tall = size * 0.2 * open * (0.7 + scatter(tongue, frame) * 0.6);
				effect.mark(...flame([x, y], tall, scatter(tongue, frame + 9) * 2 - 1, PALE));
			}
		},
	);
}
