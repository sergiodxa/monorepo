/**
 * What moves in the temple: the water that pours from the floodgate, the bandage of the Mummy, and the picture on
 * the floor that is the Mosaic Guard before it rises.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, scatter } from "../../spells/effect";

/** The colors of water that falls. */
const WATER: Palette = {
	o: "#123454",
	w: "#f0fcff",
	a: "#a4e4f8e0",
	b: "#58b0e0d0",
	c: "#2c74b0c0",
};

/** The colors of a bandage. */
const LINEN: Palette = { o: "#2c2028", a: "#f8f0d4", b: "#d4c094", c: "#94785c" };

/** The colors of the picture: its frame, its ground, and those of the guard it is of. */
const STONES: Palette = {
	o: "#241820",
	g: "#d8c49c",
	G: "#b89c74",
	y: "#e0a848",
	a: "#6cb8b0",
	b: "#347880",
	r: "#c84c44",
	h: "#1c1420",
	x: "#ffe070",
	w: "#f8f0dc",
};

/** The guard as the floor shows it, one letter for each small stone; an h is one that is missing. */
const PICTURE = [
	"yyyyyyyyyy",
	"yggrrrrggy",
	"ygrgaaghgy",
	"wggbxbxggy",
	"wghaaaaggy",
	"wgaabhargy",
	"yaabaarrry",
	"wgghbagrgy",
	"wggaahaggy",
	"hggbghbggy",
	"yyyyyyhyyy",
] as const;

/** The stones of the picture, three pixels each with the joint between them. */
function picture(isLit: boolean): Shape {
	return (x, y) => {
		let [across, down] = [Math.floor(x + 15), Math.floor(y + 24)];
		let key = PICTURE[Math.floor(down / 3)]?.[Math.floor(across / 3)];
		if (across < 0 || key === undefined) return null;
		if (across % 3 === 2 || down % 3 === 2) return "o";
		if (key === "x" && !isLit) return "b";
		return key === "g" && (across * 5 + down * 3) % 7 < 2 ? "G" : key;
	};
}

/** The effects of the temple. */
export const TEMPLE_EFFECTS: StyleEffects = {
	/** The water that comes out under the raised gate, from its lintel to its foot. */
	"temple/pour": animate(
		{ width: 48, height: 40, anchor: [24, 26], frames: 4, rate: 12, loops: true },
		WATER,
		(effect, frame) => {
			effect.mark(
				flat(
					[
						[-10, -17],
						[10, -17],
						[13, 2],
						[-13, 2],
					],
					"b",
				),
			);
			for (let index = 0; index < 9; index++) {
				let x = -10 + index * 2.5;
				let from = -17 + ((frame * 5 + scatter(index, 7) * 20) % 20);
				let to = Math.min(3, from + 7);
				effect.mark(
					limb(
						[
							[x, from],
							[x * 1.2, to],
						],
						0.9,
						0.6,
						index % 3 === 0 ? "w" : "a",
					),
				);
			}
			for (let index = 0; index < 8; index++) {
				let up = (scatter(index, 8) * 4 + frame) % 4;
				effect.mark(ball(-15 + index * 4.2, 3 - up * 1.2, 3 - up * 0.4, 2.2 - up * 0.3, "wa"));
			}
		},
	),
	/** Drips from the shut gate while the water pushes behind it. */
	"temple/leak": animate(
		{ width: 40, height: 40, anchor: [20, 26], frames: 6, rate: 12, loops: true },
		WATER,
		(effect, frame) => {
			for (let index = 0; index < 5; index++) {
				let x = -9 + index * 4.6;
				let fall = ((frame + index * 2.3) % 6) / 6;
				effect.mark(
					limb(
						[
							[x, -15 + fall * 14],
							[x, -11 + fall * 14],
						],
						0.6,
						0.9,
						"w",
					),
				);
				if (fall > 0.7) effect.mark(ball(x, 2, 2.4, 1.2, "a"));
			}
		},
	),
	/** A ribbon of linen that flies in waves, with its two torn ends ahead, open to close around somebody. */
	"temple/bandage": animate(
		{ width: 44, height: 24, anchor: [30, 12], frames: 4, rate: 14, loops: true },
		LINEN,
		(effect, frame) => {
			let wave = (at: number) => Math.sin(at * 0.42 + (frame / 4) * Math.PI * 2) * 4.4;
			let along = Array.from({ length: 14 }, (_, index): [number, number] => [
				-26 + index * 2,
				wave(-26 + index * 2),
			]);
			let [endX, endY] = along.at(-1)!;
			effect.draw(
				limb(along, 1.2, 1.5, "abc"),
				...[-1, 1].map((side) =>
					limb(
						[
							[endX, endY],
							[endX + 4, endY * 0.5 + side * 4.4],
							[endX + 9, endY * 0.3 + side * 4],
						],
						1.3,
						0.6,
						"ab",
					),
				),
			);
			for (let [x, y] of along.filter((_, index) => index % 3 === 1))
				effect.mark(
					limb(
						[
							[x, y - 1.6],
							[x - 1, y + 1.6],
						],
						0.4,
						0.4,
						"c",
					),
				);
		},
	),
	/** The picture on the floor, with holes where stones are missing and eyes that light up now and then. */
	"temple/picture": animate(
		{ width: 34, height: 38, anchor: [17, 28], frames: 8, rate: 3, loops: true },
		STONES,
		(effect, frame) => effect.mark(picture(frame > 5)),
	),
};
