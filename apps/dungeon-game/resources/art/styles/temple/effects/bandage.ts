/**
 * A ribbon of linen that flies in waves, with its two torn ends ahead, open to close around somebody. One of
 * the effects of the Temple.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of a bandage. */
const LINEN: Palette = { o: "#2c2028", a: "#f8f0d4", b: "#d4c094", c: "#94785c" };

/** A ribbon of linen that flies in waves, with its two torn ends ahead, open to close around somebody. */
export const bandage = animate(
	{ width: 44, height: 24, anchor: [30, 12], frames: 4, rate: 14, loops: true },
	LINEN,
	(effect, frame) => {
		let wave = (at: number) => Math.sin(at * 0.42 + (frame / 4) * Math.PI * 2) * 4.4;
		let along = Array.from({ length: 14 }, (_, index): [number, number] => [
			-26 + index * 2,
			wave(-26 + index * 2),
		]);
		let [endX, endY] = along.at(-1)!;
		effect.draw(
			limb(along, 1.2, 1.5, "abc"),
			...[-1, 1].map((side) =>
				limb(
					[
						[endX, endY],
						[endX + 4, endY * 0.5 + side * 4.4],
						[endX + 9, endY * 0.3 + side * 4],
					],
					1.3,
					0.6,
					"ab",
				),
			),
		);
		for (let [x, y] of along.filter((_, index) => index % 3 === 1))
			effect.mark(
				limb(
					[
						[x, y - 1.6],
						[x - 1, y + 1.6],
					],
					0.4,
					0.4,
					"c",
				),
			);
	},
);
