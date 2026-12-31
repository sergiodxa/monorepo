/**
 * The smith: a full beard, a cloth on the head and an apron of leather. Part of the portraits of the
 * dialogues.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, curve, flat, limb, pixels } from "../figure";

import type { Sitter } from "./sitter";

import { crown, shoulders } from "./sitter";

/** The smith: a full beard, a cloth on the head and an apron of leather. */
export const SMITH: Sitter = {
	palette: {
		o: "#1d1626",
		s: "#a86c48",
		S: "#744030",
		w: "#ffffff",
		x: "#a87830",
		k: "#4c3018",
		r: "#a83848",
		h: "#483c4c",
		H: "#2a2230",
		l: "#6c6078",
		a: "#a8a8b4",
		b: "#787888",
		c: "#4c4c60",
		d: "#b87840",
		e: "#744424",
		y: "#e0b050",
		p: "#e05848",
		P: "#90283c",
		q: "#ffa890",
	},
	clothes: (figure) => {
		figure.draw(...shoulders(17, "abc"));
		figure.draw(
			flat(
				[
					[14, 48],
					[16, 40],
					[32, 40],
					[34, 48],
				],
				"d",
			),
			flat(
				[
					[26, 48],
					[28, 40],
					[32, 40],
					[34, 48],
				],
				"e",
			),
		);
		figure.draw(
			limb(
				[
					[16, 41],
					[12, 35.6],
				],
				1.8,
				1.8,
				"de",
			),
			limb(
				[
					[32, 41],
					[36, 35.6],
				],
				1.8,
				1.8,
				"e",
			),
		);
		figure.mark(ball(17.6, 42, 1.2, 1.2, "y"), ball(30.4, 42, 1.2, 1.2, "y"));
	},
	front: (figure, expression) => {
		figure.draw(
			limb(
				curve([
					[12.4, 22],
					[13.6, 30],
					[19, 36],
					[24, 38],
					[29, 36],
					[34.4, 30],
					[35.6, 22],
				]),
				2.2,
				2.2,
				"hH",
			),
			ball(24, 34, 9, 6, "hH"),
			ball(19.6, 29, 4.6, 2.2, "lh"),
			ball(28.4, 29, 4.6, 2.2, "hH"),
		);
		figure.mark(
			expression === "speaks"
				? ball(24, 32.6, 3, 1.8, "o")
				: limb(
						[
							[22, 32],
							[26, 32],
						],
						0.6,
						0.6,
						"o",
					),
		);
		if (expression === "speaks") figure.mark(ball(24, 33, 1.8, 0.9, "r"));
		figure.mark(ball(24, 26.4, 2.4, 1.6, "S"), ball(23.6, 25.8, 1.8, 1.2, "s"));
		let cloth = crown(16, "pP");
		figure.draw(
			cloth,
			limb(
				[
					[36, 14],
					[43, 12],
				],
				2.2,
				1,
				"pP",
			),
			limb(
				[
					[36, 15],
					[42, 19],
				],
				2,
				0.8,
				"P",
			),
		);
		figure.draw(
			limb(
				curve([
					[11.6, 17],
					[18, 14.6],
					[24, 14],
					[30, 14.6],
					[36.4, 17],
				]),
				1.6,
				1.6,
				"qpP",
			),
		);
		figure.mark(
			...[
				[18, 9],
				[24, 7],
				[30, 9.4],
			].map(([x, y]) => pixels(["q"], x!, y!)),
		);
	},
	brow: ["HHHHH", "HHHHH"],
};
