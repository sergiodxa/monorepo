/**
 * The wild elemental of shadow: a wide and hunched cloak of darkness with long arms, that comes apart in shreds
 * where it meets the floor. The pale edge of the cloth keeps it in sight where there is no light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { handOf } from "../../creatures/elementals/gesture";
import { drawGaze, drawHollow, drawHorns, WILD_SIGN } from "../../creatures/elementals/wild";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** A piece of cloth by its corners: the pale edge first, and the dark of it a little inside. */
function cloth(corners: ReadonlyArray<Point>): Shape[] {
	let [columns, rows] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
	let [left, right] = [Math.min(...columns), Math.max(...columns)];
	let [top, bottom] = [Math.min(...rows), Math.max(...rows)];
	let middle: Point = [(left + right) / 2, (top + bottom) / 2];
	let [narrow, low] = [1 - 2.4 / (right - left), 1 - 2.4 / (bottom - top)];
	let inside = corners.map(([x, y]): Point => [
		middle[0] + 0.4 + (x - middle[0]) * narrow,
		middle[1] + 0.5 + (y - middle[1]) * low,
	]);
	return [flat(corners, "a"), flat(inside, "b")];
}

/** The torn hem of the cloak from right to left, whose shreds sway in turns. */
function hemOf([from, to]: Point, floor: number, sway: number): Point[] {
	return Array.from({ length: 11 }, (_, index): Point => {
		let isTip = index % 2 === 1;
		let share = index / 10;
		let long = index % 4 === 1 ? 0 : 2.4;
		return [
			to + (from - to) * share + (isTip ? sway : 0),
			isTip ? floor - 0.6 - long : floor - (index % 4 === 0 ? 11 : 8) + Math.abs(share - 0.5) * 3,
		];
	});
}

/** The stain it leaves, with the last shreds that still move. */
function drawStain(figure: Figure, x: number, floor: number): Figure {
	figure.draw(
		ball(x, floor - 2.4, 16, 3.8, "a"),
		ball(x - 13, floor - 1, 5, 2, "a"),
		ball(x + 14, floor - 3.4, 4, 1.8, "a"),
	);
	figure.mark(
		ball(x + 0.4, floor - 2, 15, 3, "b"),
		ball(x - 13, floor - 0.8, 4, 1.2, "b"),
		ball(x + 14, floor - 3.2, 3, 1, "b"),
		ball(x + 1, floor - 1.8, 9, 1.8, "N"),
		pixels(["v"], x, floor - 3),
	);
	for (let [across, tall] of [
		[-8, 7],
		[4, 9],
		[10, 5],
	] as const)
		figure.draw(
			limb(
				curve([
					[x + across, floor - 4],
					[x + across + 1.6, floor - 4 - tall * 0.5],
					[x + across - 0.6, floor - 4 - tall],
				]),
				1.8,
				0.3,
				"ab",
			),
		);
	return figure;
}

/** Where a hand is from its shoulder: open to both sides for the signal, and closed ahead for the blow. */
function graspOf(moment: Moment, side: number): Point {
	let { isHurt, thrust, view } = moment;
	let isSide = view === "side";
	if (isHurt || thrust === 0) {
		let [across, down] = handOf(moment, side);
		return isSide ? [across + 3, down + 9] : [across * 0.8 + side, down + 9];
	}
	if (thrust < 0)
		return isSide ? [side * 14, thrust * (side < 0 ? 9 : 14)] : [side * 13, thrust * 12];
	if (isSide) return [thrust * 18, side * 4 + 2];
	return view === "up" ? [side * (9 - thrust * 9), -10] : [side * (6 - thrust * 14), 9 + side * 2];
}

/** A long sleeve that hangs open at the wrist, with thin fingers that come out of it. */
function drawArm(figure: Figure, from: Point, [dx, dy]: Point, bend: Point): void {
	let to: Point = [from[0] + dx, from[1] + dy];
	let elbow: Point = [from[0] + dx * 0.5 + bend[0], from[1] + dy * 0.5 + bend[1]];
	let angle = Math.atan2(to[1] - elbow[1], to[0] - elbow[0]);
	for (let turn of [-0.55, -0.1, 0.35]) {
		let at = (long: number, more: number): Point => [
			to[0] + Math.cos(angle + turn * more) * long,
			to[1] + Math.sin(angle + turn * more) * long,
		];
		figure.draw(shaped([to, at(4, 1.4), at(7.4, 0.6)], [1.5, 1.1, 0.3], "ab"));
	}
	figure.draw(shaped(curve([from, elbow, to]), [4, 3.6, 3.2, 2.8, 2.6, 2.8, 3.2, 3.8, 4.2], "abc"));
	let cuff: Point = [to[0] + Math.cos(angle) * 2, to[1] + Math.sin(angle) * 2];
	figure.mark(ball(...cuff, 2, 2, "N"));
}

/** Bits of its hem that come loose beside its feet and fade. */
function drawBits(figure: Figure, base: number, wide: number, frame: number): void {
	let rise = frame % 2;
	figure.draw(
		ball(base - wide - 3, 43 - rise, 1.6, 1.2, "ab"),
		ball(base + wide + 3.4, 40 + rise, 1.3, 1.5, "ab"),
	);
	figure.mark(pixels(["a"], base - wide - 5, 38 + rise), pixels(["a"], base + wide + 5, 44 - rise));
}

