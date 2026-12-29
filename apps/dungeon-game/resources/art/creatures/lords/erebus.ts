/**
 * Erebus, the lord of shadow: a cloak with nobody in it, as wide as a door, whose inside is a night with stars. Two
 * long hands float beside it, and a thin moon lies on its hood like a pair of horns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Moment } from "../creature";
import type { Figure as FigureOf, Point } from "../figure";

import { coatsOf } from "../creature";
import { ball, choose, Figure, flat, limb } from "../figure";
import { drawEyes } from "../human";

import { driftOf, isDown, isRaising, lock } from "./parts";

const FRAME = { width: 132, height: 118 } as const;
const FEET: Point = [66, 106];

/** Small stars on the dark, which open like eyes once it is angry. */
function drawStars(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let places: ReadonlyArray<Point> = [
		[-5, 8],
		[6, 14],
		[-2, 22],
		[8, 28],
		[-9, 30],
		[2, 36],
	];
	for (let [index, [across, down]] of places.entries()) {
		let at: Point = [x + across, y + down];
		if (index < moment.phase * 3 && !moment.isTired && !moment.isHurt)
			figure.mark(ball(...at, 3.2, 1.9, "x"), ball(...at, 1, 1.8, "o"));
		else
			figure.mark(
				ball(
					...at,
					0.9 + ((index + moment.frame) % 2) * 0.5,
					0.9 + ((index + moment.frame) % 2) * 0.5,
					"w",
				),
			);
	}
}

/** The cloak: two wings of cloth that open over the night inside, torn where they touch the floor. */
function drawCloak(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { isTired, phase, thrust, view } = moment;
	let { lean, sway } = driftOf(moment);
	let open = choose(
		0,
		[isTired, -5],
		[thrust < 0 || isRaising(moment), 11 + phase * 2],
		[thrust > 0, 6],
	);
	let isSide = view === "side";
	let wide = (isSide ? 19 : 25) + open;
	let foot = FEET[1] - (isTired ? 0 : 3);
	let hem = Array.from({ length: 9 }, (_, index): Point => {
		let share = index / 8;
		return [
			x + lean * 1.4 + wide * (1 - share * 2) + sway * (index % 2),
			foot - (index % 2 === 0 ? 0 : 9),
		];
	});
	let front = isSide ? 7 : 0;
	figure.draw(
		flat(
			[
				[x - 6, y - 12],
				[x + 6, y - 12],
				[x + 15 + open * 0.4, y - 4],
				[x + wide * 0.86, y + 22],
				...hem,
				[x - wide * 0.86, y + 22],
				[x - 15 - open * 0.4, y - 4],
			],
			"b",
		),
	);
	figure.mark(
		limb(
			[
				[x - 13, y],
				[x - wide * 0.7, y + 24],
				[x - wide * 0.8 + sway, foot - 12],
			],
			1.4,
			1,
			"a",
		),
		limb(
			[
				[x + 14, y + 2],
				[x + wide * 0.74, y + 24],
				[x + wide * 0.76 + sway, foot - 12],
			],
			2.2,
			1.6,
			"c",
		),
	);
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x - 4, y - 4],
					[x - 7, y + 20],
					[x - 5, foot - 12],
				],
				1,
				1,
				"c",
			),
			limb(
				[
					[x + 5, y - 4],
					[x + 9, y + 20],
					[x + 7, foot - 12],
				],
				1.4,
				1.4,
				"c",
			),
		);
		return;
	}
	let inside = (isSide ? 8 : 11) + open * 0.6;
	figure.mark(
		flat(
			[
				[x + front - 4, y - 6],
				[x + front + 5, y - 6],
				[x + front + inside, y + 18],
				[x + front + inside * 0.9 + sway, foot - 5],
				[x + front, foot - 9],
				[x + front - inside * 0.9 + sway, foot - 5],
				[x + front - inside, y + 18],
			],
			"k",
		),
		limb(
			[
				[x + front - 5, y - 6],
				[x + front - inside, y + 18],
				[x + front - inside * 0.9 + sway, foot - 6],
			],
			0.8,
			0.8,
			"e",
		),
		limb(
			[
				[x + front + 5, y - 6],
				[x + front + inside, y + 18],
				[x + front + inside * 0.9 + sway, foot - 6],
			],
			0.8,
			0.8,
			"e",
		),
	);
	drawStars(figure, [x + front, y], moment);
	figure.draw(ball(x + front, y - 6, 3.4, 3.4, "yY"));
}

/** Its hood over two eyes, with the moon on it. */
function drawHood(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let front = isSide ? 4 : 0;
	figure.draw(
		flat(
			[
				[x - 25, y - 24],
				[x - 19, y - 12],
				[x - 9, y - 5],
				[x + 9, y - 5],
				[x + 19, y - 12],
				[x + 25, y - 24],
				[x + 13, y - 14],
				[x, y - 11],
				[x - 13, y - 14],
			],
			moment.phase > 1 ? "w" : "y",
		),
	);
	figure.draw(
		ball(x, y, 13, 12.4, "abc"),
		flat(
			[
				[x - 11, y + 3],
				[x + 11, y + 3],
				[x + 14, y + 13],
				[x - 14, y + 13],
			],
			"b",
		),
		lock(
			[
				[x - 2, y - 9],
				[x - 7, y - 13],
				[x - 11, y - 12 + (moment.frame % 2)],
			],
			4.4,
			"ab",
		),
	);
	if (moment.view === "up") return;
	figure.mark(ball(x + front, y + 2, isSide ? 8.4 : 9.4, 8.6, "k"));
	drawEyes(figure, [x + front + (isSide ? 1 : 0), y], moment, ["xx..", "xxxx", ".xx."], 2);
	if (moment.thrust > 0 || isRaising(moment)) figure.mark(ball(x + front, y + 7.4, 3, 1.6, "f"));
}

