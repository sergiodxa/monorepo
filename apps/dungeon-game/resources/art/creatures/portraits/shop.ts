/**
 * The keeper of the shop: red hair under a pointed hat. Part of the portraits of the dialogues.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, curve, flat, limb, pixels } from "../figure";

import type { Sitter } from "./sitter";

import { crown, locks, pair, shoulders } from "./sitter";

/** The keeper of the shop: red hair under a pointed hat. */
export const SHOP: Sitter = {
	palette: {
		o: "#1d1626",
		s: "#ffe0c4",
		S: "#e0a088",
		w: "#ffffff",
		x: "#48b868",
		k: "#1c6848",
		r: "#c84858",
		h: "#d85830",
		H: "#983020",
		l: "#ff9858",
		a: "#a8d8f8",
		b: "#6cacdc",
		c: "#4070a8",
		z: "#8868d0",
		Z: "#40307c",
		y: "#ffd850",
		Y: "#b08018",
		g: "#ff9890",
		i: "#58d078",
	},
	back: (figure) => {
		figure.draw(
			limb(
				curve([
					[34, 16],
					[42, 22],
					[42, 32],
					[38, 41],
				]),
				5,
				1.6,
				"lhH",
			),
		);
	},
	clothes: (figure) => {
		figure.draw(...shoulders(12, "abc"));
		figure.draw(
			limb(
				curve([
					[16, 37.6],
					[20, 40.4],
					[24, 41.2],
					[28, 40.4],
					[32, 37.6],
				]),
				1.8,
				1.8,
				"wa",
			),
		);
		figure.draw(
			limb(
				[
					[24, 42],
					[24, 45],
				],
				0.8,
				0.8,
				"Y",
			),
			ball(24, 46, 2, 2, "i"),
		);
	},
	front: (figure) => {
		pair(figure, ["g.g", ".g."], 5, 27);
		figure.draw(
			crown(17, "lhH"),
			...locks(
				[
					[[17, 14], [12.6, 29], 3.6],
					[[31, 14], [35.4, 27], 3.2],
					[[24, 13], [17, 20], 3.4],
					[[25, 13], [30, 19], 3],
				],
				"lhH",
			),
		);
		figure.draw(
			flat(
				[
					[13, 13],
					[17, 6],
					[24, 1.6],
					[35, 1.2],
					[38, 5],
					[31, 4.6],
					[35, 13],
				],
				"z",
			),
			flat(
				[
					[27, 13],
					[28, 4],
					[35, 1.2],
					[38, 5],
					[31, 4.6],
					[35, 13],
				],
				"Z",
			),
		);
		figure.draw(
			limb(
				curve([
					[4, 15],
					[13, 12.6],
					[24, 12],
					[35, 12.6],
					[44, 15],
				]),
				2.6,
				2.6,
				"zzZ",
			),
		);
		figure.mark(
			limb(
				curve([
					[14, 9.4],
					[24, 8.4],
					[34.4, 9.4],
				]),
				1.2,
				1.2,
				"y",
			),
			pixels(["YYY", "Y.Y", "YYY"], 22, 7),
		);
	},
	brow: [".HHH.", "....."],
};