/** The cloak from the front or from behind, wide at its shoulders and torn at its hem. */
function drawCloak(figure: Figure, [x, y]: Point, base: number, moment: Moment): void {
	let { step, thrust, view } = moment;
	let floor = 46;
	let wide = 14 - thrust * 1.6;
	let sway = (moment.frame % 2 === 0 ? 1 : -1) + step;
	figure.draw(
		...cloth([
			[x - 5, y - 9],
			[x + 5, y - 9],
			[x + 11, y - 6.4],
			[x + wide, y],
			[x + wide - 1, y + 7],
			...hemOf([base - wide - 1, base + wide + 1], floor, sway),
			[x - wide + 1, y + 7],
			[x - wide, y],
			[x - 11, y - 6.4],
		]),
	);
	drawBits(figure, base, wide, moment.frame);
	let fold = (from: number, to: number, down = 0): Shape =>
		limb(
			[
				[x + from, y - 2 + down],
				[x + (from + to) * 0.52, y + 7],
				[base + to, floor - 8],
			],
			0.5,
			1.4,
			"c",
		);
	figure.mark(fold(-8, -10), fold(8, 10), fold(-4, -4, 9), fold(4, 5, 9));
	if (view === "up") {
		figure.mark(
			fold(0, 0),
			limb(
				curve([
					[x - 9, y - 3],
					[x, y + 1.4],
					[x + 9, y - 3],
				]),
				0.6,
				0.6,
				"a",
			),
			limb(
				curve([
					[x - 6, y + 2],
					[x, y + 5],
					[x + 6, y + 2],
				]),
				0.5,
				0.5,
				"c",
			),
		);
		return;
	}
	drawHollow(figure, [x, y + 3], 4, moment);
}

/** The cloak from the side: a hump that leans ahead, with its shreds left behind. */
function drawProfile(figure: Figure, [x, y]: Point, base: number, moment: Moment): void {
	let { frame, step, thrust } = moment;
	let trail = Math.abs(step) * 2 + Math.max(0, thrust) * 3;
	let sway = (frame % 2 === 0 ? 1 : -1) - trail * 0.4;
	figure.draw(
		...cloth([
			[x + 3, y - 9],
			[x + 9, y - 3],
			[x + 8, y + 6],
			...hemOf([base - 13 - trail, base + 9], 46, sway),
			[x - 12, y + 6],
			[x - 12, y - 2],
			[x - 8, y - 8],
			[x - 2, y - 11],
		]),
	);
	let fold = (from: number, to: number): Shape =>
		limb(
			[
				[x + from, y - 3],
				[x + from - 1, y + 7],
				[base + to - trail * 0.6, 38],
			],
			0.5,
			1.4,
			"c",
		);
	figure.mark(fold(-7, -9), fold(-2, -2));
	drawHollow(figure, [x + 4, y + 3], 2.8, moment);
}

/** Its hood, sunk ahead of its shoulders, with nothing inside but its eyes. */
function drawHood(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	let front = view === "side" ? 2.4 : 0;
	drawHorns(figure, [x, y - 2.6], 4.4, view);
	figure.draw(
		...cloth([
			[x - 8, y + 5],
			[x - 7.4, y - 1],
			[x - 4, y - 5.6],
			[x + front * 0.6, y - 7],
			[x + 4 + front, y - 5.6],
			[x + 7.4, y - 1],
			[x + 7, y + 5],
			[x, y + 7.4],
		]),
	);
	if (view === "up") {
		figure.mark(
			limb(
				curve([
					[x, y - 5],
					[x + 1, y],
					[x, y + 5],
				]),
				0.5,
				1.1,
				"c",
			),
		);
		return;
	}
	figure.mark(ball(x + front, y + 0.8, 5.2, 4.6, "N"));
	drawGaze(figure, [x + front * 0.6, y], moment);
}

/** Draws it in a moment. */
function drawDark(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, thrust, view } = moment;
	let figure = new Figure(56, 50);
	let [x, floor] = [28, 46];
	if (pose === "fall" && frame === 1) return drawStain(figure, x, floor);
	let isSide = view === "side";
	let blow = Math.max(0, thrust);
	let lean = isSide ? choose(blow * 4 + Math.min(0, thrust) * 2, [isHurt, -4]) : 0;
	let rise = choose(0, [isTired, 3], [thrust < 0 && !isHurt, thrust * 3]);
	let chest: Point = [x + lean, 25 + sink + rise + blow * 2];

	let arm = (side: number): void => {
		let from: Point = [chest[0] + (isSide ? side * 2 : side * 11), chest[1] - 3];
		let bend = choose<Point>(
			[side * 4, -1],
			[isSide, [-2, thrust === 0 ? 0 : -2]],
			[blow > 0, [side * 7, 0]],
		);
		let [across, down] = graspOf(moment, side);
		drawArm(figure, from, [across, Math.min(down, floor - 9 - from[1])], bend);
	};
	let isBehind = view === "up" || (thrust < 0 && !isHurt);
	if (isSide) arm(-1);
	else if (isBehind) for (let side of [-1, 1]) arm(side);
	if (isSide) drawProfile(figure, chest, x, moment);
	else drawCloak(figure, chest, x, moment);
	let head: Point = [chest[0] + (isSide ? 6 : 0), chest[1] - 7 + (isTired ? 2 : 0)];
	figure.head([head[0], head[1] + 5], () => drawHood(figure, head, moment));
	if (isSide) arm(1);
	else if (!isBehind) for (let side of [-1, 1]) arm(side);
	return figure;
}

/** The wild elemental of shadow. */
export const WILD_SHADOW: StyleCreature = {
	head: 35,
	drawing: {
		width: 56,
		height: 50,
		feet: [28, 46],
		shadow: 1.2,
		rest: null,
		draw: drawDark,
		palettes: coatsOf({
			...WILD_SIGN,
			a: "#a898d0",
			b: "#40305c",
			c: "#251a3c",
			x: "#ff5040",
		}),
	},
};
