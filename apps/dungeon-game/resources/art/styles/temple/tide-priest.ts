/**
 * The Tide Priest: a thin figure in a robe that ends in foam, under a miter as wide as a scallop, with a staff that
 * holds a crescent.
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

/** The miter: a scallop with its ribs, open like a fan over the brow. */
function drawMiter(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let isSide = view === "side";
	let foot: Point = [x - (isSide ? 1 : 0), y - 1];
	let [wide, tall] = isSide ? [44, 17] : [62, 17];
	let lean = isSide ? -14 : 0;
	let tips = Array.from({ length: 9 }, (_, index) =>
		reach(foot, lean + ((index - 4) / 4) * wide, tall - (index % 2) * 1.8),
	);
	figure.draw(flat([[foot[0] - 5, foot[1]], ...tips, [foot[0] + 5, foot[1]]], "d"));
	for (let index of [1, 3, 5, 7])
		figure.mark(
			limb([reach(foot, lean + ((index - 4) / 4) * wide, 5), tips[index]!], 0.5, 0.7, "e"),
		);
	figure.mark(limb(tips.slice(5), 0.7, 0.7, "f"));
}

/** The face: green skin under the miter, with gills at its sides. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { thrust, view } = moment;
	drawMiter(figure, [x, y], moment);
	figure.draw(ball(x, y + 1, 5.6, 5.4, view === "up" ? "S" : "sS"));
	let front = view === "side" ? 2.6 : 0;
	if (view !== "up") {
		drawEyes(figure, [x + front, y], moment, ["oo", "xo"], view === "side" ? 1 : 2);
		let mouth = thrust === 0 ? ["oo"] : [".oo.", "orro", ".oo."];
		figure.mark(pixels(mouth, Math.round(x - mouth[0]!.length / 2 + front), Math.round(y + 3)));
	}
	figure.draw(
		limb(
			[
				[x - 6, y - 2.6],
				[x, y - 3.6],
				[x + 6, y - 2.6],
			],
			1.3,
			1.3,
			"yY",
		),
	);
	if (view !== "up") figure.mark(ball(x + front, y - 3.4, 1.4, 1.4, "x"));
}

/** The staff, whose crescent opens upwards around a drop of water. */
function drawStaff(figure: Figure, hand: Point, angle: number, { thrust }: Moment): void {
	figure.draw(rod(hand, angle, -12, 11, 0.9, "yY"));
	let middle = reach(hand, angle, 16);
	let horns = [-130, -165, 180, 165, 130].map((turn) => reach(middle, angle + turn, 5));
	let ends = [-60, 60].map((turn) => reach(middle, angle + turn, 5.4));
	figure.draw(
		limb(
			[ends[0]!, reach(middle, angle - 95, 5), ...horns, reach(middle, angle + 95, 5), ends[1]!],
			1.1,
			1.1,
			"yY",
		),
	);
	let size = thrust < 0 ? 3 : 2.2;
	figure.draw(ball(middle[0], middle[1], size, size, "wuv"));
}

const BUILD: Biped = {
	x: 32,
	feet: 46,
	leg: { length: 9, width: 0, apart: 0, tones: "a", foot: "a" },
	torso: { width: 4.6, height: 5.4, tones: "abc" },
	arm: { length: 7.4, width: 1.7, tones: "abc", hand: "sS" },
	neck: 7.4,
	style: "cast",
	/** The robe opens to the floor and ends in foam. */
	clothes: (figure, [x, y], { frame, step, view }) => {
		let hem = y + 13;
		let sway = step * 1.4;
		figure.draw(
			flat(
				[
					[x - 4.4, y - 4],
					[x + 4.4, y - 4],
					[x + 5, y + 4],
					[x + 8.4 + sway, hem],
					[x - 8.4 + sway, hem],
					[x - 5, y + 4],
				],
				"b",
			),
			flat(
				[
					[x + 1.4, y - 4],
					[x + 4.4, y - 4],
					[x + 5, y + 4],
					[x + 8.4 + sway, hem],
					[x + 3.4 + sway, hem],
				],
				"c",
			),
			...[-7, -3.4, 0, 3.4, 7].map((across, index) =>
				ball(x + across + sway, hem + ((index + frame) % 2) * 0.8, 2.4, 1.8, "wu"),
			),
		);
		if (view === "up") return;
		let front = view === "side" ? 2 : 0;
		figure.mark(
			limb(
				[
					[x + front, y - 3],
					[x + front + sway * 0.5, hem - 3],
				],
				1.2,
				1.2,
				"y",
			),
			limb(
				[
					[x - 4 + front, y - 3],
					[x + front, y],
					[x + 3.4 + front, y - 3],
				],
				0.8,
				0.8,
				"y",
			),
		);
	},
	head: drawFace,
	held: drawStaff,
};

/** The Tide Priest. */
export const TIDE_PRIEST: StyleCreature = {
	head: 44,
	drawing: {
		width: 64,
		height: 60,
		feet: [32, 46],
		shadow: 1,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(64, 60), BUILD, moment),
		palettes: coatsOf({
			a: "#7898e8",
			b: "#4458b0",
			c: "#2c3474",
			d: "#ffc8b8",
			e: "#e07c80",
			f: "#a04460",
			s: "#a8e0b0",
			S: "#5c9c88",
			y: "#ffe088",
			Y: "#b88838",
			u: "#a8ecfc",
			v: "#48a0d8",
			r: "#802848",
			x: "#f8ff80",
		}),
	},
};
