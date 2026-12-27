/**
 * The Berserker: broad shoulders under the skin of a wolf, whose head is the hood, with red paint on the arms and an
 * axe with two edges. The ears and the axe tell them from everybody else in the cold.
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
import { ball, Figure, flat, limb, pixels, reach, rod } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The axe: a long handle and two wide edges. */
function drawAxe(figure: Figure, hand: Point, angle: number): void {
	figure.draw(rod(hand, angle, -5, 13, 0.9, "kK"));
	let head = reach(hand, angle, 10);
	for (let side of [-1, 1]) {
		let out = (far: number, along: number): Point =>
			reach(reach(head, angle, along), angle + 90, far * side);
		figure.draw(
			flat([out(0.5, -1.6), out(6, -5.4), out(7.4, 0), out(6, 5.4), out(0.5, 1.6)], "m"),
			flat([out(4.6, -4), out(6, -5.4), out(7.4, 0), out(6, 5.4), out(4.6, 4), out(5.6, 0)], "n"),
		);
	}
}

/** The head: a bearded face under the jaws of the wolf, whose ears stand over everything. */
function drawHood(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	let isSide = view === "side";
	let way = isSide ? 2 : 0;
	for (let side of isSide ? [-0.4, 0.5] : [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 1.4 - (isSide ? 2.4 : 0), y - 5],
					[x + side * 6.4, y - 14.5],
					[x + side * 7.4 + (isSide ? 2.4 : 0), y - 2],
				],
				side < 0 ? "a" : "b",
			),
		);
	if (view === "up") {
		figure.draw(ball(x, y - 1, 7.6, 7.4, "abc"));
		figure.mark(
			limb(
				[
					[x, y - 7],
					[x, y + 5],
				],
				0.9,
				0.7,
				"c",
			),
		);
		return;
	}
	figure.draw(ball(x - (isSide ? 1 : 0), y - 0.6, 7.8, 7.2, "abc"));
	figure.draw(ball(x + way, y + 2, 5.2, 4.6, "sS"));
	drawEyes(figure, [x + (isSide ? 3 : 0), y], moment, ["oo", "xo"], 1.6);
	figure.draw(
		flat(
			[
				[x - 5 + way, y + 4],
				[x + 5 + way, y + 4],
				[x + 3 + way, y + 9],
				[x + way, y + 11],
				[x - 3 + way, y + 9],
			],
			"g",
		),
	);
	figure.mark(
		limb(
			[
				[x + way + 1, y + 5],
				[x + way + 1, y + 9],
			],
			0.7,
			0.6,
			"G",
		),
	);
	let snout: Point = isSide ? [x + 6, y - 4] : [x, y - 4.4];
	figure.draw(ball(snout[0], snout[1], isSide ? 5 : 4.4, 2.8, "abc"));
	figure.mark(pixels(["oo"], Math.round(snout[0] + (isSide ? 2 : -1)), Math.round(snout[1] - 1)));
	let teeth = isSide ? ["w.w.w"] : ["w.w..w.w"];
	figure.mark(pixels(teeth, Math.round(snout[0] - (isSide ? 1 : 4)), Math.round(snout[1] + 2)));
}

const BUILD: Biped = {
	x: 32,
	feet: 45,
	leg: { length: 7, width: 2.5, apart: 3.8, tones: "ef", foot: "bc" },
	torso: { width: 7.4, height: 6, tones: "sS" },
	arm: { length: 9, width: 2.3, tones: "sS", hand: "sS" },
	shoulders: 7.8,
	neck: 7.8,
	style: "swing",
	back: (figure, [x, y], { frame, step, view }) => {
		let way = view === "side" ? -3 : 0;
		let sway = step + (frame % 2);
		figure.draw(
			flat(
				[
					[x + way - 8, y - 6],
					[x + way + 8, y - 6],
					[x + way * 1.5 + 9 + sway, y + 6],
					[x + way * 1.5 + 5, y + 5],
					[x + way * 1.5 + 2 + sway, y + 10],
					[x + way * 1.5 - 2, y + 7],
					[x + way * 1.5 - 5 + sway, y + 10],
					[x + way * 1.5 - 9, y + 5],
				],
				"b",
			),
			flat(
				[
					[x + way + 2, y - 6],
					[x + way + 8, y - 6],
					[x + way * 1.5 + 9 + sway, y + 6],
					[x + way * 1.5 + 5, y + 5],
				],
				"c",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		if (view !== "up") {
			figure.mark(
				limb(
					[
						[x - 5, y - 3],
						[x + 4, y + 3],
					],
					1,
					1,
					"f",
				),
				limb(
					[
						[x - 4, y + 1],
						[x - 1, y + 2],
					],
					0.6,
					0.6,
					"r",
				),
				limb(
					[
						[x + 2, y - 2],
						[x + 5, y - 1],
					],
					0.6,
					0.6,
					"r",
				),
			);
		}
		figure.draw(
			flat(
				[
					[x - 7, y + 3],
					[x + 7, y + 3],
					[x + 6, y + 8],
					[x + 2, y + 6],
					[x, y + 9],
					[x - 3, y + 6],
					[x - 6, y + 8],
				],
				"e",
			),
		);
		figure.mark(
			limb(
				[
					[x - 6, y + 4],
					[x + 6, y + 4],
				],
				0.9,
				0.9,
				"d",
			),
		);
		for (let side of view === "side" ? [0] : [-1, 1])
			figure.draw(ball(x + side * 8, y - 4.6, 4.4, 3.2, "abc"));
	},
	head: drawHood,
	held: drawAxe,
};

/** The Berserker. */
export const BERSERKER: StyleCreature = {
	head: 39,
	drawing: {
		width: 64,
		height: 52,
		feet: [32, 45],
		shadow: 1.1,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(64, 52), BUILD, moment),
		palettes: coatsOf(
			{
				a: "#b8a898",
				b: "#7c6c68",
				c: "#4a3e48",
				d: "#e8b858",
				e: "#8c4438",
				f: "#5c2830",
				s: "#f0b898",
				S: "#b87468",
				g: "#e88c48",
				G: "#a85430",
				r: "#d82838",
				k: "#8c6848",
				K: "#583c38",
				n: "#f0f8ff",
				m: "#8898b8",
				x: "#fff0a0",
			},
			{ strong: { g: "#e0e4f0", G: "#98a0b8" } },
		),
	},
};
