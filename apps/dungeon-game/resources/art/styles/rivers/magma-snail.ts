/**
 * The Magma Snail: a shell of black rock with fire in its spiral, over a soft body the color of embers. It goes
 * inside to spin, and the shell is all that is seen of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb } from "../../creatures/figure";
import { drawFlame } from "../../creatures/forge/draw-flame";

/** The size of the shell, half of its width and of its height. */
const SHELL = { wide: 14.5, tall: 13 } as const;

/** The fire in the spiral of the shell, turned by some degrees. */
function drawSpiral(figure: Figure, [x, y]: Point, turn: number, glow: number): void {
	let line = curve(
		Array.from({ length: 13 }, (_, index): Point => {
			let angle = ((index * 50 + turn) * Math.PI) / 180;
			let far = 1 - index / 13.5;
			return [
				x + Math.cos(angle) * far * (SHELL.wide - 3),
				y + Math.sin(angle) * far * (SHELL.tall - 3),
			];
		}),
	);
	figure.mark(limb(line, 1.5 + glow * 0.6, 0.8, "R"), limb(line, 0.8 + glow * 0.5, 0.4, "y"));
}

/** The shell, or what is left of it once it breaks: a jagged half with the fire in sight. */
function drawShell(
	figure: Figure,
	[x, y]: Point,
	{ isBare }: Moment,
	{ glow, turn }: { glow: number; turn: number },
): void {
	if (!isBare) {
		for (let [across, down, lean] of [
			[-10, -7, -4],
			[0, -12, -2],
			[9, -8, 2],
		] as const)
			figure.draw(
				flat(
					[
						[x + across - 3.4, y + down + 3],
						[x + across + lean, y + down - 4.4],
						[x + across + 3.4, y + down + 3],
					],
					"b",
				),
			);
		figure.draw(ball(x, y, SHELL.wide, SHELL.tall, "abc"));
		drawSpiral(figure, [x, y], turn, glow);
		return;
	}
	figure.draw(ball(x, y + 1, SHELL.wide - 3, SHELL.tall - 3, "yrR"));
	figure.draw(
		flat(
			[
				[x - 14, y + 12],
				[x - 15, y - 1],
				[x - 9, y + 4],
				[x - 5, y - 4],
				[x + 1, y + 5],
				[x + 6, y - 2],
				[x + 10, y + 4],
				[x + 15, y],
				[x + 13, y + 12],
			],
			"b",
		),
	);
	figure.mark(ball(x - 1, y - 3, 4, 3, "w"));
}

/** An eye at the end of its stalk. */
function drawStalk(figure: Figure, from: Point, to: Point, { isHurt, view }: Moment): void {
	figure.draw(limb([from, to], 1.6, 1.3, "de"), ball(to[0], to[1], 2.7, 2.7, "de"));
	if (view === "up") return;
	let way = view === "side" ? 0.8 : 0;
	if (isHurt) {
		figure.mark(
			limb(
				[
					[to[0] - 1.4, to[1]],
					[to[0] + 1.6, to[1]],
				],
				0.6,
				0.6,
				"o",
			),
		);
		return;
	}
	figure.mark(ball(to[0] + way, to[1], 1.5, 1.7, "x"), ball(to[0] + way, to[1] + 0.2, 0.6, 1, "o"));
}

