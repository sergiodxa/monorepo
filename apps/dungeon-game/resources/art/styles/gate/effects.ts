/**
 * What the Gate of Demons shows besides its tiles: the column of fire of a glyph, and the flames of the ring a greater
 * demon opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, limb } from "../../creatures/figure";
import { animate, around, flame, scatter } from "../../spells/effect";

/** The colors of the fire of the Gate, redder than any other. */
const HELL: Palette = {
	o: "#3c0818",
	w: "#fff4d8",
	y: "#ffb858",
	r: "#ff5040",
	R: "#b81c38",
	k: "#581028",
};

/** The effects. */
export const GATE_EFFECTS: StyleEffects = {
	/** A column of fire that shoots up from the floor, stands and thins out. */
	"gate/column": animate(
		{ width: 60, height: 96, anchor: [30, 82], frames: 7, rate: 12, loops: false },
		HELL,
		(effect, frame) => {
			let wide = [9, 13, 14, 13, 11, 7, 3][frame]!;
			let tall = [30, 62, 72, 74, 70, 60, 40][frame]!;
			effect.draw(ball(0, 0, wide + 6, 6, "rRk"));
			let sway = (y: number) => Math.sin(y * 0.11 + frame * 1.7) * 2.4;
			let line = [0, 0.33, 0.66, 1].map((share) => [sway(share * tall), -share * tall] as const);
			effect.draw(limb(line, wide, wide * 0.45, "R"));
			effect.mark(
				limb(line, wide * 0.78, wide * 0.3, "r"),
				limb(line.slice(0, 3), wide * 0.5, wide * 0.24, "y"),
				limb(line.slice(0, 3), wide * 0.24, wide * 0.1, "w"),
			);
			for (let index = 0; index < 6; index++) {
				let [x, y] = around(index / 6 + frame * 0.05, wide + 5, 0.4);
				effect.draw(...flame([x, y], 3 + (wide / 14) * 2, 0, ["R", "r", "y", "w"]));
			}
			for (let spark = 0; spark < 6; spark++) {
				let up = ((scatter(spark, 51) + frame * 0.16) % 1) * tall;
				let side = spark % 2 === 0 ? 1 : -1;
				effect.draw(ball(side * (wide + 3 + scatter(spark, 52) * 5), -up, 1.4, 1.6, "y"));
			}
		},
	),
	/** A ring of low flames around whoever opens it. */
	"gate/ring": animate(
		{ width: 128, height: 100, anchor: [64, 58], frames: 4, rate: 9, loops: true },
		HELL,
		(effect, frame) => {
			let flames = Array.from({ length: 14 }, (_, index) => around((index + 0.5) / 14, 48, 0.62));
			flames.sort((one, other) => one[1] - other[1]);
			for (let [index, [x, y]] of flames.entries()) {
				let size = 5 + ((index + frame) % 3) * 1.3;
				effect.draw(...flame([x, y], size, ((index + frame) % 2) * 4 - 2, ["R", "r", "y", "w"]));
			}
		},
	),
};
