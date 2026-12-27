/**
 * The Muki: the little lord of the mines of the Andes, with a wide helmet, pointed ears, a red poncho and a
 * charge always in his hand.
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
import { ball, Figure, flat, limb, pixels, rod } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The head: ears that stick out under a helmet too large for it, a short beard and a lamp. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, thrust, view } = moment;
	let droop = isHurt ? 3 : Math.min(0, thrust) * 2;
	let isSide = view === "side";
	let ear = (side: number): void => {
		figure.draw(
			flat(
				[
					[x + side * 4, y - 1],
					[x + side * 12, y - 3 + droop],
					[x + side * 5, y + 4],
				],
				side < 0 ? "S" : "s",
			),
		);
	};
	if (isSide) ear(-1);
	else for (let side of [-1, 1]) ear(side);
	figure.draw(ball(x, y + 0.5, 6.4, 5.6, "sS"));
	if (view !== "up") {
		let front = isSide ? 3 : 0;
		figure.draw(ball(x + front, y + 5, 4.6, 2.6, "gG"));
		figure.mark(pixels(["oooo", ".ww."], Math.round(x - 2 + front), Math.round(y + 3)));
		drawEyes(figure, [x + front, y - 1], moment, ["oo", "xo"], isSide ? 1 : 2);
		figure.draw(ball(x + front * 1.9, y + 1.8, 1.7, 1.5, "sS"));
	}
	figure.draw(
		ball(x, y - 4.6, 6.6, 5, "abc"),
		limb(
			[
				[x - 9, y - 2.4],
				[x + 9 + (isSide ? 2 : 0), y - 2.4],
			],
			1.4,
			1.4,
			"abc",
		),
	);
	if (view === "up") return;
	let lamp: Point = [x + (isSide ? 5.6 : 0), y - 5.6];
	figure.draw(ball(lamp[0], lamp[1], 2.2, 2.2, "yY"));
	figure.mark(ball(lamp[0] - 0.3, lamp[1] - 0.3, 1.1, 1.1, "w"));
}

const BUILD: Biped = {
	x: 24,
	feet: 35,
	leg: { length: 4, width: 2, apart: 2.8, tones: "kK", foot: "K" },
	torso: { width: 6, height: 4.8, tones: "def" },
	arm: { length: 6.4, width: 1.8, tones: "def", hand: "sS" },
	neck: 6.2,
	style: "swing",
	clothes: (figure, [x, y], { view }) => {
		figure.draw(
			flat(
				[
					[x - 5, y - 4],
					[x + 5, y - 4],
					[x + 7, y + 4],
					[x, y + 6],
					[x - 7, y + 4],
				],
				"e",
			),
		);
		for (let [index, down] of [1, 3].entries())
			figure.mark(
				limb(
					[
						[x - 5.6, y + down],
						[x, y + down + 1.6],
						[x + 5.6, y + down],
					],
					0.6,
					0.6,
					index === 0 ? "y" : "q",
				),
			);
		if (view !== "up") figure.mark(pixels(["yy"], x - 1, Math.round(y - 3)));
	},
	head: drawFace,
	held: (figure, hand, angle, { frame, pose, thrust }) => {
		if (thrust > 0 || pose === "fall") return;
		figure.draw(rod(hand, angle, 0, 6, 1.7, "rR"));
		figure.mark(rod(hand, angle, 7, 9.5, 0.6, "g"));
		if (thrust === 0) return;
		let spark = rod(hand, angle, 10, 10.2, frame === 1 ? 2 : 1.4, "y");
		figure.mark(spark, rod(hand, angle, 10, 10.2, 0.8, "w"));
	},
};

/** The Muki. */
export const MUKI: StyleCreature = {
	head: 26,
	thrown: { powder: "mine/powder" },
	drawing: {
		width: 48,
		height: 44,
		feet: [24, 35],
		shadow: 0.9,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(48, 44), BUILD, moment),
		palettes: coatsOf({
			a: "#fff0a0",
			b: "#e0a838",
			c: "#9c6428",
			d: "#f07058",
			e: "#c03840",
			f: "#742038",
			s: "#b8c8a0",
			S: "#78886c",
			g: "#f4ecdc",
			G: "#b8a898",
			k: "#8c6a50",
			K: "#54382c",
			y: "#ffe060",
			Y: "#c07c28",
			q: "#58c8b0",
			r: "#f06850",
			R: "#a02c30",
			x: "#30e8a0",
		}),
	},
};
