/**
 * The Rock Worm: plates of stone over a soft body, and a round mouth with nothing behind it but teeth. It is
 * seen only from the hole it came out of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, reach } from "../../creatures/figure";

/** The hole it comes out of, with the slabs it lifted around it. */
function drawHole(figure: Figure, [x, y]: Point): void {
	for (let [across, down, lean] of [
		[-13, -1, -3],
		[-6, -5, -2],
		[7, -5, 2],
		[13, -1, 3],
	] as const)
		figure.draw(
			flat(
				[
					[x + across - 4, y + down + 2],
					[x + across + lean - 2, y + down - 4],
					[x + across + lean + 3, y + down - 3],
					[x + across + 4, y + down + 2],
				],
				"h",
			),
		);
	figure.mark(ball(x, y, 13, 4.6, "H"), ball(x, y, 11, 3.6, "o"));
}

/** The stones before its foot, which hide where it ends. */
function drawRim(figure: Figure, [x, y]: Point): void {
	for (let [across, size] of [
		[-10, 2.6],
		[-4.6, 2.2],
		[0.6, 2.8],
		[6, 2.2],
		[10.6, 2.6],
	] as const)
		figure.draw(ball(x + across, y + 3.4 - Math.abs(across) * 0.12, size, size * 0.8, "hH"));
}

/** The mouth, open as wide as a share, from the front or from its side. */
function drawMouth(figure: Figure, [x, y]: Point, { isHurt, view }: Moment, open: number): void {
	if (view === "up") return;
	let [wide, tall] =
		view === "side" ? [2 + open * 1.6, 3.6 + open * 2] : [3.6 + open * 2, 3 + open * 2];
	let at: Point = [x + (view === "side" ? 4.4 : 0), y + (view === "side" ? 0 : 1)];
	figure.draw(ball(at[0], at[1], wide + 1.4, tall + 1.4, "de"));
	figure.mark(ball(at[0], at[1], wide, tall, "o"));
	if (isHurt) return;
	let teeth = Array.from({ length: 8 }, (_, index): Shape => {
		let angle = index * 45 + 22;
		let edge = reach([0, 0], angle, 1);
		let root: Point = [at[0] + edge[0] * wide, at[1] + edge[1] * tall];
		let tip: Point = [at[0] + edge[0] * wide * 0.6, at[1] + edge[1] * tall * 0.6];
		return limb([root, tip], 0.8, 0.2, "w");
	});
	figure.mark(...teeth);
}

/** A spine of stone that leans out of its body to one side. */
function drawSpine(figure: Figure, [x, y]: Point, side: number, long: number): void {
	figure.draw(
		flat(
			[
				[x - side, y - 2.4],
				[x + side * long, y - 3.4],
				[x - side, y + 2.2],
			],
			side < 0 ? "b" : "c",
		),
	);
}

/** Draws it in a moment: it sways out of its hole, rears back, and falls forward with its mouth open. */
function drawWorm(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(56, 52);
	let foot: Point = [28, 43];
	drawHole(figure, foot);
	let isDown = pose === "fall" && frame === 1;
	let gather = Math.max(0, -thrust);
	let lunge = Math.max(0, thrust);
	let isSide = view === "side";
	let sway = step * 2 + (frame % 2);
	let tall = choose(25 - sink + gather * 4 - lunge * 5, [isDown, 5], [isTired, 13 - sink]);
	let lean = choose(sway, [isDown, 14], [isTired, 10], [isSide, 5 - gather * 9 + lunge * 8]);
	let down = view === "up" ? -lunge * 3 : lunge * 6;
	let head: Point = [foot[0] + lean, foot[1] - tall + down];
	let middle: Point = [foot[0] - lean * 0.35 - 2, foot[1] - tall * 0.55];
	let spine = curve([[foot[0], foot[1] - 3], middle, head]);
	figure.draw(limb(spine, 7.6, 6.2, "def"));
	let plates = spine.filter((_, index) => index % 2 === 1);
	for (let [index, [x, y]] of plates.entries()) {
		let size = 7.4 - index * 0.35;
		for (let side of isSide ? [-1] : [-1, 1])
			drawSpine(figure, [x + side * (size - 1.5), y], side, 5);
		figure.draw((column, row) => {
			let isBack = view === "up" || (isSide ? column < x + 1.5 : row < y - 0.5);
			return isBack ? ball(x, y, size, 4, "abc")(column, row) : null;
		});
	}
	drawRim(figure, foot);
	figure.head(middle, () => {
		let [x, y] = head;
		for (let side of isSide ? [-1] : [-1, 1]) {
			drawSpine(figure, [x + side * 5.4, y - 2], side, 7);
			drawSpine(figure, [x + side * 5.6, y + 3], side, 5);
		}
		figure.draw(ball(x, y, 7, 6.4, "abc"));
		let brow = isSide ? -2 : 0;
		for (let across of view === "up" ? [-4, 0, 4] : [-3.4, 3.4])
			figure.draw(
				flat(
					[
						[x + across + brow - 2.6, y - 3.4],
						[x + across * 1.3 + brow, y - 9.6 + Math.abs(across) * 0.5],
						[x + across + brow + 2.6, y - 3.4],
					],
					across > 0 ? "b" : "a",
				),
			);
		if (view === "up")
			for (let down of [-1, 2.6])
				figure.draw(
					flat(
						[
							[x - 4.6, y + down],
							[x, y + down - 3.4],
							[x + 4.6, y + down],
							[x, y + down + 2.4],
						],
						down < 0 ? "a" : "b",
					),
				);
		drawMouth(figure, head, moment, isHurt ? 0.1 : 0.4 + gather * 0.6 + lunge * 0.6);
	});
	return figure;
}

/** The Rock Worm. */
export const ROCK_WORM: StyleCreature = {
	head: 34,
	drawing: {
		width: 56,
		height: 52,
		feet: [28, 44],
		shadow: 0,
		rest: null,
		draw: drawWorm,
		palettes: coatsOf({
			a: "#d8b89c",
			b: "#987460",
			c: "#5c4444",
			d: "#ffb8a0",
			e: "#d8786c",
			f: "#8c4050",
			h: "#a88870",
			H: "#5c4844",
		}),
	},
};
