/**
 * The Fishman: a fish that learned to walk, with a wide mouth, fins on its head and its arms, a skirt of kelp and a
 * harpoon it leaps behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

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

/** The middle of the figure and the line of its feet. */
const FEET: Point = [28, 42];

/** A round fish eye, or the cross of a hurt one. */
function drawEye(figure: Figure, [x, y]: Point, { isHurt, isTired }: Moment): void {
	figure.draw(ball(x, y, 2.5, 2.5, isTired ? "bc" : "x"));
	if (isHurt) figure.mark(pixels(["o.o", ".o.", "o.o"], Math.round(x - 1.5), Math.round(y - 1.5)));
	else if (isTired)
		figure.mark(
			limb(
				[
					[x - 1.6, y + 0.6],
					[x + 1.6, y + 0.6],
				],
				0.6,
				0.6,
				"o",
			),
		);
	else figure.mark(ball(x + 0.2, y, 1.1, 1.5, "o"));
}

/** Its head from the side: a snout that ends in a pout, and a gill. */
function drawProfile(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isOpen = moment.thrust > 0;
	let droop = moment.isHurt || moment.isTired ? 3 : 0;
	figure.draw(
		flat(
			[
				[x + 2, y - 4],
				[x - 2, y - 11 + droop],
				[x - 5, y - 7.6 + droop],
				[x - 10, y - 8 + droop],
				[x - 7.6, y - 3],
				[x - 10, y + 2],
				[x - 4, y + 3],
			],
			"e",
		),
	);
	figure.mark(
		limb(
			[
				[x - 2, y - 3],
				[x - 7, y - 6 + droop],
			],
			0.5,
			0.5,
			"d",
		),
		limb(
			[
				[x - 3, y - 1],
				[x - 8, y + 0.6],
			],
			0.5,
			0.5,
			"d",
		),
	);
	if (isOpen)
		figure.draw(
			limb(
				[
					[x + 2, y + 4],
					[x + 7, y + 5.6],
				],
				2,
				1.5,
				"yY",
			),
		);
	figure.draw(
		ball(x, y, 6.6, 5.8, "abc"),
		limb(
			[
				[x + 2, y + 0.6],
				[x + 7, y + 1],
			],
			4.2,
			2.6,
			"abc",
		),
	);
	figure.mark(ball(x + 3, y + 4, 5, 1.7, "yY"));
	figure.mark(
		limb(
			[
				[x + 4, y + 2.8],
				[x + 9.6, y + 1.8],
			],
			0.6,
			0.6,
			"o",
		),
	);
	figure.mark(
		limb(
			[
				[x - 2.4, y - 1.6],
				[x - 3.4, y + 1],
				[x - 2.4, y + 3.4],
			],
			0.6,
			0.6,
			"c",
		),
	);
	drawEye(figure, [x + 3, y - 2], moment);
}

