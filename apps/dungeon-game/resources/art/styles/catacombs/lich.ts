/**
 * The Lich: a king of the ice who kept his robes, his crown of rays and a beard of frost. His staff holds a cold
 * flame, which he lifts over whoever fell near him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { Grid } from "../../sprite";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import {
	ball,
	choose,
	Figure,
	flat,
	limb,
	pixels,
	reach,
	rod,
	shaped,
} from "../../creatures/figure";

/** The size of his picture and the place of his feet. */
const SIZE = { width: 64, height: 60 } as const;
const FEET: Point = [32, 53];

/** Places around a hand or a foot, by how far they are ahead of it and to its side as it points. */
function around([x, y]: Point, angle: number, places: ReadonlyArray<Point>): Point[] {
	let turn = (angle * Math.PI) / 180;
	let [sin, cos] = [Math.sin(turn), Math.cos(turn)];
	return places.map(([ahead, across]) => [
		x + sin * ahead + cos * across,
		y - cos * ahead + sin * across,
	]);
}

/** The joints of an arm, whose elbow goes out behind it: shoulder, upper arm, elbow, forearm and wrist. */
function jointsOf(from: Point, to: Point, bend: number): Point[] {
	let [dx, dy] = [to[0] - from[0], to[1] - from[1]];
	let long = Math.hypot(dx, dy) || 1;
	let on = (share: number, out: number): Point => [
		from[0] + dx * share - (dy / long) * out,
		from[1] + dy * share + (dx / long) * out,
	];
	return [from, on(0.24, bend * 0.6), on(0.5, bend), on(0.76, bend * 0.6), to];
}

/** The way an elbow bends: behind the body from the side, and away from it otherwise. */
function bendOf(from: Point, to: Point, side: number, isSide: boolean): number {
	if (isSide) return 1;
	return to[1] < from[1] ? side : -side;
}

/** The place of a shoulder: to each side of the chest, or in the middle of it from the side. */
function shoulderOf(moment: Moment, side: number, tall: number, wide: number): Point {
	let { isHurt, sink, thrust, view } = moment;
	let isSide = view === "side";
	let push = isSide ? Math.round(isHurt ? -2 : thrust * 2) : 0;
	return [FEET[0] + push + (isSide ? 0 : side * wide), FEET[1] + sink - tall];
}

/** A small grid of keys that is asked only where it is, which keeps a large drawing quick. */
function spots(grid: Grid, x: number, y: number): Shape {
	let box = { left: x, top: y, right: x + grid[0]!.length, bottom: y + grid.length };
	return Object.assign(pixels(grid, x, y), { box });
}

/** The crown: a gold band with rays of ice, taller at the middle. */
function drawCrown(figure: Figure, [x, y]: Point, { view }: Moment): void {
	for (let index of [-2, 2, -1, 1, 0]) {
		let foot: Point = [x + index * 2.7, y - 4];
		let tip = reach(foot, index * 15, 12 - Math.abs(index) * 2.4);
		figure.draw(
			flat([[foot[0] - 1.9, foot[1]], tip, [foot[0] + 1.9, foot[1]]], index > 0 ? "j" : "i"),
		);
	}
	figure.draw(
		limb(
			[
				[x - 6, y - 4],
				[x, y - 3.2],
				[x + 6, y - 4],
			],
			1.5,
			1.5,
			"de",
		),
	);
	if (view === "up") return;
	figure.mark(spots(["q"], Math.round(x + (view === "side" ? 3 : -0.5)), Math.round(y - 4)));
}

/** The beard, frozen into long points that sway as he moves. */
function drawBeard(figure: Figure, [x, y]: Point, { frame, view }: Moment): void {
	let front = view === "side" ? 3 : 0;
	let sway = frame % 2 === 0 ? 0 : 0.8;
	for (let [across, long, key] of [
		[-3.4, 7, "i"],
		[3.4, 6, "j"],
		[0, 11, "i"],
	] as const)
		figure.draw(
			flat(
				[
					[x + front + across - 2, y + 4],
					[x + front + across + 2, y + 4],
					[x + front + across * 0.7 + sway, y + 4 + long],
				],
				key,
			),
		);
}

/** The lights in the sockets, which sink while he rests and go out when he is hurt. */
function drawSockets(figure: Figure, [x, y]: Point, { isHurt, isTired, view }: Moment): void {
	let light = isHurt ? "o" : "x";
	let eye = isTired ? ["ooo", "ooo", `o${light}o`] : ["ooo", `o${light}${light}`, "ooo"];
	let places = view === "side" ? [2, 6] : [-4, 1];
	for (let [index, at] of places.entries())
		figure.mark(
			spots(
				index === 1 && view === "side" ? eye.map((row) => row.slice(0, 2)) : eye,
				Math.round(x + at),
				Math.round(y - 1),
			),
		);
	figure.mark(spots(["o"], Math.round(x + (view === "side" ? 6 : -0.5)), Math.round(y + 2.4)));
}

