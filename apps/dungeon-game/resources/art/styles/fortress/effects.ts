/**
 * What the Orc Fortress shows besides its tiles: its braziers standing and toppled, the embers that fly out of them and the
 * fire they leave, the stone of the cyclops, and the stars around its head once its eye is shut.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, around, flame, scatter } from "../../spells/effect";

import { COMMON_CYCLOPS_EFFECTS } from "./common-cyclops-effects";

/** The colors of iron, coal and fire. */
const IRON: Palette = {
	o: "#1c1014",
	w: "#fff8d0",
	y: "#ffd048",
	r: "#f47c2c",
	R: "#b83028",
	a: "#a8a4ac",
	b: "#6c6874",
	c: "#403c48",
	k: "#2c1c20",
};

/** The way a toppled brazier lies, by the end of its name. */
const FALLS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] } as const;

/** A brazier on its side, with its mouth to where the blow sent it. */
function drawFallen(way: keyof typeof FALLS) {
	let [across, down] = FALLS[way];
	return animate(
		{ width: 48, height: 40, anchor: [24, 24], frames: 1, rate: 1, loops: true },
		IRON,
		(effect) => {
			let mouth = [across * 8, down * 6 - 3] as const;
			let feet = [-across * 13, -down * 10 + 1] as const;
			for (let side of [-1, 0, 1])
				effect.draw(
					limb(
						[
							[-across * 2, -down * 2 - 2],
							[feet[0] + down * side * 6, feet[1] + across * side * 5],
						],
						1.5,
						1.1,
						"bc",
					),
				);
			effect.draw(ball(0, -3, 8, 7, "abc"));
			effect.draw(ball(...mouth, across === 0 ? 7 : 3.4, across === 0 ? 3 : 6, "k"));
			effect.mark(ball(mouth[0], mouth[1] + 1, 1.6, 1.4, "R"));
		},
	);
}

/** The effects. */
export const FORTRESS_EFFECTS: StyleEffects = {
	...COMMON_CYCLOPS_EFFECTS,
	/** A bowl of coals on three iron legs, burning. */
	"fortress/brazier": animate(
		{ width: 36, height: 60, anchor: [18, 52], frames: 4, rate: 8, loops: true },
		IRON,
		(effect, frame) => {
			for (let side of [-1, 1])
				effect.draw(
					limb(
						[
							[side * 6, -17],
							[side * 4, -9],
							[side * 9, 0],
						],
						1.7,
						1.5,
						"bc",
					),
				);
			effect.draw(
				limb(
					[
						[0, -16],
						[0, 3],
					],
					1.7,
					1.5,
					"ab",
				),
			);
			let lean = [-2, 1, 3, -1][frame]!;
			effect.draw(...flame([-5, -22], 5, lean, ["R", "r", "y", "y"]));
			effect.draw(...flame([5, -22], 4.6 + (frame % 2), -lean, ["R", "r", "y", "y"]));
			effect.draw(...flame([0, -21], 7 + (frame % 2) * 0.8, lean, ["R", "r", "y", "w"]));
			effect.draw(
				flat(
					[
						[-13, -23],
						[13, -23],
						[9, -14],
						[-9, -14],
					],
					"b",
				),
			);
			effect.mark(
				limb(
					[
						[-12, -22],
						[12, -22],
					],
					1,
					1,
					"a",
				),
				ball(5, -17, 4, 2, "c"),
			);
		},
	),
	"fortress/brazier-up": drawFallen("up"),
	"fortress/brazier-right": drawFallen("right"),
	"fortress/brazier-down": drawFallen("down"),
	"fortress/brazier-left": drawFallen("left"),
	/** A coal in the air. */
	"fortress/ember": animate(
		{ width: 16, height: 16, anchor: [8, 8], frames: 2, rate: 12, loops: true },
		IRON,
		(effect, frame) => {
			effect.draw(ball(0, 0, 4, 3.6, "yrR"));
			effect.mark(ball(-1 + frame, -1, 1.4, 1.2, "w"));
		},
	),
	/** The coals of a patch as they catch fire and die. */
	"fortress/embers": animate(
		{ width: 64, height: 56, anchor: [32, 40], frames: 6, rate: 12, loops: false },
		IRON,
		(effect, frame) => {
			let force = [0.7, 1, 0.95, 0.75, 0.5, 0.25][frame]!;
			for (let index = 0; index < 6; index++) {
				let [x, y] = around(index / 6 + 0.04, 9 + scatter(index, 41) * 9, 0.6);
				effect.draw(
					...flame([x, y], (4 + scatter(index, 42) * 3) * force, (frame % 2) * 3 - 1.5, [
						"R",
						"r",
						"y",
						"w",
					]),
				);
			}
			effect.draw(...flame([0, 3], 9 * force, 1.5 - (frame % 2) * 3, ["R", "r", "y", "w"]));
		},
	),
	/** Three stars that go around a head that cannot see. */
	"fortress/dizzy": animate(
		{ width: 44, height: 20, anchor: [22, 10], frames: 6, rate: 9, loops: true },
		IRON,
		(effect, frame) => {
			for (let star of [0, 1, 2]) {
				let [x, y] = around((star + frame / 6) / 3, 15, 0.32);
				effect.draw(
					flat(
						[
							[x, y - 3.4],
							[x + 3, y],
							[x, y + 3.4],
							[x - 3, y],
						],
						y > 0 ? "w" : "y",
					),
				);
			}
		},
	),
};