/** Its head from the front, eyes to the sides of a wide mouth, or from behind with the sail of its back. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let droop = isHurt || isTired ? 3 : 0;
	for (let side of [-1, 1]) {
		figure.draw(
			flat(
				[
					[x + side * 5, y - 2],
					[x + side * 11.6, y - 5 + droop],
					[x + side * 10, y - 1 + droop],
					[x + side * 12, y + 2 + droop],
					[x + side * 5, y + 3.6],
				],
				"e",
			),
		);
		figure.mark(
			limb(
				[
					[x + side * 6, y],
					[x + side * 10.6, y - 3.4 + droop],
				],
				0.5,
				0.5,
				"d",
			),
		);
	}
	let tall = y - 11.6 + droop * 0.8;

	figure.draw(ball(x, y, 7, 6, "abc"));
	figure.draw(
		flat(
			[
				[x - 1.3, y - 2],
				[x - 2, tall + 3],
				[x, tall + 0.6],
				[x + 2, tall + 3],
				[x + 1.3, y - 2],
			],
			"e",
		),
	);
	figure.mark(
		limb(
			[
				[x, y - 3],
				[x, tall + 3],
			],
			0.5,
			0.5,
			"d",
		),
	);
	if (view === "up") {
		for (let down of [-4, 0, 4])
			figure.draw(
				flat(
					[
						[x - 2, y + down + 2],
						[x, y + down - 3],
						[x + 2, y + down + 2],
					],
					"e",
				),
			);
		for (let side of [-1, 1])
			figure.mark(
				limb(
					[
						[x + side * 4.4, y - 1],
						[x + side * 3.6, y + 3],
					],
					0.6,
					0.6,
					"c",
				),
			);
		return;
	}
	figure.mark(ball(x, y + 3.6, 5.8, 2.6, "yY"));
	if (thrust > 0) figure.mark(ball(x, y + 3, 3.4, 2, "o"));
	else
		figure.mark(
			limb(
				[
					[x - 4.6, y + 3.8],
					[x, y + 2.2],
					[x + 4.6, y + 3.8],
				],
				0.6,
				0.6,
				"o",
			),
		);
	for (let side of [-1, 1]) drawEye(figure, [x + side * 5, y - 2], moment);
}

/** Its head, from wherever it is seen. */
function drawHead(figure: Figure, at: Point, moment: Moment): void {
	if (moment.view === "side") drawProfile(figure, at, moment);
	else drawFace(figure, at, moment);
}

/** The strands of kelp around its waist. */
function drawKelp(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let wide = view === "side" ? 4.4 : 5.6;
	for (let index of [0, 4, 1, 3, 2]) {
		let across = (index / 2 - 1) * wide;
		figure.draw(
			limb(
				[
					[x + across * 0.8, y + 1.6],
					[x + across * 1.15 - step * 0.6, y + 4.4 + (index % 2) * 1.4],
				],
				1.4,
				0.9,
				index % 2 === 0 ? "kK" : "KK",
			),
		);
	}
	figure.mark(
		limb(
			[
				[x - wide, y + 1.6],
				[x + wide, y + 1.6],
			],
			0.8,
			0.8,
			"k",
		),
	);
}

/** Its harpoon, with a barb on each side of the point. */
function drawHarpoon(
	figure: Figure,
	hand: Point,
	held: number,
	{ pose, thrust, view }: Moment,
): void {
	if (pose === "fall") return;
	let angle = view === "side" && thrust === 0 ? held + 24 : held;
	figure.draw(rod(hand, angle, -9, 12, 0.9, "tT"));
	let tip = reach(hand, angle, 17);
	let neck = reach(hand, angle, 12);
	figure.draw(
		flat(
			[tip, reach(neck, angle + 115, 3.4), reach(neck, angle, 1), reach(neck, angle - 115, 3.4)],
			"w",
		),
	);
	figure.mark(rod(hand, angle, 9.4, 10.6, 1.2, "g"));
}

/** The middle between two joints, where a muscle swells. */
function halfway([fromX, fromY]: Point, [toX, toY]: Point): Point {
	return [(fromX + toX) / 2, (fromY + toY) / 2];
}