/** His head: a long skull under the crown, and white hair down his back. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { thrust, view } = moment;
	if (view === "up") {
		figure.draw(ball(x, y, 6.4, 6, "sS"));
		for (let across of [-4.4, 4.4, 0])
			figure.draw(
				flat(
					[
						[x + across - 2.6, y - 2],
						[x + across + 2.6, y - 2],
						[x + across * 1.2, y + 12 - Math.abs(across) * 0.6],
					],
					across > 0 ? "j" : "i",
				),
			);
		drawCrown(figure, [x, y], moment);
		return;
	}
	let front = view === "side" ? 2 : 0;
	if (view === "side")
		figure.draw(
			flat(
				[
					[x - 6, y - 3],
					[x - 1, y - 2],
					[x - 4, y + 6],
					[x - 8, y + 10],
				],
				"j",
			),
		);
	drawBeard(figure, [x, y + (thrust === 0 ? 0 : 1.4)], moment);
	figure.draw(
		ball(x + front, y + 3.4 + (thrust === 0 ? 0 : 1.2), 4.2, 2.6, "sS"),
		ball(x, y - 0.6, 6.4, 5.6, "sS"),
	);
	drawSockets(figure, [x, y], moment);
	figure.mark(
		spots([thrust === 0 ? "ososo" : "ooooo"], Math.round(x - 2.5 + front), Math.round(y + 4)),
	);
	drawCrown(figure, [x, y], moment);
}

/** The robe: a wide bell of frost blue with a gold stole, and shoulders of gold and ice. */
function drawRobe(figure: Figure, [x, y]: Point, { frame, step, view }: Moment): void {
	let floor = FEET[1] - 0.5;
	let wave = frame % 2 === 0 ? 0.7 : 0;
	let isSide = view === "side";
	let [left, right] = [x - (isSide ? 12 : 11.4) - step, x + (isSide ? 9 : 11.4) + step];
	figure.draw(
		flat(
			[
				[x - 6, y - 6],
				[x + 6, y - 6],
				[right, floor - 1.4],
				[x + 5, floor + wave],
				[x, floor - 1],
				[x - 6, floor + 0.7 - wave],
				[left, floor - 1.4],
			],
			"b",
		),
		flat(
			[
				[x - 6, y - 6],
				[x - 1, y - 6],
				[x - 6.6, floor - 1],
				[left, floor - 1.4],
			],
			"a",
		),
		flat(
			[
				[x + 3, y - 6],
				[x + 6, y - 6],
				[right, floor - 1.4],
				[x + 6, floor - 0.6],
			],
			"c",
		),
	);
	figure.mark(
		limb(
			[
				[left + 0.6, floor - 2.4],
				[x, floor - 3],
				[right - 0.6, floor - 2.4],
			],
			1,
			1,
			"e",
		),
	);
	if (view === "up") return;
	let front = isSide ? 4 : 0;
	figure.mark(
		flat(
			[
				[x - 2 + front, y - 6],
				[x + 2 + front, y - 6],
				[x + 3 + front, floor - 3],
				[x - 3 + front, floor - 3],
			],
			"d",
		),
		limb(
			[
				[x + front + 1.6, y - 6],
				[x + front + 2.2, floor - 3],
			],
			0.6,
			0.6,
			"e",
		),
		spots([".q.", "qqq", ".q."], Math.round(x + front - 1.5), Math.round(floor - 8)),
	);
}

/** The cape down his back, with the mark of his house: a star of ice in gold. */
function drawCape(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let floor = FEET[1] - 1;
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x + 1, y - 7],
					[x - 6, y - 7],
					[x - 13 - step, floor - 2],
					[x - 9, floor],
					[x - 2, floor - 1],
				],
				"c",
			),
		);
		return;
	}
	figure.draw(
		flat(
			[
				[x - 6, y - 7],
				[x + 6, y - 7],
				[x + 12, floor - 3 + step],
				[x + 6, floor - 1.6],
				[x, floor],
				[x - 6, floor - 1.6],
				[x - 12, floor - 3 - step],
			],
			"c",
		),
	);
	if (view === "down") return;
	figure.mark(
		flat(
			[
				[x - 6, y - 6],
				[x - 3, y - 6],
				[x - 8, floor - 3],
				[x - 11, floor - 4],
			],
			"b",
		),
	);
	for (let turn of [0, 60, 120, 180, 240, 300])
		figure.mark(limb([[x, y + 7], reach([x, y + 7], turn, 4)], 0.7, 0.5, "d"));
}

/** A shoulder of gold with a spike of ice. */
function drawShoulders(figure: Figure, [x, y]: Point, { view }: Moment): void {
	for (let side of view === "side" ? [0] : [-1, 1]) {
		let at: Point = [x + side * 8, y - 5.4];
		figure.draw(
			flat(
				[
					[at[0] - 2.4, at[1] - 1],
					[at[0] + side * 4 - (side === 0 ? 4 : 0), at[1] - 7],
					[at[0] + 2.4, at[1] - 1],
				],
				side > 0 ? "j" : "i",
			),
		);
		figure.draw(ball(at[0], at[1], 4, 3, "def"));
	}
}

