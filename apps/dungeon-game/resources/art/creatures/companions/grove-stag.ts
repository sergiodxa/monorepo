/**
 * The white stag nature calls. Part of the beasts of the grove.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { Figure, ball, curve, limb, pixels } from "../figure";

import { coatOf } from "./coat-of";
import { drawGarland } from "./draw-garland";

/** An antler of gold from its root, with three points and a new leaf. */
function drawAntler(figure: Figure, [x, y]: Point, side: number, lean: number): void {
	let bend: Point = [x + side * 4 + lean * 3, y - 5 + lean * 2];
	let top: Point = [x + side * 6.4 + lean * 6, y - 11.4 + lean * 4];
	figure.draw(
		limb([[x, y], bend, top], 1.2, 0.8, "yY"),
		limb([bend, [bend[0] + side * 4.4 + lean * 3, bend[1] - 2.4]], 0.9, 0.6, "yY"),
		limb(
			[
				[x + side * 1.6, y - 2.4],
				[x + side * 0.4 + lean * 4, y - 7],
			],
			0.8,
			0.6,
			"yY",
		),
	);
	figure.draw(ball(top[0] - side * 2, top[1] + 3.4, 1.6, 1.2, "gG"));
}

/** The head of the stag, narrow and calm, under its antlers. */
function drawStagHead(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, thrust, view }: Moment,
): void {
	let isShut = isHurt || isTired;
	let lean = view === "side" ? Math.max(0, thrust) : 0;
	let antlers = () => {
		if (view === "side") {
			drawAntler(figure, [x - 1, y - 3], -0.5, lean);
			drawAntler(figure, [x + 1, y - 3], 0.7, lean);
		} else for (let side of [-1, 1]) drawAntler(figure, [x + side * 2, y - 3.6], side, 0);
	};
	figure.head([x, y + 3], () => {
		antlers();
		if (view === "side") {
			figure.draw(
				limb(
					[
						[x - 2, y - 1.4],
						[x - 6, y - 2.6],
					],
					1.5,
					0.7,
					"bc",
				),
			);
			figure.draw(
				limb(
					[
						[x, y],
						[x + 6 - lean * 1.5, y + 3 + lean * 2.4],
					],
					4,
					2.2,
					"abc",
				),
			);
			figure.mark(pixels(["n"], Math.round(x + 7 - lean * 1.5), Math.round(y + 2 + lean * 2.4)));
			figure.mark(pixels(isShut ? ["oo"] : ["ox", "ox"], Math.round(x), Math.round(y - 1)));
			return;
		}
		for (let side of [-1, 1])
			figure.draw(
				limb(
					[
						[x + side * 3, y - 1],
						[x + side * 8, y - 2.4],
					],
					1.7,
					0.8,
					"bc",
				),
			);
		figure.draw(ball(x, y, 4.6, 4.8, "abc"));
		if (view === "up") return;
		figure.draw(
			limb(
				[
					[x, y + 1],
					[x, y + 5.4],
				],
				3.2,
				2.1,
				"ab",
			),
		);
		figure.mark(pixels(["nn"], Math.round(x - 1), Math.round(y + 5)));
		figure.mark(pixels(isShut ? ["oo"] : ["o", "x"], Math.round(x - 4), Math.round(y - 1)));
		figure.mark(pixels(isShut ? ["oo"] : ["o", "x"], Math.round(x + 3), Math.round(y - 1)));
	});
}

/** A thin leg of the stag that ends in a hoof of gold. */
function drawHoof(figure: Figure, from: Point, knee: Point, to: Point): void {
	figure.draw(limb([from, knee, to], 2.1, 1.1, "abc"));
	figure.draw(ball(to[0] + 0.3, to[1] + 1, 1.7, 1.3, "Y"));
}

