/**
 * What foes throw besides arrows: a ball of web, a spit of venom and a stone. All fly to the right, by
 * their middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import { ball, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around } from "./effect";

/** The size of every shot, and how it plays. */
const FLIGHT = {
	width: 26,
	height: 18,
	anchor: [17, 9],
	frames: 4,
	rate: 12,
	loops: true,
} as const;

/** The colors of silk. */
export const SILK: Palette = {
	o: "#5c5878",
	w: "#ffffff",
	s: "#d8dcf0",
	S: "#a0a4c8",
	d: "#e8ecff70",
};

/** The colors of venom. */
export const VENOM: Palette = {
	o: "#1c3820",
	w: "#f0ffc0",
	p: "#a8e848",
	P: "#58a838",
	Q: "#306830",
	d: "#58a83890",
	D: "#30683070",
};

/** The colors of stone, and of the dust it raises. */
export const STONE: Palette = {
	o: "#241c28",
	a: "#b8a898",
	b: "#807068",
	c: "#504448",
	w: "#ece0d0",
	d: "#b8a89890",
	D: "#80706860",
};

/** Every shot by its look. */
export const SHOTS = {
	web: animate(FLIGHT, SILK, (effect, frame) => {
		for (let side of [-1, 0, 1]) {
			let wave = Math.sin((frame / 4) * Math.PI * 2 + side) * 1.4;
			effect.mark(
				limb(
					[
						[-3, side * 2.4],
						[-9, side * 3 + wave],
						[-14, side * 2 - wave],
					],
					0.6,
					0.4,
					"s",
				),
			);
		}
		effect.draw(ball(0, 0, 4.4, 4.2, "wsS"));
		for (let turn of [0.1, 0.43, 0.77]) {
			let [x, y] = around(turn + frame / 4, 3.4);
			effect.mark(
				limb(
					[
						[-x, -y],
						[x, y],
					],
					0.4,
					0.4,
					"S",
				),
			);
		}
	}),
	venom: animate(FLIGHT, VENOM, (effect, frame) => {
		let swell = frame % 2 === 0 ? 0.4 : 0;
		effect.draw(
			limb(
				[
					[1, 0],
					[-5, 0],
					[-11, frame % 2 === 0 ? 1 : -1],
				],
				4 + swell,
				0.8,
				"pPQ",
			),
		);
		effect.mark(ball(1, -1.4, 1.5, 1, "w"));
		effect.draw(ball(-14 + frame, (frame % 3) - 1, 1.1, 1.1, "p"));
	}),
	stone: animate(FLIGHT, STONE, (effect, frame) => {
		let corners = [5.4, 4.4, 5.6, 4.6, 5.2, 4.2, 5.6].map((far, index) =>
			around((index + frame * 1.75) / 7, far),
		);
		effect.draw(flat(corners, "b"));
		effect.mark(ball(-1, -1.4, 3, 2.4, "a"), ball(1.6, 2.4, 2.4, 1.5, "c"));
		let [x, y] = around(frame / 4, 2.4);
		effect.mark(
			limb(
				[
					[x - 1.4, y],
					[x + 1, y + 1],
				],
				0.4,
				0.4,
				"o",
			),
		);
	}),
} as const satisfies Readonly<Record<string, Animation>>;
