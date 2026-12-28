/**
 * The beast metal calls: a bull of plates held by rivets, with a hump taller than its head and horns that point
 * ahead. It paws the floor before a run, and runs with its head low.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { coatsOf } from "./creature";
import { ball, curve, Figure, flat, limb, pixels } from "./figure";

const FRAME = { width: 56, height: 44 } as const;
const FEET: Point = [28, 40];

/** How far its head goes down: a little as it walks, and all the way for a run. */
function lowOf({ isTired, sink, thrust }: Moment): number {
	return sink * 0.6 + (thrust === 0 ? 0 : 6) + (isTired ? 5 : 0);
}

/** The rivets along the edge of a plate. */
function rivets(places: ReadonlyArray<Point>): Shape[] {
	return places.flatMap(([x, y]) => [ball(x, y + 0.6, 1.1, 1.1, "c"), ball(x, y, 0.9, 0.9, "w")]);
}

/** The seam between two plates, with its light edge under it. */
function seam(places: ReadonlyArray<Point>): Shape[] {
	let line = curve(places);
	return [
		limb(
			line.map(([x, y]): Point => [x + 0.8, y + 0.4]),
			0.5,
			0.5,
			"a",
		),
		limb(line, 0.6, 0.6, "k"),
	];
}

/** Its eye, which burns while it stands. */
function eyeOf({ isHurt, isTired }: Moment): string[] {
	if (isHurt) return ["k.k", ".k.", "k.k"];
	return isTired ? ["kkk", "rrk"] : ["kk.", "yrk", "kkk"];
}

/** How far each leg is ahead, by the pose: apart as it runs, and one that paws as it gets ready. */
function strideOf({ frame, pose, step, thrust }: Moment): { front: number; back: number } {
	if (pose === "attack") return frame === 0 ? { front: 6, back: -5 } : { front: -4, back: 5 };
	if (thrust < 0) return { front: thrust * 5, back: 1 };
	return { front: step * 3, back: -step * 3 };
}

/** The beast from the side. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, sink, thrust } = moment;
	let low = lowOf(moment);
	let ahead = Math.max(0, thrust) * 2 - (isHurt ? 2 : 0) + Math.min(0, thrust) * 2;
	let back = 19 + sink;
	let stride = strideOf(moment);
	let leg = (hip: number, far: number, tones: string): void => {
		let lifted = Math.max(0, far) * 0.5;
		figure.draw(
			limb(
				[
					[hip, back + 7],
					[hip + far * 0.35 + 0.6, back + 13],
					[hip + far, 36.5 - lifted],
				],
				3.4,
				2.2,
				tones,
			),
			flat(
				[
					[hip + far - 3, 40 - lifted],
					[hip + far - 2.2, 35.6 - lifted],
					[hip + far + 2.4, 35.6 - lifted],
					[hip + far + 4, 40 - lifted],
				],
				"d",
			),
		);
	};
	leg(16, -stride.back, "cc");
	leg(36, -stride.front, "cc");
	figure.draw(
		limb(
			curve([
				[8, back + 1],
				[3.5, back + 5 - Math.max(0, thrust) * 8],
				[3, back + 12 - Math.max(0, thrust) * 14],
			]),
			1.3,
			0.9,
			"bc",
		),
		ball(3, back + 13 - Math.max(0, thrust) * 15, 2.2, 2.6, "rR"),
	);
	figure.draw(
		ball(15, back + 3, 9, 8, "abc"),
		ball(23, back + 3, 10, 8, "abc"),
		ball(32, back - 1, 11, 10.5, "abc"),
	);
	figure.mark(
		...seam([
			[21, back - 5],
			[19, back + 3],
			[21, back + 10],
		]),
		...seam([
			[30, back - 11],
			[27.5, back],
			[30, back + 9],
		]),
		...rivets([
			[24, back - 2.5],
			[23, back + 2.5],
			[24, back + 7],
			[33, back - 6],
			[31.5, back],
			[33, back + 6],
			[12, back - 1.5],
			[11, back + 4],
		]),
	);
	leg(13.5, stride.back, "abc");
	leg(33, stride.front, "abc");
	let headX = 43 + ahead;
	let headY = back + 1 + low;
	figure.draw(
		limb(
			[
				[35, back - 1],
				[headX - 3, headY - 2],
			],
			7,
			5,
			"abc",
		),
	);
	figure.head([headX - 5, headY - 1], () => {
		figure.draw(
			ball(headX, headY, 5.6, 5.2, "abc"),
			limb(
				[
					[headX + 1, headY + 2],
					[headX + 5.5, headY + 4.5],
				],
				3.8,
				3,
				"bc",
			),
		);
		figure.draw(
			limb(
				curve([
					[headX - 0.5, headY - 4],
					[headX + 4, headY - 7.5],
					[headX + 9.5, headY - 6],
					[headX + 12.5, headY - 9 + low * 0.55],
				]),
				2.3,
				0.6,
				"wed",
			),
		);
		figure.mark(
			pixels(eyeOf(moment), Math.round(headX + 0.5), Math.round(headY - 1.5)),
			pixels(["k"], Math.round(headX + 7), Math.round(headY + 3)),
			...rivets([
				[headX - 3, headY + 2],
				[headX - 2.4, headY - 2.6],
			]),
		);
	});
}

/** A horn of its two, from the front or from behind, to a side. */
function horn(side: number, x: number, y: number, dips: number): Shape {
	return limb(
		curve([
			[x + side * 4, y - 2.5],
			[x + side * 9, y - 3.5],
			[x + side * 12, y - 6 + dips * 0.6],
			[x + side * 10.5, y - 11 + dips * 1.9],
		]),
		2.3,
		0.6,
		"wed",
	);
}

