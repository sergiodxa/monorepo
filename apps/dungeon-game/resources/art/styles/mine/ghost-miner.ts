/**
 * The Ghost Miner: a pale man with no legs and a long beard, whose lamp is the only thing in him still lit,
 * and the pick he swings over his head.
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

/** The pick: its handle, and the iron that curves to both sides of its end. */
function drawPick(figure: Figure, hand: Point, angle: number): void {
	figure.draw(rod(hand, angle, -4, 11, 0.9, "kK"));
	let head = reach(hand, angle, 11);
	let [one, other] = [reach(head, angle - 105, 7.5), reach(head, angle + 105, 7.5)];
	figure.draw(limb(curve([one, head, other]), 1.4, 1.2, "nmM"));
}

/** The head: a helmet with its lamp, hollow eyes, and a beard down to the chest. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	let way = view === "side" ? 2 : 0;
	figure.draw(ball(x, y, 6.4, 6, "abc"));
	if (view !== "up") {
		figure.draw(
			flat(
				[
					[x - 5 + way, y + 2],
					[x + 5 + way, y + 2],
					[x + 3 + way, y + 9],
					[x + way, y + 12],
					[x - 3 + way, y + 9],
				],
				"g",
			),
		);
		figure.mark(
			limb(
				[
					[x - 1 + way, y + 5],
					[x + way, y + 10],
				],
				0.6,
				0.5,
				"b",
			),
			pixels(["ooo"], Math.round(x - 1 + way), Math.round(y + 4)),
		);
		drawEyes(
			figure,
			[x + (view === "side" ? 3 : 0), y - 1],
			moment,
			["oo", "xo"],
			view === "side" ? 1 : 2,
		);
	}
	figure.draw(
		ball(x, y - 4.4, 7, 4.4, "def"),
		limb(
			[
				[x - 7.6, y - 2.2],
				[x + 7.6 + way, y - 2.2],
			],
			1.1,
			1.1,
			"de",
		),
	);
	if (view === "up") return;
	let lamp: Point = [x + (view === "side" ? 6 : 0), y - 5];
	figure.draw(ball(lamp[0], lamp[1], 2.4, 2.4, "yY"));
	figure.mark(ball(lamp[0] - 0.3, lamp[1] - 0.3, 1.3, 1.3, "w"));
}

const BUILD: Biped = {
	x: 32,
	feet: 40,
	leg: { length: 0, width: 0, apart: 0, tones: "a", foot: "a" },
	torso: { width: 6, height: 6, tones: "abc" },
	arm: { length: 8, width: 1.9, tones: "abc", hand: "ab" },
	neck: 7.2,
	style: "swing",
	back: (figure, [x, y], { frame, step, view }) => {
		let wave = (frame % 2 === 0 ? 1.4 : -1.4) + step;
		let way = view === "side" ? -1 : 1;
		figure.draw(
			limb(
				curve([
					[x, y],
					[x - way, y + 6],
					[x - way * (4 + wave * 0.4), y + 9.4],
					[x - way * (8 + wave), y + 9],
				]),
				5.4,
				0.8,
				"abc",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		for (let side of view === "side" ? [0] : [-1, 1])
			figure.mark(
				limb(
					[
						[x + side * 3, y - 5],
						[x + side * 2.4, y + 4],
					],
					0.8,
					0.8,
					"e",
				),
			);
		figure.mark(
			limb(
				[
					[x - 5, y + 3.4],
					[x + 5, y + 3.4],
				],
				0.9,
				0.9,
				"f",
			),
		);
	},
	head: drawFace,
	held: drawPick,
};

/** The Ghost Miner. */
export const GHOST_MINER: StyleCreature = {
	head: 34,
	drawing: {
		width: 64,
		height: 56,
		feet: [32, 45],
		shadow: 0.6,
		rest: "flat",
		draw: (moment) => drawBiped(new Figure(64, 56), BUILD, moment),
		palettes: coatsOf(
			{
				a: "#d8f4f0",
				b: "#8cbccc",
				c: "#547c9c",
				d: "#c8a468",
				e: "#8c6a48",
				f: "#584038",
				g: "#f0fcfc",
				y: "#ffe888",
				Y: "#e0a040",
				k: "#a88058",
				K: "#684830",
				n: "#e0e8f0",
				m: "#98a0b8",
				M: "#585c78",
				x: "#ffd860",
			},
			{ strong: { g: "#c0c8e0" } },
		),
	},
};
