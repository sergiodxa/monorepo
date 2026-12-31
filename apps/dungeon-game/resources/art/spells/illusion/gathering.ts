/**
 * A figure put together: rings climb from the floor, and glints close on where it stands. One of the
 * animations of the magic of illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate, around, ring, scatter } from "../effect";

import { ILLUSION } from "./colors";
import { glint } from "./glint";

/** A figure put together: rings climb from the floor, and glints close on where it stands. */
export function gathering(size: number): Animation {
	return animate(
		{
			frames: 9,
			rate: 13,
			loops: false,
			width: size * 3,
			height: size * 3,
			anchor: [size * 1.5, size * 2.3],
		},
		ILLUSION,
		(effect, frame) => {
			let share = frame / 8;
			for (let step = 0; step < 3; step++) {
				let climb = share * 1.5 - step * 0.2;
				if (climb < 0 || climb > 1) continue;
				let band = ring(size * (0.75 - climb * 0.25), 1.6, step === 1 ? "c" : "P", 0.4);
				effect.mark((x, y) => band(x, y + climb * size * 1.35));
			}
			for (let spark = 0; spark < 9; spark++) {
				let [x, y] = around(spark / 9 + share * 0.3, size * 1.2 * (1 - share));
				let grown = 1.5 + scatter(spark, 2) * 3 * (1 - share * 0.6);
				effect.mark(glint(x, y - size * 0.65, grown, spark % 3 === 0 ? "c" : "p"));
			}
			if (frame > 5) effect.mark(glint(0, -size * 0.65, 12 - (frame - 6) * 3, "w"));
		},
	);
}