/** Draws it from its side, crawling to the right. */
function drawSide(figure: Figure, moment: Moment): void {
	let { frame, isHurt, isTired, sink, step, thrust } = moment;
	let gather = Math.max(0, -thrust);
	let spins = thrust > 0;
	let shell: Point = [24 - gather, 22 + sink * 0.6 + (spins ? 2.5 : 0)];
	if (!spins) {
		let front = 43 - gather * 9 - (isHurt ? 5 : 0) + step;
		figure.draw(
			limb(
				[
					[6 - step, 36],
					[16, 34.4],
					[front, 34],
				],
				2,
				4.4,
				"def",
			),
		);
		figure.mark(
			limb(
				[
					[8 - step, 37.6],
					[front - 1, 37.4],
				],
				0.9,
				0.9,
				"R",
			),
		);
		let head: Point = [front + 1, choose(30, [isTired, 34], [gather > 0, 31])];
		figure.head([head[0] - 2, head[1] + 3], () => {
			drawStalk(
				figure,
				[head[0] - 1, head[1]],
				[
					head[0] - 1 + (isTired ? 3 : -1),
					head[1] - choose(11, [isTired, 5], [gather > 0, 6], [isHurt, 6]),
				],
				moment,
			);
			figure.draw(ball(head[0], head[1] + 1, 5.4, 4.8, "def"));
			drawStalk(
				figure,
				[head[0] + 2, head[1]],
				[
					head[0] + (isTired ? 7 : 5),
					head[1] - choose(10, [isTired, 3], [gather > 0, 5], [isHurt, 5]),
				],
				moment,
			);
			figure.mark(
				limb(
					[
						[head[0] + 2.4, head[1] + 3],
						[head[0] + 5, head[1] + 2.4],
					],
					0.6,
					0.6,
					"o",
				),
			);
		});
	} else drawFlame(figure, [5 - frame * 2, 34], 3.6, -4);
	drawShell(figure, shell, moment, {
		glow: gather + (spins ? 1 : 0),
		turn: spins ? frame * 70 + 20 : 180,
	});
	if (spins) drawFlame(figure, [13, 37], 2.6, -6);
}

/** Draws it from its front, with its shell over it, or from behind, with its foot sticking out. */
function drawFacing(figure: Figure, moment: Moment): void {
	let { frame, isHurt, isTired, sink, step, thrust, view } = moment;
	let gather = Math.max(0, -thrust);
	let spins = thrust > 0;
	let isUp = view === "up";
	let shell: Point = [28, (isUp ? 24 : 20) + sink * 0.6 + (spins ? 4 : 0)];
	let still = isUp ? 90 : 0;
	let turn = spins ? frame * 70 + 20 : still;
	let look = { glow: gather + (spins ? 1 : 0), turn };
	if (spins) {
		drawFlame(figure, [15, 36], 3, -4);
		drawFlame(figure, [41, 36], 3, 4);
		drawShell(figure, shell, moment, look);
		return;
	}
	let shrink = choose(0, [isHurt, 5], [isTired, 6], [gather > 0, gather * 6]);
	let stalks = (y: number, tall: number): void => {
		for (let side of [-1, 1])
			drawStalk(
				figure,
				[28 + side * 4, y],
				[28 + side * (8 + (isTired ? 3 : 0)) + step, y - tall + shrink],
				moment,
			);
	};
	if (isUp) {
		stalks(14, 9);
		figure.draw(
			limb(
				[
					[28, 30],
					[28 + step, 38],
				],
				8.6,
				3,
				"def",
			),
		);
		drawShell(figure, shell, moment, look);
		return;
	}
	drawShell(figure, shell, moment, look);
	figure.draw(ball(28, 35, 11.6 - gather * 2, 4.2, "def"));
	stalks(30, 13);
	figure.draw(ball(28, 31 + shrink * 0.3, 7 - gather, 5.6 - gather, "def"));
	figure.mark(
		limb(
			[
				[25, 33 + shrink * 0.3],
				[28, 34 + shrink * 0.3],
				[31, 33 + shrink * 0.3],
			],
			0.6,
			0.6,
			"o",
		),
	);
}

/** The Magma Snail. */
export const MAGMA_SNAIL: StyleCreature = {
	head: 32,
	drawing: {
		width: 56,
		height: 44,
		feet: [28, 39],
		shadow: 1.6,
		rest: "back",
		draw: (moment) => {
			let figure = new Figure(56, 44);
			if (moment.view === "side") drawSide(figure, moment);
			else drawFacing(figure, moment);
			return figure;
		},
		palettes: coatsOf({
			a: "#94808c",
			b: "#5c4c5c",
			c: "#362a3c",
			d: "#ffc080",
			e: "#e8804c",
			f: "#a84438",
			w: "#fff8d0",
			y: "#ffd048",
			r: "#f07828",
			R: "#c03c20",
			x: "#fff8d8",
		}),
	},
};
