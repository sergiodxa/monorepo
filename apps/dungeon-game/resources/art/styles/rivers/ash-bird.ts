/**
 * The Ash Bird: a long neck and a longer tail, gray as what is left of a fire, with embers at the end of every
 * feather. Beaten, it is a heap of ashes with something still alight inside.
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

/** A long feather that narrows to its end, which is still burning. */
function drawPlume(
	figure: Figure,
	places: ReadonlyArray<Point>,
	width: number,
	tones: string,
): void {
	let line = curve(places);
	let last = line.length - 1;
	figure.draw(limb(line, width, 0.5, tones));
	figure.mark(limb(line.slice(Math.floor(last * 0.62)), width * 0.5, 0.5, "r"));
	figure.mark(limb(line.slice(Math.floor(last * 0.82)), width * 0.3, 0.5, "y"));
}

/** A wing from its shoulder: an arm, and broad feathers that fan out from it, as high as its beat says. */
function drawWing(figure: Figure, [x, y]: Point, side: number, beat: number, tones: string): void {
	let wrist: Point = [x + side * 8, y - 2 - beat * 5];
	let tips = [0, 1, 2, 3].map((index): Point => {
		let angle = ((-34 + index * 33) * Math.PI) / 180 - beat * 0.55;
		let long = 13.5 - index * 1.2;
		return [wrist[0] + side * Math.cos(angle) * long, wrist[1] + Math.sin(angle) * long];
	});
	let roots = [0, 1, 2, 3].map((index): Point => {
		let share = index / 3;
		return [wrist[0] + (x - wrist[0]) * share * 0.8, wrist[1] + (y - wrist[1]) * share * 0.8];
	});
	for (let index of [3, 2, 1, 0]) {
		let [root, tip] = [roots[index]!, tips[index]!];
		let middle: Point = [root[0] + (tip[0] - root[0]) * 0.5, root[1] + (tip[1] - root[1]) * 0.5];
		drawPlume(figure, [root, middle, tip], 3.1, tones);
	}
	figure.draw(limb([[x, y], wrist], 3.4, 2.8, tones));
}

/** The heap it falls into, and what is left alight in it. */
function drawAshes(figure: Figure, [x, y]: Point): void {
	for (let [across, up, lean] of [
		[-8, 11, -4],
		[6, 14, 5],
		[11, 8, 7],
	] as const)
		drawPlume(
			figure,
			[
				[x + across * 0.6, y - 2],
				[x + across, y - up * 0.6],
				[x + across + lean, y - up],
			],
			1.9,
			"ab",
		);
	figure.draw(
		ball(x, y - 0.6, 15, 3, "bcc"),
		ball(x - 7, y - 2, 5.6, 2.8, "abc"),
		ball(x + 4, y - 2.4, 7, 3.2, "abc"),
	);
	for (let [across, size] of [
		[-10, 1.4],
		[-2, 2],
		[8, 1.5],
	] as const)
		drawFlame(figure, [x + across, y - 2.6], size, across * 0.12);
	figure.mark(
		limb(
			[
				[x - 6, y - 0.6],
				[x - 2, y + 0.6],
				[x + 5, y - 0.8],
			],
			0.7,
			0.7,
			"r",
		),
	);
}

