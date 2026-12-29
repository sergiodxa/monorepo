/**
 * The Bull Devotee: broad shoulders over bare legs, a mask of bronze with the horns of the Minotaur, a plate on the
 * chest, and an axe with two edges. When the plate breaks, the mask goes with it and a head shaved up to its knot is left.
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
import { ball, curve, Figure, flat, limb, pixels, reach, rod } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The axe: a long shaft, and an edge like a half moon on each side of its end. */
function drawLabrys(figure: Figure, hand: Point, angle: number): void {
	figure.draw(rod(hand, angle, -7, 15, 1, "kK"));
	let head = reach(hand, angle, 12);
	for (let side of [-1, 1]) {
		let out = (far: number, along: number): Point =>
			reach(reach(head, angle + 90 * side, far), angle, along);
		figure.draw(
			flat(
				[out(0.5, 1.6), out(5, 5.4), out(7, 2.4), out(7, -2.4), out(5, -5.4), out(0.5, -1.6)],
				"m",
			),
			flat(
				[
					out(4.6, 4.8),
					out(5, 5.4),
					out(7, 2.4),
					out(7, -2.4),
					out(5, -5.4),
					out(4.6, -4.8),
					out(5.6, 0),
				],
				"n",
			),
		);
	}
	figure.mark(ball(head[0], head[1], 1.3, 1.3, "M"));
}

/** The horns of the mask, that go out and up. */
function drawHorns(figure: Figure, [x, y]: Point, isSide: boolean): void {
	for (let side of isSide ? [0.6] : [-1, 1])
		figure.draw(
			limb(
				curve([
					[x + side * 4, y],
					[x + side * 9.4, y - 1],
					[x + side * 11, y - 5.4],
					[x + side * 9.4, y - 9],
				]),
				1.9,
				0.5,
				"hHk",
			),
		);
}

/** The head: the mask of the bull with fire behind its eyes, or the bare one of whoever wore it. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isBare, view } = moment;
	let isSide = view === "side";
	if (isBare) {
		let knot = x - (isSide ? 4 : 0);
		figure.draw(
			limb(
				[
					[knot, y - 4],
					[knot - 1, y - 8],
					[knot + 2, y - 10],
				],
				1.9,
				0.8,
				"kK",
			),
		);
		figure.draw(ball(x, y, 5.6, 5.8, "sSt"));
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x + (isSide ? 2 : -1), y - 5],
					[x + (isSide ? 2 : -1), y - 1],
				],
				0.6,
				0.6,
				"f",
			),
			pixels(["ooo"], Math.round(x + (isSide ? 2 : -1)), Math.round(y + 3)),
		);
		drawEyes(figure, [x + (isSide ? 3 : 0), y - 0.5], moment, ["oo", "xo"], isSide ? 1 : 2);
		return;
	}
	if (view !== "up" && !isSide) drawHorns(figure, [x, y - 3], false);
	figure.draw(ball(x, y - 0.6, 6.2, 6, "abc"));
	if (view === "up") {
		drawHorns(figure, [x, y - 3], false);
		figure.mark(
			limb(
				[
					[x - 5, y + 1],
					[x + 5, y + 1],
				],
				0.7,
				0.7,
				"f",
			),
		);
		return;
	}
	let way = isSide ? 3 : 0;
	figure.draw(
		limb(
			[
				[x + way, y + 1],
				[x + way * 2, y + 4.6],
			],
			4,
			3.2,
			"bbc",
		),
		ball(x + way * 2.3, y + 5.6, 3.7, 2.6, "abc"),
	);
	if (isSide) {
		figure.mark(
			limb(
				[
					[x - 4.6, y - 3],
					[x - 2, y + 5],
				],
				0.8,
				0.8,
				"f",
			),
		);
		drawHorns(figure, [x - 2, y - 3], true);
	}
	figure.mark(
		limb(
			[
				[x + way - (isSide ? 1 : 0), y - 5],
				[x + way * 1.3, y + 1],
			],
			0.9,
			0.6,
			"a",
		),
	);
	for (let side of isSide ? [0.4] : [-1, 1])
		figure.mark(ball(x + way + side * 3, y - 0.4, 2, 1.7, "f"));
	figure.mark(
		pixels(
			isSide ? ["o"] : ["o..o"],
			Math.round(x + way * 2.3 - (isSide ? -1 : 2)),
			Math.round(y + 5),
		),
	);
	drawEyes(figure, [x + (isSide ? 3 : 0), y - 1], moment, ["oo", "xx"], isSide ? 1 : 2.6);
}

/** Its measures. */
const BUILD: Biped = {
	x: 34,
	feet: 46,
	leg: { length: 9, width: 2.8, apart: 4, tones: "sSt", foot: "f" },
	torso: { width: 9, height: 8.4, tones: "sSt" },
	arm: { length: 9, width: 2.9, tones: "sSt", hand: "sS" },
	neck: 6.4,
	style: "swing",
	clothes: (figure, [x, y], { isBare, view }) => {
		let half = view === "side" ? 7 : 8.4;
		if (!isBare) {
			figure.draw(ball(x, y - 1, half, 6.4, "abc"));
			figure.mark(
				limb(
					[
						[x, y - 6],
						[x, y + 4],
					],
					0.6,
					0.6,
					"c",
				),
				ball(x - half * 0.45, y - 2.6, 1.7, 1.2, "a"),
			);
			for (let side of view === "side" ? [0] : [-1, 1])
				figure.draw(ball(x + side * 8, y - 6, 3.6, 3, "abc"));
		} else
			figure.mark(
				limb(
					[
						[x - 5, y - 5],
						[x + 5, y + 3],
					],
					0.9,
					0.9,
					"f",
				),
			);
		figure.draw(
			flat(
				[
					[x - half + 0.6, y + 4],
					[x + half - 0.6, y + 4],
					[x + half, y + 13],
					[x + half * 0.4, y + 11.4],
					[x, y + 14],
					[x - half * 0.4, y + 11.4],
					[x - half, y + 13],
				],
				"e",
			),
			limb(
				[
					[x - half + 1, y + 5],
					[x + half - 1, y + 5],
				],
				1.3,
				1.3,
				"df",
			),
		);
		figure.mark(
			...[-0.5, 0.5].map((share) =>
				limb(
					[
						[x + half * share, y + 7.4],
						[x + half * share * 1.1, y + 11],
					],
					0.5,
					0.5,
					"f",
				),
			),
		);
	},
	head: drawFace,
	held: drawLabrys,
};

/** The Bull Devotee. */
export const BULL_DEVOTEE: StyleCreature = {
	isBared: true,
	head: 40,
	drawing: {
		width: 68,
		height: 58,
		feet: [34, 46],
		shadow: 1.1,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(68, 58), BUILD, moment),
		palettes: coatsOf({
			a: "#f4c878",
			b: "#b87c3c",
			c: "#744628",
			d: "#e05848",
			e: "#a43440",
			f: "#602438",
			s: "#e4ac88",
			S: "#b47860",
			t: "#7c4c48",
			h: "#fff4d8",
			H: "#d4b890",
			k: "#90684c",
			K: "#584038",
			n: "#f0f4fc",
			m: "#a4a4bc",
			M: "#5c5870",
			x: "#ff7040",
		}),
	},
};
