/**
 * The small signs that give away who waits hidden, for a player who looks: eyes that open in the grass
 * with a thread that shakes, and a shadow with bubbles under the water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, curve, limb, pixels } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, ring } from "./effect";

/** The colors of the grass, the thread and the eyes. */
const GRASS: Palette = {
	o: "#12241c",
	a: "#5c9c40",
	b: "#38703c",
	c: "#204830",
	w: "#f0f4ff",
	W: "#f0f4ff80",
	x: "#ff5050",
	X: "#ffb0a0",
};

/** The colors of the water and what moves under it. */
const WATER: Palette = {
	o: "#1c3c60",
	w: "#f0fcff",
	u: "#b8ecffc0",
	v: "#78c8e8a0",
	s: "#10284890",
	S: "#10284858",
};

/** A tuft of grass with something in it. The eyes stay shut for most of it and open for a moment. */
const spider = animate(
	{ width: 26, height: 30, anchor: [13, 26], frames: 8, rate: 4, loops: true },
	GRASS,
	(effect, frame) => {
		let shakes = frame === 5 || frame === 7 ? 1 : 0;
		effect.mark(
			limb(
				curve([
					[5, -25],
					[4 + shakes, -14],
					[5 - shakes, -5],
				]),
				0.4,
				0.4,
				"W",
			),
			ball(4 + shakes, -14, 0.6, 0.6, "w"),
		);
		let blades = [-9, -6.5, -4, -1.5, 1, 3.5, 6, 8.5];
		for (let [index, x] of blades.entries()) {
			let tall = [7, 10, 12, 10, 13, 11, 9, 6][index]!;
			let lean = (x / 9) * 3 + (shakes === 1 && index % 2 === 0 ? 1 : 0);
			effect.draw(
				limb(
					[
						[x, 1],
						[x + lean * 0.4, 1 - tall * 0.6],
						[x + lean, 1 - tall],
					],
					1.7,
					0.4,
					index % 2 === 0 ? "ab" : "bc",
				),
			);
		}
		effect.mark(ball(0, -2.6, 7, 3.4, "o"));
		for (let [index, x] of [-7, -3.6, 0.4, 4, 7.4].entries())
			effect.mark(
				limb(
					[
						[x, 1.4],
						[x + (index - 2) * 0.3, -2.4 - (index % 2)],
					],
					1.2,
					0.4,
					index % 2 === 0 ? "a" : "b",
				),
			);
		if (frame < 3 || frame === 4) return;
		effect.mark(pixels(["xx"], -3, -5), pixels(["xx"], 2, -5));
		if (frame !== 3)
			effect.mark(
				ball(-2, -4.4, 1, 1, "x"),
				ball(2.4, -4.4, 1, 1, "x"),
				ball(-4.6, -5, 0.5, 0.5, "X"),
				ball(4.8, -5, 0.5, 0.5, "X"),
			);
	},
);

/** A long shadow that turns under the water, with bubbles and rings over it. */
const eel = animate(
	{ width: 40, height: 26, anchor: [20, 14], frames: 8, rate: 5, loops: true },
	WATER,
	(effect, frame) => {
		let turn = (frame / 8) * Math.PI * 2;
		let spine = Array.from({ length: 6 }, (_, index): Point => {
			let along = index / 5;
			return [-13 + along * 26, Math.sin(turn + along * 5) * 3.2];
		});
		effect.mark(limb(curve(spine), 2, 4.4, "S"), limb(curve(spine), 1, 3, "s"));
		let grown = 4 + (frame % 4) * 2.4;
		effect.mark(
			ring(grown, 0.8, frame % 4 < 2 ? "u" : "v", 0.5),
			ring(Math.max(1, grown - 4), 0.8, "v", 0.5),
		);
		for (let index = 0; index < 3; index++) {
			let share = (frame / 8 + index * 0.36) % 1;
			let x = 4 + index * 3.4;
			if (share < 0.75) effect.draw(ball(x, -share * 5, 0.8 + share * 1.3, 0.8 + share * 1.3, "u"));
			else effect.mark(ball(x - 2, -5, 0.5, 0.5, "w"), ball(x + 2, -5, 0.5, 0.5, "w"));
		}
	},
);

/** The sign of each species that waits hidden, by the place it waits on. */
export const HIDING_SIGNS: Readonly<Record<"spider" | "eel", Animation>> = { spider, eel };
