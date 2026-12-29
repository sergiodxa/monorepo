/**
 * The being of ice: a heavy body cut in facets, with crystals that grow from its back and shoulders and
 * long arms that end in icicles. It moves as little as a glacier.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { ball, Figure, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { handOf } from "./gesture";
import { drawHollow, drawHorns } from "./wild";

/** A crystal from its foot to its tip, lit on its left side. */
function spike([x, y]: Point, [dx, dy]: Point, wide: number): Shape[] {
	let long = Math.hypot(dx, dy) || 1;
	let [sideX, sideY] = [(-dy / long) * wide, (dx / long) * wide];
	let tip: Point = [x + dx, y + dy];
	let bend: Point = [x + dx * 0.55, y + dy * 0.55];
	return [
		flat([[x + sideX, y + sideY], [bend[0] + sideX, bend[1] + sideY], tip, [x, y]], "c"),
		flat([[x - sideX, y - sideY], [bend[0] - sideX, bend[1] - sideY], tip, [x, y]], "a"),
	];
}

/** The pieces it leaves on the floor once it breaks. */
function drawPieces(figure: Figure, x: number, floor: number): Figure {
	figure.draw(...spike([x - 9, floor], [-3, -7], 3), ...spike([x + 9, floor], [4, -6], 3));
	figure.draw(...spike([x - 2, floor], [1, -9], 4), ...spike([x + 4, floor + 1], [-1, -4], 2.6));
	figure.mark(pixels(["w"], x - 3, floor - 5), pixels(["w"], x + 11, floor - 3));
	return figure;
}

/** Draws the being of ice in a moment, with the horns and the hollow of a wild one when nobody called it. */
export function drawGlacier(moment: Moment, isWild = false): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(54, 50);
	let [x, floor] = [27, 46];
	if (pose === "fall" && frame === 1) return drawPieces(figure, x, floor);
	let isSide = view === "side";
	let lean = isSide ? thrust * 3 - (isHurt ? 2 : 0) : 0;
	let droop = isTired ? 2 : 0;
	let chest: Point = [x + lean, 28 + sink + droop];

	for (let side of [-1, 1]) {
		let foot: Point = [x + (isSide ? side * step * 4 : side * 6), floor - 2];
		let lift = side * step > 0 ? 1 : 0;
		figure.draw(
			limb(
				[
					[x + (isSide ? 0 : side * 5), 36 + sink],
					[foot[0], foot[1] - lift],
				],
				3.8,
				4.4,
				"bc",
			),
		);
	}
	let back = (): void => {
		figure.draw(
			...spike([chest[0] - (isSide ? 6 : 9), chest[1] - 4], [isSide ? -7 : -5, -13], 3.6),
		);
		if (!isSide) figure.draw(...spike([chest[0] + 9, chest[1] - 4], [5, -13], 3.6));
		figure.draw(
			...spike([chest[0] - (isSide ? 2 : 5), chest[1] - 6], [isSide ? -5 : -3, -17], 3.4),
		);
		if (!isSide) figure.draw(...spike([chest[0] + 5, chest[1] - 6], [3, -17], 3.4));
	};
	if (view !== "up") back();

	let arm = (side: number): void => {
		let from: Point = [chest[0] + (isSide ? side * 1.5 : side * 10), chest[1] - 4];
		let [dx, dy] = handOf(moment, side);
		let to: Point = [from[0] + dx, from[1] + dy];
		let long = Math.hypot(dx, dy) || 1;
		figure.draw(limb([from, to], 3.4, 3, "abc"));
		figure.draw(...spike(to, [(dx / long) * 8, (dy / long) * 8], 2.8));
	};
	if (isSide) arm(-1);
	if (view === "up") for (let side of [-1, 1]) arm(side);

	let [left, right] = isSide ? [-8, 7] : [-11, 11];
	let [cx, cy] = chest;
	figure.draw(
		flat(
			[
				[cx + left, cy - 6],
				[cx, cy - 9],
				[cx + right, cy - 6],
				[cx + right * 0.7, cy + 9],
				[cx + left * 0.7, cy + 9],
			],
			"b",
		),
	);
	figure.mark(
		flat(
			[
				[cx + left, cy - 6],
				[cx, cy - 9],
				[cx - 2, cy + 1],
				[cx + left * 0.8, cy + 3],
			],
			"a",
		),
		flat(
			[
				[cx + right, cy - 6],
				[cx + 1, cy + 1],
				[cx + 2, cy + 9],
				[cx + right * 0.7, cy + 9],
			],
			"c",
		),
		limb(
			[
				[cx + left * 0.6, cy - 4],
				[cx - 2, cy - 7],
			],
			0.6,
			0.6,
			"w",
		),
	);
	if (view !== "up")
		figure.mark(
			flat(
				[
					[cx, cy - 4],
					[cx + 3.4, cy],
					[cx, cy + 5],
					[cx - 3.4, cy],
				],
				"d",
			),
			flat(
				[
					[cx, cy - 4],
					[cx, cy + 5],
					[cx - 3.4, cy],
				],
				"w",
			),
		);
	else back();

	let head: Point = [cx + (isSide ? 4 : 0), cy - 11 + droop * 0.5];
	if (isWild && moment.view !== "up") drawHollow(figure, chest, 4.4, moment);
	figure.head([head[0], head[1] + 5], () => {
		if (isWild) drawHorns(figure, [head[0], head[1] - 2], 5, moment.view);
		let [hx, hy] = head;
		for (let index of [-1, 1, 0]) {
			figure.draw(
				...spike(
					[hx + index * 3.6, hy - 3],
					[index * 3 - (isSide ? 2 : 0), index === 0 ? -10 : -7],
					2.2,
				),
			);
		}
		figure.draw(
			flat(
				[
					[hx - 6, hy - 3],
					[hx, hy - 6],
					[hx + 6, hy - 3],
					[hx + 4.4, hy + 4],
					[hx, hy + 6.4],
					[hx - 4.4, hy + 4],
				],
				"b",
			),
		);
		figure.mark(
			flat(
				[
					[hx - 6, hy - 3],
					[hx, hy - 6],
					[hx, hy - 1],
					[hx - 4.4, hy + 3],
				],
				"a",
			),
			flat(
				[
					[hx + 6, hy - 3],
					[hx + 1, hy],
					[hx, hy + 6.4],
					[hx + 4.4, hy + 4],
				],
				"c",
			),
		);
		if (view === "up") return;
		figure.mark(ball(hx + (isSide ? 1.6 : 0), hy + 0.8, 4.2, 2.6, "e"));
		drawEyes(figure, [hx + (isSide ? 1 : 0), hy - 0.4], moment, ["xx.", ".xx"], 0.6);
	});
	if (view === "down") for (let side of [-1, 1]) arm(side);
	if (isSide) arm(1);
	return figure;
}

/** The being of ice a spell calls. */
export const iceElemental: CreatureDrawing = {
	width: 54,
	height: 50,
	feet: [27, 46],
	shadow: 1.4,
	rest: null,
	draw: (moment) => drawGlacier(moment),
	palettes: coatsOf({
		w: "#ffffff",
		a: "#c8f0ff",
		b: "#7cc4f0",
		c: "#3c78c0",
		d: "#70ffff",
		e: "#1c3468",
		x: "#b0ffff",
	}),
};