/** The stag from the side: it stands tall, and lowers its antlers to strike. */
function drawStagSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let gathers = Math.max(0, -thrust);
	let lunges = Math.max(0, thrust);
	let y = 34 + sink;
	let x = 26 + lunges * 3 - gathers * 2;
	for (let [hip, way] of [
		[-7.4, -1],
		[7.6, 1],
	] as const) {
		let swing = step * way * 4 + (way > 0 ? lunges * 3 : -lunges * 2);
		drawHoof(
			figure,
			[x + hip + 2, y + 3],
			[x + hip + 2 + swing * 0.4, 42],
			[x + hip + 2 + swing, 48],
		);
	}
	figure.draw(ball(x - 12, y - 3.4, 2.4, 2.8, "ab"));
	figure.draw(
		ball(x - 5.4, y - 0.4, 8, 6.6, "abc"),
		limb(
			[
				[x - 5, y],
				[x + 7, y - 0.8],
			],
			6,
			6.4,
			"abc",
		),
	);
	for (let [hip, way] of [
		[-7.4, 1],
		[7.6, -1],
	] as const) {
		let lifts = way < 0 ? gathers * 6 : 0;
		let swing = step * way * 4 + (way < 0 ? lunges * 3 : -lunges * 2);
		drawHoof(
			figure,
			[x + hip, y + 3],
			[x + hip + swing * 0.4 + lifts * 0.6, 42 - lifts * 0.5],
			[x + hip + swing, 48.6 - lifts],
		);
	}
	let head: Point = [
		x + 14 + lunges * 4 - gathers * 1.5 - (isHurt ? 2 : 0),
		y - 15 + lunges * 11 - gathers * 1.5 + (isTired ? 5 : 0),
	];
	figure.draw(
		limb(
			curve([
				[x + 7, y - 2],
				[x + 11 + lunges, y - 7 + lunges * 3],
				[head[0] - 1, head[1] + 2],
			]),
			4.8,
			3.2,
			"abc",
		),
	);
	let neck: Point = [(x + 9 + head[0]) / 2, (y - 5 + head[1]) / 2 + 2];
	drawGarland(
		figure,
		[
			[neck[0] - 5, neck[1] - 1],
			[neck[0] - 1.4, neck[1] + 3.4],
			[neck[0] + 4, neck[1] + 4],
		],
		[neck[0] + 0.6, neck[1] + 4],
	);
	drawStagHead(figure, head, moment);
}

/** The stag from the front or from behind. */
function drawStagFront(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust, view } = moment;
	let isUp = view === "up";
	let gathers = Math.max(0, -thrust);
	let lunges = Math.max(0, thrust);
	let y = 34 + sink;
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 3 + (side > 0 && !isUp ? gathers * 6 : 0);
		drawHoof(
			figure,
			[28 + side * 4, y + 3],
			[28 + side * 4.6, 42 - lifted * 0.5],
			[28 + side * 4.6, 48.6 - lifted],
		);
	}
	let head: Point = [
		28,
		y - (isUp ? 14 : 13) + lunges * (isUp ? -3 : 10) - gathers * 1.5 + (isTired ? 5 : 0),
	];
	let garland = () =>
		drawGarland(
			figure,
			[
				[23, head[1] + 7],
				[25.4, head[1] + 10],
				[28, head[1] + 11],
				[30.6, head[1] + 10],
				[33, head[1] + 7],
			],
			[31, head[1] + 10],
		);
	let neck = limb(
		[
			[28, y - 2],
			[28, head[1] + 3],
		],
		5,
		3.4,
		"abc",
	);
	if (isUp) {
		figure.draw(neck);
		drawStagHead(figure, head, moment);
		garland();
		figure.draw(ball(28, y, 8, 8, "abc"));
		figure.mark(ball(28, y + 0.4, 2.6, 3.6, "a"), ball(28, y + 4.4, 1.6, 1.4, "b"));
		return;
	}
	figure.draw(ball(28, y, 7.6, 7.6, "abc"));
	figure.draw(neck);
	garland();
	drawStagHead(figure, head, moment);
}

/** The white stag nature calls. */
export const groveStag: CreatureDrawing = {
	width: 60,
	height: 58,
	feet: [28, 50],
	shadow: 1.2,
	rest: "flat",
	draw: (moment) => {
		let figure = new Figure(60, 58);
		if (moment.view === "side") drawStagSide(figure, moment);
		else drawStagFront(figure, moment);
		return figure;
	},
	palettes: coatOf({
		a: "#ffffff",
		b: "#d8e8e8",
		c: "#9cb4c4",
		y: "#ffe078",
		Y: "#d8a038",
		n: "#403848",
		x: "#48b868",
	}),
};
