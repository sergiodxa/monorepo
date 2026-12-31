/**
 * The barrier in front of the character, seen from the front or from one of its edges. One of the animations
 * of the magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate } from "../effect";

import { aspis } from "./aspis";
import { LIT } from "./bronze";
import { PROTECTION } from "./colors";

/** The barrier in front of the character, seen from the front or from one of its edges. */
export function standing(turned: number): Animation {
	return animate(
		{ width: 40, height: 40, anchor: [20, 20], frames: 8, rate: 10, loops: true },
		PROTECTION,
		(effect, frame) => {
			let breath = Math.sin((frame / 8) * Math.PI * 2) * 0.5;
			let size = 13 + breath;
			let wide = size * Math.max(0.3, turned);
			let { body, marks } = aspis([0, 0], size, turned, { ...LIT, face: "D" });
			effect.mark(ball(0, 0, wide + 2, size + 2, "D"), ...body, ...marks);
			effect.mark((x, y) => {
				let far = Math.hypot(x / wide, y / size);
				if (far > 1 || far < 0.86) return null;
				let turn = (Math.atan2(y, x) / (Math.PI * 2) + 1 - frame / 8) % 1;
				return turn < 0.18 ? "w" : "y";
			});
		},
	);
}
