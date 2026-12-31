/**
 * An animal that goes back to the wood: its shape turns into leaves, which the wind takes. One of the
 * animations of the magic of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, scatter } from "../effect";

import { NATURE } from "./colors";
import { leaf } from "./leaf";
import { tintOf } from "./tint-of";

/** An animal that goes back to the wood: its shape turns into leaves, which the wind takes. */
export function leaving(size: number): Animation {
	let [width, height] = [Math.ceil(size * 3.2), Math.ceil(size * 3)];
	return animate(
		{ frames: 10, rate: 13, loops: false, width, height, anchor: [width / 2, height * 0.8] },
		NATURE,
		(effect, frame) => {
			let share = frame / 9;
			if (share < 0.35)
				effect.mark(ball(0, -size * 0.45, size * 0.6 * (1 - share), size * 0.5 * (1 - share), "h"));
			for (let index = 0; index < 14; index++) {
				if (share > 0.65 && (index + frame) % 3 === 0) continue;
				let start = around(scatter(index, 1), size * 0.5 * scatter(index, 2), 0.8);
				let drift = share * (0.5 + scatter(index, 3) * 0.6);
				let x =
					start[0] +
					drift * size * 1.1 * (scatter(index, 6) - 0.25) +
					Math.sin(share * 7 + index) * 1.6;
				let y = start[1] - size * 0.45 - drift * size * 1.3;
				effect.draw(
					...leaf(x, y, scatter(index, 4) + share * 1.2, 2.7 - share * 0.9, tintOf(index, 5)),
				);
			}
		},
	);
}
