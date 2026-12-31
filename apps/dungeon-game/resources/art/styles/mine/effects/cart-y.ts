/**
 * The cart seen from its end, going down or up. One of the effects of the Mine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, flat } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { CARRIAGE } from "./carriage";
import { CART } from "./cart-colors";

/** The cart seen from its end, going down or up. */
export const cartY = animate(CARRIAGE, CART, (effect, frame) => {
	let jolt = frame === 0 ? 0 : -0.5;
	effect.mark(ball(0, 4, 12, 4, "s"));
	for (let [index, [x, y]] of (
		[
			[-5, -19],
			[1, -21],
			[5, -18],
			[-2, -16],
		] as const
	).entries())
		effect.draw(ball(x, y + jolt, 3.8, 3.2, index % 2 === 0 ? "hgG" : "abc"));
	effect.draw(
		flat(
			[
				[-11, -15 + jolt],
				[11, -15 + jolt],
				[8.6, 2 + jolt],
				[-8.6, 2 + jolt],
			],
			"b",
		),
		flat(
			[
				[-11, -15 + jolt],
				[11, -15 + jolt],
				[10.6, -12 + jolt],
				[-10.6, -12 + jolt],
			],
			"a",
		),
		flat(
			[
				[-9.2, -2 + jolt],
				[9.2, -2 + jolt],
				[8.6, 2 + jolt],
				[-8.6, 2 + jolt],
			],
			"c",
		),
	);
	effect.mark(
		ball(-7.6, -9.6 + jolt, 0.6, 0.6, "w"),
		ball(7.6, -9.6 + jolt, 0.6, 0.6, "w"),
		ball(0, -7 + jolt, 3, 3, "r"),
		ball(0, -7 + jolt, 1.6, 1.6, frame === 0 ? "g" : "h"),
	);
	for (let x of [-7.6, 7.6]) effect.draw(ball(x, 3, 1.8, 3, "bcd"));
});