/** A flame that gives cold: white at its heart, and as tall as the spell is near. */
function drawFlame(figure: Figure, [x, y]: Point, tall: number, { frame }: Moment): void {
	let lean = frame % 2 === 0 ? 1.4 : -1.4;
	let layerOf = (size: number, key: string): Shape[] => [
		ball(x, y - tall * 0.3 * size, tall * 0.46 * size, tall * 0.4 * size, key),
		flat(
			[
				[x - tall * 0.44 * size, y - tall * 0.34 * size],
				[x + lean * size, y - tall * 1.3 * size],
				[x + tall * 0.44 * size, y - tall * 0.34 * size],
			],
			key,
		),
	];
	figure.mark(...layerOf(1, "Q"), ...layerOf(0.72, "q"), ...layerOf(0.4, "w"));
}

/** The staff: gold horns around the flame, on a shaft pale as bone. */
function drawStaff(figure: Figure, hand: Point, angle: number, moment: Moment): void {
	let { isHurt, pose, thrust } = moment;
	if (pose === "fall" && moment.frame === 1) return;
	figure.draw(rod(hand, angle, -13, 10, 1.1, "tT"));
	let bowl = reach(hand, angle, 11);
	let tall = choose(6, [isHurt, 3.4], [thrust < 0, 8 - thrust * 3.4], [thrust > 0, 8]);
	drawFlame(figure, reach(bowl, angle, 2), tall, moment);
	for (let side of [-1, 1])
		figure.draw(
			limb(
				[bowl, reach(bowl, angle + side * 68, 4.4), reach(bowl, angle + side * 38, 6.4)],
				1.1,
				0.7,
				"de",
			),
		);
}

/** An arm in its robe: narrow at the elbow, and then open like a bell with a golden edge, with the hand in the dark of it. */
function drawSleeve(figure: Figure, side: number, hand: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let from = shoulderOf(moment, side, 15, 8.2);
	let to: Point = [hand[0], hand[1] + 2.8];
	let joints = jointsOf(from, to, bendOf(from, to, side, isSide) * 2.4);
	let [elbow, end] = [joints[2]!, joints[4]!];
	let angle = (Math.atan2(end[0] - elbow[0], elbow[1] - end[1]) * 180) / Math.PI;
	let low = Math.sin((angle * Math.PI) / 180) >= 0 ? 1 : -1;
	figure.draw(
		flat(
			around(end, angle, [
				[-0.6, -2],
				[2.6, -2.8],
				[4.6, -1.6],
				[4.6, 1.8],
				[2.4, 2.8],
				[-0.6, 2],
			]),
			"s",
		),
	);
	figure.draw(
		shaped(joints.slice(0, 4), [3, 3, 1.9, 2.6], "abc"),
		flat(
			around(end, angle, [
				[-4.4, low * -1.6],
				[1, low * -3],
				[0.4, low * 6.4],
				[-4.4, low * 1.6],
			]),
			"b",
		),
		flat(
			around(end, angle, [
				[-0.4, low * -2.9],
				[1, low * -3],
				[0.4, low * 6.4],
				[-1.4, low * 5.8],
			]),
			"e",
		),
	);
}

const BUILD: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 5.4, width: 1, apart: 3, tones: "c", foot: "c" },
	torso: { width: 7, height: 8, tones: "abc" },
	arm: { length: 9, width: -0.351, tones: "b", hand: "b" },
	shoulders: 7.4,
	neck: 5.4,
	style: "cast",
	back: drawCape,
	clothes: (figure, at, moment) => {
		drawRobe(figure, at, moment);
		drawShoulders(figure, at, moment);
	},
	head: drawHead,
	held: (figure, hand, angle, moment) => {
		drawStaff(figure, [hand[0], hand[1] + 2.8], angle, moment);
		drawSleeve(figure, moment.view === "up" ? 1 : -1, hand, moment);
	},
	other: (figure, hand, _angle, moment) =>
		drawSleeve(figure, moment.view === "up" ? -1 : 1, hand, moment),
};

/** The Lich. */
export const LICH: StyleCreature = {
	head: 42,
	drawing: {
		...SIZE,
		feet: FEET,
		shadow: 1.3,
		rest: "side",
		draw: (moment) => drawBiped(new Figure(SIZE.width, SIZE.height), BUILD, moment),
		palettes: coatsOf({
			a: "#c4e8f8",
			b: "#74a8d4",
			c: "#40648c",
			d: "#ffe894",
			e: "#d49838",
			f: "#885428",
			s: "#f4f0e0",
			S: "#b4b0b8",
			i: "#ffffff",
			j: "#b8d0e8",
			t: "#d8d4e4",
			T: "#8c88a4",
			q: "#80f4ff",
			Q: "#3094e0",
			x: "#40f0ff",
		}),
	},
};
