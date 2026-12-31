/**
 * The cart seen from its side, going to the right. One of the effects of the Mine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, flat, limb } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

import { CARRIAGE } from "./carriage";
import { CART } from "./cart-colors";

/** The cart seen from its side, going to the right. */
export const cartX = animate(CARRIAGE, CART, (effect, frame) => {
	let jolt = frame === 0 ? 0 : -0.5;
	effect.mark(ball(0, 3, 15, 4, "s"));
	for (let [index, x] of [-7, -2, 3.4, 7.6].entries())
		effect.draw(
			ball(x, -15 + jolt - scatter(index, 4) * 2, 3.6, 3.2, index % 2 === 0 ? "hgG" : "abc"),
		);
	effect.draw(
		flat(
			[
				[-14, -14 + jolt],
				[14, -14 + jolt],
				[11, -1 + jolt],
				[-11, -1 + jolt],
			],
			"b",
		),
		flat(
			[
				[-14, -14 + jolt],
				[14, -14 + jolt],
				[13.4, -11.5 + jolt],
				[-13.4, -11.5 + jolt],
			],
			"a",
		),
		flat(
			[
				[-11.8, -4 + jolt],
				[11.8, -4 + jolt],
				[11, -1 + jolt],
				[-11, -1 + jolt],
			],
			"c",
		),
	);
	for (let x of [-8, 0, 8])
		effect.mark(
			limb(
				[
					[x, -11 + jolt],
					[x * 0.86, -2 + jolt],
				],
				0.7,
				0.7,
				"d",
			),
			ball(x, -9.6 + jolt, 0.6, 0.6, "w"),
		);
	for (let x of [-6.4, 6.4]) {
		effect.draw(ball(x, 1, 3.4, 3.4, "bcd"));
		let turn = frame * 0.8 + 0.4;
		effect.mark(
			limb(
				[
					[x - Math.cos(turn) * 2.4, 1 - Math.sin(turn) * 2.4],
					[x + Math.cos(turn) * 2.4, 1 + Math.sin(turn) * 2.4],
				],
				0.5,
				0.5,
				"a",
			),
		);
	}
});
