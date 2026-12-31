/**
 * The one who went before: pale, with long hair and a scarf of green. Part of the portraits of the dialogues.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { flat, pixels } from "../figure";

import type { Sitter } from "./sitter";

import { crown, locks, shoulders } from "./sitter";

/** The one who went before: pale, with long hair and a scarf of green. */
export const FORERUNNER: Sitter = {
	palette: {
		o: "#1d1626",
		s: "#fbdcc8",
		S: "#dc9c8c",
		w: "#ffffff",
		x: "#b4bec8",
		k: "#586470",
		r: "#a83848",
		p: "#f4b0a4",
		h: "#f0dcb0",
		H: "#c8a078",
		l: "#fff8e4",
		a: "#4c4654",
		b: "#322c3a",
		c: "#211c28",
		d: "#2c9468",
		e: "#175c44",
	},
	back: (figure) => {
		figure.draw(
			...locks(
				[
					[[17, 14], [6, 45], 7],
					[[31, 14], [42, 45], 7],
					[[13, 20], [11, 48], 6],
					[[35, 20], [37, 48], 6],
				],
				"hH",
			),
		);
	},
	clothes: (figure) => {
		figure.draw(...shoulders(14, "abc"));
		figure.mark(
			flat(
				[
					[19, 36],
					[29, 36],
					[24, 48],
				],
				"w",
			),
		);
		for (let side of [-1, 1]) {
			figure.draw(
				flat(
					[
						[24 + side * 4, 34],
						[24 + side * 10, 37],
						[24 + side * 8, 41],
						[24 + side * 2, 48],
						[24 + side * 1.4, 45],
						[24 + side * 5, 38],
					],
					side < 0 ? "d" : "e",
				),
			);
		}
		figure.mark(pixels([".dd.", "odeo", ".de.", ".de.", "odeo", "odeo", "odeo"], 22, 39));
	},
	front: (figure) => {
		figure.mark(pixels(["ppp"], 13, 27), pixels(["ppp"], 32, 27), pixels(["o"], 31, 28));
		figure.draw(
			crown(12, "lhH"),
			...locks(
				[
					[[17, 11], [11, 36], 3.8],
					[[32, 11], [37, 36], 3.8],
					[[22, 9], [14, 20], 3.4],
					[[23, 9], [34, 20], 3.4],
				],
				"lhH",
			),
		);
	},
	brow: ["HH...", "..HHH"],
	eye: ["ooooo.", "oSSSSo", "owxkxo", "..xkx."],
	mouth: ["....o", "oooo.", ".SS.."],
};
