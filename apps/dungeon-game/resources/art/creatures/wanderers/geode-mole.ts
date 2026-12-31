/**
 * The geode mole. Part of those who wander the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, flat, limb } from "../figure";

import { drawEye } from "./draw-eye";

/** A crystal that grows from a place, leaning to a side, lit on its left face. */
function drawCrystal(figure: Figure, [x, y]: Point, size: number, lean: number): void {
	let wide = size * 0.3 + 0.9;
	let tip: Point = [x + lean, y - size];
	figure.draw(
		flat([[x - wide, y + 1], [x - wide + lean * 0.6, y - size * 0.6], tip, [x, y + 1]], "d"),
		flat([[x, y + 1], tip, [x + wide + lean * 0.6, y - size * 0.55], [x + wide, y + 1]], "e"),
	);
}

/** A digging claw: a thick arm and three nails of crystal, toward a side. */
function drawClaw(figure: Figure, from: Point, to: Point, side: number): void {
	figure.draw(limb([from, to], 3.4, 3.8, "abc"));
	for (let nail of [-1, 0, 1]) {
		let base: Point = [to[0] + side * 2.4, to[1] + nail * 2.2];
		figure.draw(limb([base, [base[0] + side * 4, base[1] + 1.4 + nail * 0.5]], 1.2, 0.5, "de"));
	}
}

/** The mole from the side: its back split open, and the claws that go down first. */
function drawMoleSide(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust } = moment;
	let gather = Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let y = 28 + sink - (isHurt ? 1 : 0);
	let x = 25 + rush * 2 - gather * 2;
	drawClaw(figure, [x + 9, y + 6], [x + 16 + rush * 3 - step * 2, 37 - gather * 9 - rush * 3], 1);
	figure.draw(
		limb(
			[
				[x - 14, y + 6],
				[x - 20, y + 3 - step],
			],
			2,
			0.8,
			"bc",
		),
		ball(x - 9, 39, 4.6, 2.6, "bc"),
		ball(x, y, 17, 12.5, "abc"),
	);
	let open: Point = [x - 4, y - 7];
	figure.mark(ball(open[0], open[1] + 1, 11, 5, "F"), ball(open[0], open[1] + 2, 9, 3.4, "f"));
	let grow = 1 + gather * 0.35;
	drawCrystal(figure, [open[0] - 7, open[1] + 3], 7 * grow, -2.5);
	drawCrystal(figure, [open[0] + 6, open[1] + 3], 8 * grow, 2.5);
	drawCrystal(figure, [open[0] - 1, open[1] + 4], 11 * grow, 0);
	let nose: Point = [x + 23 + rush * 2, y + 4 - gather * 6 + rush];
	figure.head([x + 11, y + 3], () => {
		figure.draw(
			ball(x + 13, y + 2 - gather * 3, 7.4, 7, "abc"),
			limb([[x + 14, y + 3 - gather * 3], nose], 5, 2.4, "abc"),
		);
		figure.draw(ball(nose[0] + 1, nose[1], 2.4, 2.4, "de"));
		drawEye(figure, [x + 15, y - gather * 3], moment);
	});
	drawClaw(figure, [x + 5, y + 7], [x + 11 + rush * 6 + step * 2, 38 - gather * 11 - rush], 1);
}

/** The mole from the front, or from behind with its whole back open. */
function drawMoleFront(figure: Figure, moment: Moment): void {
	let { sink, step, thrust, view } = moment;
	let gather = Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let isUp = view === "up";
	let [x, y]: Point = [28, 27 + sink];
	figure.draw(ball(x - 9, 39, 4, 2.6, "bc"), ball(x + 9, 39, 4, 2.6, "bc"));
	figure.draw(ball(x, y, 15.5, 13, "abc"));
	let grow = 1 + gather * 0.35;
	let open: Point = [x, y - (isUp ? 4 : 9)];
	figure.mark(ball(open[0], open[1], 10, isUp ? 7 : 3.6, "F"));
	drawCrystal(figure, [x - 6, open[1] + 2], 7 * grow, -2.5);
	drawCrystal(figure, [x + 6, open[1] + 2], 7 * grow, 2.5);
	drawCrystal(figure, [x, open[1] + 3], 10 * grow, 0);
	for (let side of [-1, 1]) {
		let hand: Point = [
			x + side * (17 - rush * 7),
			35 - gather * 14 + rush * 3 + step * side * 1.5 - (isUp ? rush * 12 : 0),
		];
		drawClaw(figure, [x + side * 12, y + 4], hand, side);
	}
	if (isUp) {
		figure.draw(
			limb(
				[
					[x, y + 11],
					[x + step * 2, y + 16],
				],
				1.8,
				0.8,
				"bc",
			),
		);
		figure.head([x, y - 8], () => figure.mark(ball(x, y + 2, 4, 2, "e")));
		return;
	}
	figure.head([x, y + 6], () => {
		let face = y + 3 - gather * 4 + rush * 2;
		figure.draw(ball(x, face, 7.6, 7, "abc"), ball(x, face + 4, 4.4, 4, "ab"));
		figure.draw(ball(x, face + 5, 2.4, 2.2, "de"));
		drawEye(figure, [x - 4, face - 1], moment);
		drawEye(figure, [x + 4, face - 1], moment);
	});
}

/** The geode mole. */
export const geodeMole: CreatureDrawing = {
	width: 56,
	height: 44,
	feet: [28, 41],
	shadow: 1.7,
	rest: "flat",
	draw: (moment) => {
		let figure = new Figure(56, 44);
		if (moment.view === "side") drawMoleSide(figure, moment);
		else drawMoleFront(figure, moment);
		return figure;
	},
	palettes: coatsOf({
		a: "#a89c94",
		b: "#746a70",
		c: "#463e4c",
		d: "#e8b8ff",
		e: "#a45ce0",
		f: "#5c2c90",
		F: "#2e1a48",
		x: "#ffe070",
	}),
};
