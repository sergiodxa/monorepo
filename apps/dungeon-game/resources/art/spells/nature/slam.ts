/**
 * The ground a heavy paw strikes: a ring of earth that opens, clods in the air and the grass it lifts. One of
 * the animations of the magic of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { NATURE } from "./colors";
import { grass } from "./grass";
import { leaf } from "./leaf";
import { tintOf } from "./tint-of";

/** The ground a heavy paw strikes: a ring of earth that opens, clods in the air and the grass it lifts. */
export function slam(radius: number): Animation {
	let [width, height] = [Math.ceil(radius * 2.4 + 10), Math.ceil(radius * 1.9 + 20)];
	return animate(
		{ frames: 8, rate: 12, loops: false, width, height, anchor: [width / 2, height * 0.62] },
		NATURE,
		(effect, frame) => {
			let share = frame / 7;
			let out = Math.min(1, share * 1.5);
			let wide = radius * (0.4 + out * 0.6);
			effect.mark(ring(wide, 3, share > 0.6 ? "g" : "j", 0.55, share > 0.4 ? 11 : 0));
			grass(effect, wide * 0.9, Math.sin(Math.min(1, share * 1.1) * Math.PI) * 1.2);
			for (let index = 0; index < 15; index++) {
				if (share > 0.75 && index % 2 === frame % 2) continue;
				let far = radius * (0.4 + scatter(index, 1) * 0.5) * out;
				let [x, y] = around(index / 15 + scatter(index, 2) * 0.05, far, 0.55);
				let top = y - Math.sin(out * Math.PI) * radius * 0.35 * (0.6 + scatter(index, 3));
				if (index % 3 === 0)
					effect.draw(...leaf(x, top, scatter(index, 5) + share, 2.6, tintOf(index, 5)));
				else
					effect.draw(
						ball(x, top, 1.6 + scatter(index, 4) * 1.6, 1.4 + scatter(index, 4) * 1.2, "rR"),
					);
			}
		},
	);
}
