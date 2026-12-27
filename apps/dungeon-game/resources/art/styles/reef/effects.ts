/**
 * What moves in the nest: the spines a Pufferfish lets go of, the trident of the Triton on its way, and the fumes
 * over the poisoned pools.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, scatter } from "../../spells/effect";

/** The colors of a spine. */
const SPINE: Palette = { o: "#281c34", w: "#ffffff", W: "#d8c8b0", b: "#f0b840", c: "#a86828" };

/** The colors of the trident and the drops it leaves. */
const TRIDENT: Palette = {
	o: "#1c1830",
	t: "#ffe08c",
	T: "#b87c38",
	w: "#ffffff",
	a: "#a4e4f8a0",
};

/** The colors of the fumes. */
const FUMES: Palette = { a: "#d0ff80a0", b: "#90e04870", w: "#f8ffc0d0" };

/** The effects of the nest. */
export const REEF_EFFECTS: StyleEffects = {
	/** A long spine with the root it left the skin with. */
	"reef/spine": animate(
		{ width: 22, height: 12, anchor: [13, 6], frames: 2, rate: 16, loops: true },
		SPINE,
		(effect, frame) => {
			effect.draw(
				limb(
					[
						[-7, 0],
						[7, 0],
					],
					2,
					0.5,
					"wW",
				),
				ball(-7, 0, 1.8, 2, "bc"),
			);
			effect.mark(ball(frame === 0 ? 0 : 3, -0.6, 1.4, 0.6, "w"));
		},
	),
	/** The trident by its middle, which the room turns as it flies. */
	"reef/trident": animate(
		{ width: 44, height: 44, anchor: [22, 22], frames: 2, rate: 16, loops: true },
		TRIDENT,
		(effect, frame) => {
			for (let turn of [0.4, 0.9]) {
				let shift = frame * 0.16;
				effect.mark(
					limb(
						[0, 0.12, 0.24].map((far): [number, number] => {
							let angle = (turn - far - shift) * Math.PI * 2;
							return [Math.cos(angle) * 16, Math.sin(angle) * 16];
						}),
						1.3,
						0.4,
						"a",
					),
				);
			}
			effect.draw(
				limb(
					[
						[-15, 0],
						[7, 0],
					],
					1,
					1,
					"tT",
				),
				limb(
					[
						[7, -5],
						[7, 5],
					],
					1,
					1,
					"tT",
				),
				...[-5, 0, 5].map((y) =>
					flat(
						[
							[7, y - 1.6],
							[y === 0 ? 18 : 15, y],
							[7, y + 1.6],
						],
						"w",
					),
				),
			);
		},
	),
	/** Fumes that rise from a tile of a pool. */
	"reef/fumes": animate(
		{ width: 20, height: 26, anchor: [10, 22], frames: 8, rate: 6, loops: true },
		FUMES,
		(effect, frame) => {
			for (let index = 0; index < 4; index++) {
				let up = (frame / 8 + index / 4) % 1;
				let x = scatter(index, 9) * 12 - 6 + Math.sin(up * 6 + index) * 1.6;
				let size = 2.4 * (1 - up) + 0.4;
				effect.mark(ball(x, 1 - up * 18, size, size, up > 0.5 ? "b" : "a"));
				if (up < 0.3) effect.mark(ball(x - 0.6, 0.4 - up * 18, 0.8, 0.8, "w"));
			}
		},
	),
};