/** The legs from the front or from behind, each one lifted in its turn. */
function drawLegs(figure: Figure, { front }: { front: number }, apart: number, tones: string) {
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, front * side) * 0.6;
		let x = 28 + side * apart;
		figure.draw(
			limb(
				[
					[x, 28],
					[x, 36.5 - lifted],
				],
				3.3,
				2.4,
				tones,
			),
			flat(
				[
					[x - 3.4, 40 - lifted],
					[x - 2.6, 36 - lifted],
					[x + 2.6, 36 - lifted],
					[x + 3.4, 40 - lifted],
				],
				"d",
			),
		);
	}
}

/** The beast from the front, its head before its hump. */
function drawDown(figure: Figure, moment: Moment): void {
	let { isHurt, sink, thrust } = moment;
	let low = lowOf(moment);
	let stride = strideOf(moment);
	drawLegs(figure, { front: -stride.back }, 9, "cc");
	figure.draw(ball(28, 17 + sink, 13, 11.5, "bbc"), ball(28, 25 + sink, 11.5, 8, "c"));
	drawLegs(figure, stride, 7.5, "bbc");
	figure.mark(
		...seam([
			[17, 13 + sink],
			[28, 8.5 + sink],
			[39, 13 + sink],
		]),
		...rivets([
			[20.5, 13.6 + sink],
			[25, 11.4 + sink],
			[31, 11.4 + sink],
			[35.5, 13.6 + sink],
		]),
	);
	let y = 20 + low * 0.8 + Math.max(0, thrust) * 1.5;
	figure.head([28, y - 3], () => {
		let dips = Math.abs(thrust) * 5;
		figure.draw(horn(-1, 28, y, dips), horn(1, 28, y, dips));
		figure.draw(ball(28, y, 7, 6.2, "aab"), ball(28, y + 5.4, 4.8, 4, "bc"));
		figure.mark(
			limb(
				[
					[28, y - 5],
					[28, y + 1.5],
				],
				0.6,
				0.6,
				"k",
			),
			...rivets([
				[26, y - 3.8],
				[30, y - 3.8],
			]),
			pixels(["k..k"], 26, Math.round(y + 4)),
			limb(
				curve([
					[26, y + 6.6],
					[28, y + 9],
					[30, y + 6.6],
				]),
				0.8,
				0.8,
				"y",
			),
		);
		let eye = moment.isTired ? ["kkk", "rrk"] : ["kk..", "rrkk", "yrrk"];
		if (isHurt) eye = eyeOf(moment);
		let top = Math.round(y - 1.5);
		figure.mark(
			pixels(
				eye.map((row) => Array.from(row).reverse().join("")),
				26 - eye[0]!.length,
				top,
			),
			pixels(eye, 30, top),
		);
	});
}

/** The beast from behind: its plates, its tail and the tips of its horns. */
function drawUp(figure: Figure, moment: Moment): void {
	let { sink, thrust } = moment;
	let low = lowOf(moment);
	let stride = strideOf(moment);
	let headY = 12 + low * 0.5;
	figure.head([28, headY + 3], () => {
		let dips = Math.abs(thrust) * 3;
		figure.draw(horn(-1, 28, headY, dips), horn(1, 28, headY, dips));
		figure.draw(ball(28, headY, 6.4, 5.4, "bc"));
	});
	drawLegs(figure, stride, 6.5, "cc");
	figure.draw(ball(28, 17 + sink, 13, 11, "abc"), ball(28, 25 + sink, 11.5, 9, "abc"));
	drawLegs(figure, { front: -stride.back }, 8, "abc");
	figure.mark(
		...seam([
			[16.5, 20 + sink],
			[28, 17 + sink],
			[39.5, 20 + sink],
		]),
		...seam([
			[28, 7 + sink],
			[28, 16.5 + sink],
		]),
		...rivets([
			[20, 21.8 + sink],
			[24.5, 20.4 + sink],
			[31.5, 20.4 + sink],
			[36, 21.8 + sink],
			[24, 12 + sink],
			[32, 12 + sink],
		]),
	);
	let sway = moment.step * 2 + Math.max(0, thrust) * 3;
	figure.draw(
		limb(
			curve([
				[28, 24 + sink],
				[28 + sway * 0.6, 29 + sink],
				[28 + sway, 33 + sink],
			]),
			1.3,
			0.9,
			"bc",
		),
		ball(28 + sway, 34 + sink, 2.2, 2.6, "rR"),
	);
}

/** The iron beast. */
export const ironBeast: CreatureDrawing = {
	...FRAME,
	feet: FEET,
	shadow: 1.7,
	rest: "back",
	draw: (moment) => {
		let figure = new Figure(FRAME.width, FRAME.height);
		if (moment.view === "side") drawSide(figure, moment);
		else if (moment.view === "down") drawDown(figure, moment);
		else drawUp(figure, moment);
		return figure;
	},
	palettes: coatsOf({
		a: "#dce4f0",
		b: "#8c9ab8",
		c: "#525e80",
		d: "#30364e",
		e: "#b8bccc",
		w: "#ffffff",
		k: "#1d1626",
		r: "#e84838",
		R: "#982438",
		y: "#ffe08a",
	}),
};