/** The angle from a joint to the next, in degrees from the top. */
function angleTo([fromX, fromY]: Point, [toX, toY]: Point): number {
	return (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI + 90;
}

/** The fin of its back, which is seen from behind and from its side. */
function drawFin(figure: Figure, [x, y]: Point, { view }: Moment): void {
	if (view === "up")
		figure.draw(
			flat(
				[
					[x - 1.6, y - 5],
					[x - 2.4, y + 1],
					[x, y + 3.4],
					[x + 2.4, y + 1],
					[x + 1.6, y - 5],
				],
				"e",
			),
		);
	if (view === "side")
		figure.draw(
			flat(
				[
					[x - 2, y - 5],
					[x - 8, y - 3],
					[x - 6.4, y],
					[x - 8, y + 3],
					[x - 2, y + 3],
				],
				"e",
			),
		);
}

/** Its pale belly over the skirt of kelp. */
function drawClothes(figure: Figure, at: Point, moment: Moment): void {
	if (moment.view !== "up")
		figure.mark(ball(at[0] + (moment.view === "side" ? 2 : 0), at[1] - 0.6, 3.4, 3.6, "yY"));
	drawKelp(figure, at, moment);
}

/** An arm with a fin that opens from its forearm as a fan, and a webbed hand of three points. */
function drawArm(figure: Figure, from: Point, wrist: Point, side: number, isSide: boolean): void {
	let middle = halfway(from, wrist);
	let elbow: Point = isSide
		? [middle[0] - 1.8, middle[1] + 2.4]
		: [middle[0] + side * 2.6, middle[1] + 0.4];
	let away = isSide ? -1 : side;
	let low = halfway(elbow, wrist);
	let angle = angleTo(elbow, wrist);
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across);
	figure.draw(
		flat(
			[
				elbow,
				[elbow[0] + away * 4.6, elbow[1] - 2],
				[elbow[0] + away * 3.6, elbow[1] + 0.8],
				[elbow[0] + away * 4.4, elbow[1] + 3],
				low,
			],
			"e",
		),
	);
	figure.draw(
		flat(
			[at(-0.8, -1), at(-0.8, 1), at(3, 3.4), at(2.8, 1.4), at(4.4, 0), at(2.8, -1.4), at(3, -3.4)],
			"a",
		),
	);
	figure.draw(shaped([from, elbow, low, wrist], [2.3, 1.1, 2.1, 0.9], "abc"));
}

/** A leg with a round thigh and a thin shin, on a flipper that opens in three toes. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, side: number, isSide: boolean): void {
	let knee: Point = isSide ? [halfway(hip, [x, y])[0] + 1.6, y - 4] : [x + side * 0.6, y - 4];
	figure.draw(shaped([hip, knee, [x, y - 1.4]], [2.8, 2.2, 1], "bc"));
	let toes: Point[] = isSide
		? [
				[x - 2, y - 1.4],
				[x + 1, y - 2],
				[x + 5.6, y - 1.4],
				[x + 4.4, y - 0.4],
				[x + 6, y + 0.6],
				[x - 2, y + 0.6],
			]
		: [
				[x - 1.2, y - 2],
				[x + 1.2, y - 2],
				[x + 3.8, y + 0.6],
				[x + 1.6, y - 0.1],
				[x, y + 1],
				[x - 1.6, y - 0.1],
				[x - 3.8, y + 0.6],
			];
	figure.draw(flat(toes, "d"));
	figure.mark(
		limb(
			[
				[x, y - 1],
				[x + (isSide ? 3.6 : 0), y - 0.4],
			],
			0.5,
			0.5,
			"e",
		),
	);
}

/** Where a wrist is from its shoulder, and the angle of what the hand holds. */
interface Grip {
	at: Point;
	angle: number;
}

/** The hand it strikes with: at rest, gathered, halfway and struck. */
const GRIPS: Readonly<Record<Moment["view"], readonly [Grip, Grip, Grip, Grip]>> = {
	down: [
		{ at: [-4, 3.6], angle: 0 },
		{ at: [-3.6, -2.2], angle: 180 },
		{ at: [-2.6, 3.8], angle: 180 },
		{ at: [-0.6, 7.4], angle: 180 },
	],
	side: [
		{ at: [7.2, 2.9], angle: 0 },
		{ at: [-5.4, 0.6], angle: 90 },
		{ at: [3.8, 1], angle: 90 },
		{ at: [8, 1.3], angle: 90 },
	],
	up: [
		{ at: [4.6, 3.5], angle: 0 },
		{ at: [4, 3.2], angle: 0 },
		{ at: [2.6, -3.2], angle: 0 },
		{ at: [1, -8], angle: 0 },
	],
};

/** Where the hand it strikes with is in a moment; a blow it takes moves it a little towards its gathering. */
function gripOf({ thrust, view }: Moment): Grip {
	let [rest, gathered, half, struck] = GRIPS[view];
	if (thrust > 0) return thrust < 1 ? half : struck;
	let mix = (from: number, to: number): number => from + (to - from) * -thrust;
	return {
		at: [mix(rest.at[0], gathered.at[0]), mix(rest.at[1], gathered.at[1])],
		angle: mix(rest.angle, gathered.angle),
	};
}