/** A long hand that belongs to nobody. */
function drawHand(
	figure: FigureOf,
	[x, y]: Point,
	side: number,
	{ frame, isTired, thrust }: Moment,
): void {
	let spread = choose(3.2, [thrust < 0, 4.6], [isTired, 2]);
	let way = choose(1, [thrust < 0, -1]);
	figure.draw(
		...[-1.5, -0.5, 0.5, 1.5].map((share) =>
			lock(
				[
					[x + share * 3, y + way * 2],
					[x + share * spread * 1.6, y + way * 9],
					[x + share * spread * 1.3 + (frame % 2) * 0.6, y + way * 17],
				],
				2.2,
				"eF",
			),
		),
		lock(
			[
				[x - side * 4, y],
				[x - side * 10, y + way * 4],
				[x - side * 9, y + way * 10],
			],
			2.2,
			"eF",
		),
	);
	figure.draw(ball(x, y, 6, 5, "eF"));
	figure.draw(
		flat(
			[
				[x - 6, y - way * 3],
				[x + 6, y - way * 3],
				[x + 8, y - way * 11],
				[x + 3, y - way * 8],
				[x, y - way * 13],
				[x - 4, y - way * 8],
				[x - 8, y - way * 11],
			],
			"b",
		),
	);
}

/** Where a hand is in a moment. */
function handAt(moment: Moment, side: number): Point {
	let { frame, isTired, step, thrust, view } = moment;
	let [x, y] = FEET;
	let isSide = view === "side";
	let isUp = isRaising(moment);
	let sway = (frame % 2 === 0 ? 1.4 : -1.4) * side + step * side * 2;
	let rest: Point = isSide ? [x + (side > 0 ? 27 : -24), y - 40] : [x + side * 39, y - 42];
	let up: Point = isSide ? [x + (side > 0 ? 27 : -20), y - 74] : [x + side * 41, y - 74];
	let far: Point = isSide
		? [x + (side > 0 ? 46 : 34), y - (side > 0 ? 38 : 46)]
		: [x + side * 17, y - (view === "up" ? 82 : 25)];
	if (isTired) return [rest[0], y - 22];
	if (isUp) return up;
	let goal = thrust < 0 ? up : far;
	let share = Math.abs(thrust);
	return [
		rest[0] + (goal[0] - rest[0]) * share,
		rest[1] + (goal[1] - rest[1]) * share + (share === 0 ? sway : 0),
	];
}

/** What stays of it: an empty cloak on the floor and the moon that was on it. */
function drawRags(figure: FigureOf): Figure {
	let [x, y] = FEET;
	figure.draw(
		flat(
			[
				[x - 36, y],
				[x - 28, y - 9],
				[x - 14, y - 14],
				[x + 4, y - 11],
				[x + 16, y - 16],
				[x + 30, y - 8],
				[x + 37, y],
				[x + 22, y - 2],
				[x + 12, y + 1],
				[x, y - 2],
				[x - 13, y + 1],
				[x - 24, y - 2],
			],
			"b",
		),
	);
	figure.mark(
		limb(
			[
				[x - 26, y - 6],
				[x - 10, y - 9],
				[x + 6, y - 5],
			],
			1.2,
			0.8,
			"a",
		),
		limb(
			[
				[x + 10, y - 9],
				[x + 22, y - 6],
			],
			1.4,
			1,
			"c",
		),
	);
	figure.draw(
		flat(
			[
				[x - 20, y - 27],
				[x - 15, y - 17],
				[x - 6, y - 11],
				[x + 6, y - 11],
				[x + 15, y - 17],
				[x + 20, y - 27],
				[x + 10, y - 18],
				[x, y - 15],
				[x - 10, y - 18],
			],
			"y",
		),
	);
	return figure;
}

/** Draws it in a moment. */
function drawErebus(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	if (isDown(moment)) return drawRags(figure);
	let [x, y] = FEET;
	let { isHurt, isTired, sink, thrust, view } = moment;
	let push = view === "side" ? choose(thrust * 4, [isHurt, -4]) : 0;
	let neck: Point = [x + push, y - 58 + sink + (isTired ? 9 : 0)];
	let isSide = view === "side";
	let isBehind = view === "up" && thrust > 0;
	for (let side of [-1, 1])
		if (isBehind || (isSide && side < 0)) drawHand(figure, handAt(moment, side), side, moment);
	drawCloak(figure, neck, moment);
	figure.head([neck[0], neck[1] - 6], () =>
		drawHood(figure, [neck[0] + (isSide ? 2 : 0), neck[1] - 18 + (isTired ? 3 : 0)], moment),
	);
	for (let side of [-1, 1])
		if (!isBehind && !(isSide && side < 0)) drawHand(figure, handAt(moment, side), side, moment);
	return figure;
}

/** The lord of shadow. */
export const EREBUS: StyleCreature = {
	head: 91,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2,
		rest: null,
		extras: ["drink"],
		draw: drawErebus,
		palettes: coatsOf({
			a: "#6c5490",
			b: "#40305c",
			c: "#281c3c",
			e: "#a888d0",
			f: "#c868e0",
			F: "#6c4c98",
			k: "#100c20",
			x: "#f080ff",
			y: "#f4e8b0",
			Y: "#b09868",
		}),
	},
};
