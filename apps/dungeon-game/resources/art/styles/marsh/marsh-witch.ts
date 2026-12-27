/**
 * The Marsh Witch: bent under the cauldron she carries on her back, with a long crooked hat and a ladle as tall as
 * herself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import { ball, Figure, flat, limb, reach, rod } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The cauldron on her back, with what boils over its rim. */
function drawCauldron(figure: Figure, [x, y]: Point, { frame, thrust, view }: Moment): void {
	let isSide = view === "side";
	let at: Point = [x - (isSide ? 9 : 0), y - (view === "up" ? 1 : 4)];
	let wide = isSide ? 7.4 : 10.4;
	figure.draw(ball(at[0], at[1], wide, 8, "kKn"));
	figure.draw(
		limb(
			[
				[at[0] - wide + 0.6, at[1] - 6],
				[at[0] + wide - 0.6, at[1] - 6],
			],
			1.6,
			1.6,
			"kK",
		),
	);
	let boil = thrust < 0 ? 1.6 : 0;
	for (let [index, across] of [-0.5, 0.1, 0.6].entries()) {
		let rise = (index + frame) % 2 === 0 ? 1.2 : 0;
		figure.draw(
			ball(
				at[0] + across * wide,
				at[1] - 7.6 - rise - boil,
				2.4 + boil * 0.4,
				2 + boil * 0.4,
				"gGH",
			),
		);
	}
}

/** Her head: a long nose and white hair under a hat whose point has fallen to one side. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, view } = moment;
	let isSide = view === "side";
	let front = isSide ? 2.6 : 0;
	for (let side of isSide ? [-1] : [-1, 1])
		figure.draw(
			limb(
				[
					[x + side * 5, y],
					[x + side * 6.4, y + 7],
				],
				2.2,
				1,
				"iI",
			),
		);
	figure.draw(ball(x, y + 0.6, 6, 5.4, view === "up" ? "iI" : "sS"));
	if (view !== "up") {
		drawEyes(figure, [x + front, y - 0.6], moment, ["oo", "xo"], isSide ? 1 : 2);
		let nose: Point[] = isSide
			? [
					[x + 5, y + 1],
					[x + 10, y + 3.6],
				]
			: [
					[x, y + 2.4],
					[x - 0.6, y + 5],
				];
		figure.draw(limb(nose, 1.3, 0.8, "sS"));
	}
	let fall = isHurt ? 4 : 0;
	figure.draw(
		flat(
			[
				[x - 6.4, y - 3],
				[x - 4.6, y - 11],
				[x - 9, y - 16 + fall],
				[x - 14, y - 12 + fall],
				[x - 8, y - 19 + fall],
				[x + 1, y - 17],
				[x + 6.4, y - 3],
			],
			"b",
		),
		flat(
			[
				[x - 6.4, y - 3],
				[x - 4.6, y - 11],
				[x - 3, y - 17],
				[x - 1, y - 17],
				[x - 2.4, y - 3],
			],
			"a",
		),
		flat(
			[
				[x + 2.6, y - 3],
				[x, y - 17],
				[x + 1, y - 17],
				[x + 6.4, y - 3],
			],
			"c",
		),
		limb(
			[
				[x - 6, y - 5],
				[x + 6, y - 5],
			],
			1.2,
			1.2,
			"e",
		),
	);
	figure.draw(
		limb(
			[
				[x - 11, y - 1.6],
				[x, y - 3.4],
				[x + 11, y - 1.6],
			],
			1.7,
			1.4,
			"abc",
		),
	);
}

/** Her body: a skirt of rags to the floor, bent forward. */
const BUILD: Biped = {
	x: 28,
	feet: 43,
	leg: { length: 5, width: 1.8, apart: 2.6, tones: "sS", foot: "K" },
	torso: { width: 6, height: 6, tones: "def" },
	arm: { length: 7.4, width: 1.7, tones: "def", hand: "sS" },
	neck: 6,
	style: "cast",
	back: drawCauldron,
	clothes: (figure, [x, y], { step, view }) => {
		figure.draw(
			flat(
				[
					[x - 5, y - 3],
					[x + 5, y - 3],
					[x + 8.4 + step, y + 8],
					[x + 5, y + 6.4],
					[x + 2, y + 9],
					[x - 2, y + 6.8],
					[x - 5, y + 9],
					[x - 8.4 + step, y + 7],
				],
				"e",
			),
		);
		if (view !== "up")
			figure.mark(
				limb(
					[
						[x - 5, y + 1],
						[x + 5, y + 1],
					],
					0.9,
					0.9,
					"g",
				),
			);
	},
	head: drawHead,
	held: (figure, hand, angle, { pose, thrust }) => {
		if (pose === "fall") return;
		figure.draw(rod(hand, angle, -11, 13, 1.1, "tT"));
		let bowl = reach(hand, angle, 14.6);
		figure.draw(ball(bowl[0], bowl[1], 3.4, 2.8, "tT"));
		figure.mark(ball(bowl[0], bowl[1] - 0.6, thrust < 0 ? 2.8 : 1.8, thrust < 0 ? 2.2 : 1.2, "gG"));
	},
};

/** The Marsh Witch. */
export const MARSH_WITCH: StyleCreature = {
	head: 36,
	thrown: { "witch-ladle": "marsh/brew" },
	drawing: {
		width: 56,
		height: 50,
		feet: [28, 43],
		shadow: 1.1,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(56, 50), BUILD, moment),
		palettes: coatsOf({
			a: "#a080c8",
			b: "#6c4c98",
			c: "#403064",
			d: "#8cac78",
			e: "#587c58",
			f: "#34503f",
			s: "#d8d8a0",
			S: "#94a070",
			i: "#f0f0e8",
			I: "#a8a8b0",
			k: "#8890a8",
			K: "#4c5068",
			n: "#2c2c40",
			g: "#e8ff80",
			G: "#90d840",
			H: "#48902c",
			t: "#d0a070",
			T: "#80583c",
			x: "#ff70c0",
		}),
	},
};