/** Its two legs, in step, with the feet apart when it strikes or staggers. */
function drawLegs(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, step, thrust, view }: Moment,
	leap: number,
): void {
	let floor = FEET[1] - leap;
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let wide = (thrust > 0 || isHurt ? 0.8 : 0) + 4;
		let foot: Point = [
			FEET[0] + (isSide ? side * 1.4 + stride * 3 : side * wide) - (isSide ? leap * 0.7 : 0),
			floor - choose(Math.max(0, stride) * 1.6, [leap > 0, side > 0 ? 4 : 1.5]),
		];
		drawLeg(figure, [x + side * (isSide ? 0.8 : 2.8), y + 3.6], foot, side, isSide);
	}
}

/** Draws its pieces in the order that they cover each other from where it is seen. */
function drawBody(figure: Figure, moment: Moment, leap: number): Figure {
	let floor = FEET[1] - leap;
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	let push = isSide ? choose(Math.round(thrust * 2), [isHurt, -2]) : 0;
	let middle: Point = [FEET[0] + push, floor - 10.4 + sink];
	let shoulder = middle[1] - 3;
	let place = (side: number, [across, down]: Point): readonly [Point, Point] => {
		let from: Point = [middle[0] + (isSide ? 0 : side * 4.9), shoulder];
		return [from, [from[0] + across, from[1] + down]];
	};
	let strike = (): void => {
		let grip = gripOf(moment);
		let [from, wrist] = place(turn, grip.at);
		drawHarpoon(figure, wrist, grip.angle, moment);
		drawArm(figure, from, wrist, turn, isSide);
	};
	let follow = (): void =>
		drawArm(
			figure,
			...place(-turn, isSide ? [-0.8 - step * 2, 5.4] : [-turn * 2.8, 5.6]),
			-turn,
			isSide,
		);
	let isBehind = view === "up" && thrust > 0;
	let isRaised = thrust < 0;
	if (view !== "up") drawFin(figure, middle, moment);
	if (isBehind) strike();
	if (isSide) follow();
	drawLegs(figure, middle, moment, leap);
	figure.draw(ball(...middle, isSide ? 4.6 : 5.4, 5, "abc"));
	drawClothes(figure, middle, moment);
	if (isRaised) strike();
	if (!isSide) follow();
	if (view === "up") drawFin(figure, middle, moment);
	let head: Point = [
		middle[0] + choose(0, [isSide && isHurt, -1], [isSide, 1]),
		shoulder - 7 * (isTired ? 0.8 : 1) + (thrust > 0 && view !== "up" ? 1 : 0),
	];
	figure.head([head[0], shoulder], () => drawHead(figure, head, moment));
	if (!isBehind && !isRaised) strike();
	return figure;
}

/** Draws it in a moment: it squats low before it leaps off the floor. */
function drawFishman(moment: Moment): Figure {
	let { sink, thrust } = moment;
	let crouch = Math.max(0, -thrust) * 3.4;
	let leap = Math.max(0, thrust) * 5;
	return drawBody(new Figure(56, 50), { ...moment, sink: sink + crouch }, leap);
}

/** The Fishman. */
export const FISHMAN: StyleCreature = {
	head: 32,
	drawing: {
		width: 56,
		height: 50,
		feet: FEET,
		shadow: 0.9,
		rest: "side",
		draw: drawFishman,
		palettes: coatsOf({
			a: "#90e0d0",
			b: "#3c98ac",
			c: "#285878",
			d: "#fff0a0",
			e: "#e8b048",
			f: "#985c38",
			y: "#f4f0d8",
			Y: "#b8c4b4",
			k: "#88b048",
			K: "#4c6c34",
			t: "#d8a878",
			T: "#845840",
			g: "#e06858",
			x: "#fff8e0",
		}),
	},
};
