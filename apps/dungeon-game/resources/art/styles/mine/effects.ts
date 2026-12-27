/**
 * What moves in the mine: the cart in the two ways its rails can go, the dust before it, and the charge a
 * Muki throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, scatter } from "../../spells/effect";

/** The colors of the cart and its ore. */
const CART: Palette = {
	o: "#1a141c",
	a: "#b8a49c",
	b: "#84706c",
	c: "#544650",
	d: "#34283a",
	r: "#a85c34",
	k: "#2c2430",
	w: "#f4f4fc",
	g: "#ffc848",
	G: "#c8762c",
	h: "#fff0a8",
	s: "#0a081870",
};

/** The size of the cart, which stands on the middle of its rail. */
const CARRIAGE = {
	width: 40,
	height: 38,
	anchor: [20, 28],
	frames: 2,
	rate: 14,
	loops: true,
} as const;

/** The colors of a charge: its paper, its fuse and its spark. */
const POWDER: Palette = {
	o: "#2a1018",
	a: "#f08060",
	b: "#c03c38",
	c: "#7c2030",
	y: "#f0d8a0",
	w: "#ffffff",
	f: "#ffe070",
	r: "#ff8030",
};

/** The effects of the mine. */
export const MINE_EFFECTS: StyleEffects = {
	/** The cart seen from its side, going to the right. */
	"mine/cart-x": animate(CARRIAGE, CART, (effect, frame) => {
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
	}),
	/** The cart seen from its end, going down or up. */
	"mine/cart-y": animate(CARRIAGE, CART, (effect, frame) => {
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
	}),
	/** The charge in the air or on the floor, by its middle, with the spark that eats its fuse. */
	"mine/powder": animate(
		{ width: 22, height: 24, anchor: [11, 16], frames: 4, rate: 12, loops: true },
		POWDER,
		(effect, frame) => {
			for (let x of [-3, 3, 0])
				effect.draw(
					limb(
						[
							[x, 2],
							[x, -5 - (x === 0 ? 1 : 0)],
						],
						2,
						2,
						"abc",
					),
				);
			effect.mark(
				limb(
					[
						[-5, -1.4],
						[5, -1.4],
					],
					0.9,
					0.9,
					"y",
				),
			);
			effect.mark(
				limb(
					[
						[0, -7.6],
						[1.6, -10],
						[3.4, -10.4],
					],
					0.6,
					0.6,
					"y",
				),
			);
			let lit = 1.6 + (frame % 2) * 0.9;
			effect.mark(
				ball(4, -11, lit + 1, lit + 1, "r"),
				ball(4, -11, lit, lit, "f"),
				ball(4, -11, 0.9, 0.9, "w"),
			);
			for (let spark = 0; spark < 3; spark++) {
				let [x, y] = [scatter(spark, frame) * 9 - 1, -15 + scatter(spark, frame + 9) * 6];
				effect.mark(ball(x, y, 0.55, 0.55, spark === 0 ? "w" : "f"));
			}
		},
	),
};
