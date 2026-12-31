/**
 * The stone that closes around the feet of whoever looked back. One of the effects of the serpents.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { flat } from "../../../creatures/figure";
import { animate, around } from "../../../spells/effect";

/** The colors of what turned to stone. */
const STONE: Palette = { o: "#24242c", a: "#d8d8dc", b: "#a0a0a8", c: "#686874" };

/** The stone that closes around the feet of whoever looked back. */
export const crust = animate(
	{ width: 44, height: 40, anchor: [22, 30], frames: 4, rate: 12, loops: false },
	STONE,
	(effect, frame) => {
		let high = [0.3, 0.7, 1, 1][frame]!;
		for (let index = 0; index < 7; index++) {
			let [x, y] = around((index + 0.5) / 7, 12, 0.5);
			let tall = (7 + (index % 3) * 3) * high;
			effect.draw(
				flat(
					[
						[x - 3.4, y + 1.6],
						[x - 1 + x * 0.12, y - tall],
						[x + 3.4, y + 1.6],
					],
					"b",
				),
				flat(
					[
						[x - 3.4, y + 1.6],
						[x - 1 + x * 0.12, y - tall],
						[x - 0.4, y + 1.6],
					],
					"a",
				),
			);
		}
	},
);
