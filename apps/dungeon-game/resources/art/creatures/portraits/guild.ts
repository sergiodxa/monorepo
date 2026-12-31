/**
 * The keeper of the guild: a mustache, a glass over one eye and a jacket of wine. Part of the portraits of the
 * dialogues.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../figure";

import { ball, curve, flat, limb, pixels } from "../figure";

import type { Sitter } from "./sitter";

import { crown, locks, shoulders } from "./sitter";

/** The keeper of the guild: a mustache, a glass over one eye and a jacket of wine. */
export const GUILD: Sitter = {
	palette: {
		o: "#1d1626",
		s: "#f8c8a0",
		S: "#cc8868",
		w: "#ffffff",
		x: "#8890a8",
		k: "#404860",
		r: "#a83848",
		h: "#4c4458",
		H: "#2c2636",
		l: "#787088",
		a: "#ffffff",
		b: "#e0e4f4",
		c: "#a8b0d0",
		d: "#b84050",
		e: "#701c34",
		y: "#f8d050",
		Y: "#a87028",
		q: "#e8f0ff",
	},
	clothes: (figure) => {
		figure.draw(...shoulders(14, "abc"));
		figure.draw(
			flat(
				[
					[12, 48],
					[15, 40],
					[22, 40],
					[24, 48],
				],
				"d",
			),
			flat(
				[
					[36, 48],
					[33, 40],
					[26, 40],
					[24, 48],
				],
				"e",
			),
		);
		figure.draw(
			flat(
				[
					[17, 35],
					[23, 39],
					[19, 43],
				],
				"a",
			),
			flat(
				[
					[31, 35],
					[25, 39],
					[29, 43],
				],
				"b",
			),
		);
		figure.draw(
			flat(
				[
					[24, 39],
					[19.5, 36.6],
					[19.5, 42],
				],
				"H",
			),
			flat(
				[
					[24, 39],
					[28.5, 36.6],
					[28.5, 42],
				],
				"H",
			),
			ball(24, 39.2, 1.6, 1.6, "h"),
		);
	},
	front: (figure, expression) => {
		figure.draw(
			crown(12, "hH"),
			...locks(
				[
					[[17, 11], [12.4, 22], 2.8],
					[[31, 11], [35.6, 22], 2.8],
					[[19, 11], [13.6, 16], 3.4],
					[[20, 11], [33, 14.4], 3.6],
				],
				"hH",
			),
		);
		figure.mark(
			limb(
				curve([
					[18, 12.4],
					[21, 8.6],
					[27, 7.4],
				]),
				0.6,
				0.6,
				"l",
			),
			limb(
				curve([
					[21, 13],
					[25, 10.4],
					[31, 11],
				]),
				0.6,
				0.6,
				"l",
			),
			limb(
				[
					[18, 13.6],
					[16.6, 8],
				],
				0.5,
				0.5,
				"H",
			),
		);
		figure.draw(
			limb(
				curve([
					[24, 28.4],
					[19.6, 28],
					[16.4, 30],
					[14, 28],
				]),
				1.6,
				0.7,
				"hH",
			),
			limb(
				curve([
					[24, 28.4],
					[28.4, 28],
					[31.6, 30],
					[34, 28],
				]),
				1.6,
				0.7,
				"hH",
			),
		);
		if (expression === "speaks") figure.draw(ball(24, 31.2, 2.2, 0.9, "r"));
		let glass: Shape = (x, y) => {
			let far = Math.hypot(x - 28.6, y - 24);
			return far > 4.4 || far < 3.4 ? null : "y";
		};
		figure.mark(
			glass,
			limb(
				[
					[32.6, 25],
					[35, 33],
					[33, 42],
				],
				0.5,
				0.5,
				"Y",
			),
			pixels(["q"], 31, 21),
		);
	},
	brow: [".HHHH", "HH..."],
};
