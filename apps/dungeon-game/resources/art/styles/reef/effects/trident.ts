/**
 * The trident by its middle, which the room turns as it flies. One of the effects of the Reef.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { flat, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of the trident and the drops it leaves. */
const TRIDENT: Palette = {
	o: "#1c1830",
	t: "#ffe08c",
	T: "#b87c38",
	w: "#ffffff",
	a: "#a4e4f8a0",
};

/** The trident by its middle, which the room turns as it flies. */
export const trident = animate(
	{ width: 44, height: 44, anchor: [22, 22], frames: 2, rate: 16, loops: true },
	TRIDENT,
	(effect, frame) => {
		for (let turn of [0.4, 0.9]) {
			let shift = frame * 0.16;
			effect.mark(
				limb(
					[0, 0.12, 0.24].map((far): [number, number] => {
						let angle = (turn - far - shift) * Math.PI * 2;
						return [Math.cos(angle) * 16, Math.sin(angle) * 16];
					}),
					1.3,
					0.4,
					"a",
				),
			);
		}
		effect.draw(
			limb(
				[
					[-15, 0],
					[7, 0],
				],
				1,
				1,
				"tT",
			),
			limb(
				[
					[7, -5],
					[7, 5],
				],
				1,
				1,
				"tT",
			),
			...[-5, 0, 5].map((y) =>
				flat(
					[
						[7, y - 1.6],
						[y === 0 ? 18 : 15, y],
						[7, y + 1.6],
					],
					"w",
				),
			),
		);
	},
);