/** Its head at the end of its neck, with the crest that opens as it gets ready. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let open = Math.max(0, -thrust);
	let isSide = view === "side";
	for (let index of [-1, 0, 1]) {
		let across = isSide ? -5 - open * 1.4 + index : index * (3.4 + open * 2);
		let up = isSide ? index * (2.4 + open) - 4 - open * 3 : -7 - open * 3.4 + Math.abs(index) * 1.6;
		drawPlume(
			figure,
			[
				[x, y - 1],
				[x + across, y + up],
			],
			1.3,
			"bc",
		);
	}
	figure.draw(ball(x, y, 4.2, 3.8, "abc"));
	if (view === "up") return;
	let gape = thrust > 0 ? 1.6 : 0;
	if (isSide) {
		if (gape > 0)
			figure.draw(
				flat(
					[
						[x + 2, y + 1],
						[x + 9, y + 4],
						[x + 2, y + 3],
					],
					"e",
				),
			);
		figure.draw(
			flat(
				[
					[x + 2.4, y - 1.6],
					[x + 12, y + 1.6 - gape],
					[x + 2.4, y + 2.2],
				],
				"d",
			),
		);
	} else
		figure.draw(
			flat(
				[
					[x - 2, y + 1],
					[x + 2, y + 1],
					[x, y + 8],
				],
				"d",
			),
		);
	for (let eye of isSide ? [1.4] : [-2, 2]) {
		if (isHurt || isTired)
			figure.mark(
				limb(
					[
						[x + eye - 1, y - 0.6],
						[x + eye + 1, y - 0.6],
					],
					0.5,
					0.5,
					"o",
				),
			);
		else
			figure.mark(
				ball(x + eye, y - 0.8, 1.2, 1.2, "x"),
				ball(x + eye + 0.2, y - 0.7, 0.5, 0.7, "o"),
			);
	}
}

/** Draws it in a moment: it beats its wings, opens them and its crest, and throws them forward. */
function drawBird(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(60, 58);
	if (pose === "fall" && frame === 1) {
		drawAshes(figure, [30, 52]);
		return figure;
	}
	let beat = choose(
		frame % 2 === 0 ? 1 : -0.6,
		[isHurt, 1.7],
		[isTired, -1.2],
		[thrust < 0, 2],
		[thrust > 0, -1.1],
		[pose === "walk", step === 0 ? 1.2 : -0.9],
	);
	let body: Point = [30, 30 + sink + (isTired ? 3 : 0)];
	let [x, y] = body;
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	if (view === "side") {
		let sway = frame % 2 === 0 ? 1 : -1;
		for (let [index, long] of [18, 23, 19].entries())
			drawPlume(
				figure,
				[
					[x - 4, y + 1],
					[x - long * 0.5, y + 2 + index * 2],
					[x - long, y - 1 + index * 5 + sway],
				],
				2.4,
				"bc",
			);
		drawWing(figure, [x + 1, y - 3], -0.55, beat, "cc");
		let head: Point = [
			x + 13 - gather * 6 + strike * 4 - (isHurt ? 3 : 0),
			y - 12 + (isTired ? 9 : 0) + strike * 5 - gather,
		];
		figure.draw(
			limb(
				curve([
					[x + 5, y],
					[x + 11 - gather * 3, y - 3],
					[x + 7 - gather * 2 + strike * 3, y - 8 + (isTired ? 6 : 0)],
					head,
				]),
				3.2,
				2,
				"abc",
			),
		);
		figure.draw(ball(x, y, 8.4, 5.4, "abc"));
		for (let leg of [-2, 1])
			figure.mark(
				limb(
					[
						[x + leg, y + 5],
						[x + leg - 5, y + 10],
						[x + leg - 7, y + 10],
					],
					0.6,
					0.6,
					"e",
				),
			);
		figure.head([x + 6, y - 2], () => drawHead(figure, head, moment));
		drawWing(figure, [x - 1, y - 2], -0.75, beat, "abc");
		return figure;
	}
	let isUp = view === "up";
	let tail = (): void => {
		for (let index of [-1, 0, 1])
			drawPlume(
				figure,
				[
					[x, y + 3],
					[x + index * 4, y + 11],
					[x + index * (7 + gather * 2), y + 19 - Math.abs(index) * 3],
				],
				2.4,
				"bc",
			);
	};
	if (!isUp) tail();
	for (let side of [-1, 1])
		drawWing(figure, [x + side * 4, y - 2], side, beat, isUp ? "abc" : "bcc");
	let head: Point = [
		x + (frame % 2),
		y - (isUp ? 11 : 9) + (isTired ? 5 : 0) + strike * (isUp ? -1 : 5) - gather * 2,
	];
	let neck = (): void => {
		figure.draw(limb(curve([[x, y - 2], [x + 2.4, y - 6], head]), 3.4, 2.4, "abc"));
	};
	if (isUp) {
		neck();
		figure.head([x, y - 4], () => drawHead(figure, head, moment));
	}
	figure.draw(ball(x, y, 6, 7, "abc"));
	if (isUp) {
		tail();
		return figure;
	}
	figure.mark(ball(x, y + 2, 2.6, 3, "r"), ball(x, y + 2.4, 1.4, 1.8, "y"));
	neck();
	figure.head([x, y - 4], () => drawHead(figure, head, moment));
	return figure;
}

/** The Ash Bird. */
export const ASH_BIRD: StyleCreature = {
	head: 38,
	drawing: {
		width: 60,
		height: 58,
		feet: [30, 53],
		shadow: 0.9,
		rest: null,
		draw: drawBird,
		palettes: coatsOf({
			a: "#dcd4d8",
			b: "#a0949c",
			c: "#645864",
			d: "#ffb860",
			e: "#c86c38",
			f: "#783030",
			w: "#fff8d0",
			y: "#ffe070",
			r: "#f07028",
			x: "#ff8038",
		}),
	},
};
