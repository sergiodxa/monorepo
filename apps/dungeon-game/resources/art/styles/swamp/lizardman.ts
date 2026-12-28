/**
 * The Lizardman: a hunter of the reeds with a tail as long as it is tall, in a mat of reeds sewn with bones. It draws
 * its spear back as far as its arm goes before it lunges.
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
	curve,
	Figure,
	flat,
	limb,
	pixels,
	reach,
	rod,
	shaped,
} from "../../creatures/figure";

/** The tail: it drags behind, and rises to balance the lunge. */
function drawTail(figure: Figure, [x, y]: Point, { frame, step, thrust, view }: Moment): void {
	let lunge = Math.max(0, thrust);
	let sway = step * 1.6 + (frame % 2) * 0.8;
	let joints: Readonly<Record<Moment["view"], ReadonlyArray<Point>>> = {
		down: [
			[x + 2, y + 3],
			[x + 9, y + 7],
			[x + 14, y + 5 - lunge * 3],
			[x + 15 + sway, y - 1 - lunge * 4],
		],
		side: [
			[x - 2, y + 3],
			[x - 9, y + 7 - lunge * 4],
			[x - 15 - lunge * 2, y + 7 - lunge * 7],
			[x - 19 - lunge * 2, y + 2 - lunge * 6 + sway],
		],
		up: [
			[x, y + 3],
			[x - 1, y + 9],
			[x - 7, y + 11],
			[x - 14 + sway, y + 8 - lunge * 3],
		],
	};
	let line = curve(joints[view]);
	figure.draw(limb(line, 4.2, 0.5, "abc"));
	figure.mark(
		...line
			.filter((_, index) => index % 3 === 2)
			.map(([across, down]) => ball(across, down - 0.6, 1.1, 0.8, "d")),
	);
}

/** The frill of its crest, a sail over its skull that stands up as it threatens. */
function drawCrest(figure: Figure, [x, y]: Point, { isTired, thrust, view }: Moment): void {
	let up = choose(0, [isTired, -3], [thrust !== 0, 2]);
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x + 2, y - 4],
					[x, y - 9 - up],
					[x - 3, y - 7 - up * 0.6],
					[x - 7, y - 9 - up * 0.6],
					[x - 7, y - 4],
					[x - 10, y - 3],
					[x - 6, y + 4],
				],
				"d",
			),
		);
		figure.mark(
			limb(
				[
					[x - 1, y - 4],
					[x - 1, y - 7 - up],
				],
				0.5,
				0.5,
				"f",
			),
			limb(
				[
					[x - 4, y - 2],
					[x - 7, y - 6],
				],
				0.5,
				0.5,
				"f",
			),
		);
		return;
	}
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 3, y - 4],
					[x + side * 9, y - 6 - up * 0.5],
					[x + side * 7.6, y - 2],
					[x + side * 9.4, y + 1.4],
					[x + side * 4, y + 3],
				],
				side < 0 ? "d" : "e",
			),
		);
}

/** The head from the side: a long muzzle that opens as it lunges. */
function drawMuzzle(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust }: Moment): void {
	let gape = choose(0.8, [thrust > 0, 2.6], [isHurt || isTired, 2]);
	figure.draw(
		limb(
			[
				[x + 1, y + 2],
				[x + 8, y + 2.6 + gape],
			],
			2.2,
			1.3,
			"y",
		),
		ball(x, y, 5.6, 5, "abc"),
		limb(
			[
				[x + 1, y + 0.6],
				[x + 9, y + 1.4],
			],
			3.2,
			2,
			"abc",
		),
	);
	figure.mark(
		limb(
			[
				[x + 3, y + 3.2],
				[x + 10, y + 3],
			],
			0.5,
			0.5,
			"o",
		),
		pixels(["w.w"], Math.round(x + 5), Math.round(y + 3)),
		pixels(["o"], Math.round(x + 9), Math.round(y)),
		pixels(isHurt || isTired ? ["oo"] : ["oxx", "oxo"], Math.round(x + 1), Math.round(y - 2)),
	);
}

/** The head: flat and wide, with eyes at its sides and a pale jaw. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	drawCrest(figure, [x, y], moment);
	if (view === "side") {
		drawMuzzle(figure, [x, y], moment);
		return;
	}
	figure.draw(ball(x, y - 0.6, 6.4, 5.2, "abc"));
	let spine = (from: number, to: number): void => {
		figure.draw(
			flat(
				[
					[x - 1.6, y + to],
					[x, y + from],
					[x + 1.6, y + to],
				],
				"d",
			),
		);
	};
	if (view === "up") {
		spine(-10, -4);
		spine(-5, 0);
		spine(-1, 4);
		return;
	}
	spine(-10, -4);
	let isOpen = thrust > 0 || isHurt;
	if (isOpen) figure.draw(ball(x, y + 5.4, 3.6, 2.4, "y"));
	figure.draw(ball(x, y + 3, 4.8, 3.6, "abc"));
	figure.mark(
		pixels(["o..o"], Math.round(x - 2), Math.round(y + 2)),
		pixels(["w....w"], Math.round(x - 3), Math.round(y + 5)),
		limb(
			[
				[x - 3.4, y + 4.8],
				[x + 3.4, y + 4.8],
			],
			0.5,
			0.5,
			"o",
		),
	);
	let eye = isHurt || isTired ? ["..", "oo"] : ["xx", "xo"];
	for (let side of [-1, 1]) figure.draw(ball(x + side * 5, y - 2, 2, 2, "ab"));
	figure.mark(
		pixels(eye, Math.round(x - 6), Math.round(y - 3)),
		pixels(
			eye.map((row) => Array.from(row).reverse().join("")),
			Math.round(x + 4),
			Math.round(y - 3),
		),
	);
}

/** The mat of reeds on its trunk, tied with cords, with bones sewn across its chest. */
function drawMat(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let half = view === "side" ? 4.6 : 5.6;
	figure.draw(
		flat(
			[
				[x - half, y - 4],
				[x + half, y - 4],
				[x + half, y + 2],
				[x - half, y + 2],
			],
			"r",
		),
		flat(
			[
				[x - half, y + 2],
				[x + half, y + 2],
				[x + half + 1.4, y + 6.4],
				[x + half * 0.4, y + 5.4],
				[x, y + 7],
				[x - half * 0.4, y + 5.4],
				[x - half - 1.4, y + 6.4],
			],
			"r",
		),
	);
	figure.mark(
		...[-0.7, -0.25, 0.25, 0.7].map((share) =>
			limb(
				[
					[x + half * share, y - 3.4],
					[x + half * share * 1.2, y + 5],
				],
				0.5,
				0.5,
				"R",
			),
		),
		limb(
			[
				[x - half, y + 2],
				[x + half, y + 2],
			],
			0.8,
			0.8,
			"k",
		),
	);
	let rows = view === "up" ? [-1] : [-3, -0.6];
	for (let row of rows)
		figure.mark(
			limb(
				[
					[x - half + 1.2, y + row],
					[x + half - 1.2, y + row],
				],
				0.8,
				0.8,
				"w",
			),
			pixels(["K"], Math.round(x), Math.round(y + row - 0.5)),
		);
}

/** The spear: a cane with a head of sharpened bone and a feather, that slides back in its hand before a lunge. */
function drawSpear(figure: Figure, grip: Point, aim: number, moment: Moment): void {
	let { isHurt, thrust, view } = moment;
	let angle = isHurt ? { down: -24, side: 20, up: 20 }[view] : aim;
	let hand = view === "up" && thrust < 0 && !isHurt ? reach(grip, angle, thrust * 7) : grip;
	figure.draw(rod(hand, angle, -11, 12, 0.9, "rR"));
	let neck = reach(hand, angle, 11);
	let side = (turn: number, far: number): Point => reach(neck, angle + turn, far);
	figure.draw(flat([side(-90, 1.4), side(-32, 4), side(0, 8.4), side(32, 4), side(90, 1.4)], "w"));
	figure.mark(limb([side(60, 2), side(0, 7)], 0.7, 0.4, "W"));
	figure.draw(limb([neck, side(140, 5)], 1.1, 0.6, "d"));
}

/** The middle between two joints, where a muscle swells. */
function halfway([fromX, fromY]: Point, [toX, toY]: Point): Point {
	return [(fromX + toX) / 2, (fromY + toY) / 2];
}

/** The angle from a joint to the next, in degrees from the top. */
function angleTo([fromX, fromY]: Point, [toX, toY]: Point): number {
	return (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI + 90;
}

/** The middle of the figure and the line of its feet. */
const FEET: Point = [34, 42];

/** The mat it wears, with a bone over each shoulder. */
function drawClothes(figure: Figure, at: Point, moment: Moment): void {
	drawMat(figure, at, moment);
	for (let side of moment.view === "side" ? [0] : [-1, 1])
		figure.draw(ball(at[0] + side * 6, at[1] - 4, 2.8, 2.2, "wW"));
}

/** An arm with a small fin at its elbow, a forearm that swells, and a hand of three clawed fingers. */
function drawArm(figure: Figure, from: Point, wrist: Point, side: number, isSide: boolean): void {
	let middle = halfway(from, wrist);
	let elbow: Point = isSide
		? [middle[0] - 2, middle[1] + 2.4]
		: [middle[0] + side * 2.8, middle[1] + 0.4];
	let away = isSide ? -1 : side;
	let angle = angleTo(elbow, wrist);
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across * side);
	figure.draw(
		flat(
			[
				[elbow[0], elbow[1] - 2],
				[elbow[0] + away * 4.4, elbow[1] - 1.6],
				[elbow[0] + away * 0.6, elbow[1] + 1.8],
			],
			"d",
		),
	);
	figure.draw(
		flat(
			[at(2.4, -2.6), at(5, -2), at(3, -0.6), at(5.4, 0.6), at(3, 1), at(4, 3), at(1.6, 2.4)],
			"w",
		),
		flat([at(-1, -1.2), at(-1, 1.2), at(1, 3), at(3, 2), at(3.4, -1.6), at(1.4, -2.8)], "a"),
	);
	figure.draw(
		shaped(
			[from, halfway(from, elbow), elbow, halfway(elbow, wrist), wrist],
			[2.6, 2.1, 1.2, 2.3, 1.1],
			"abc",
		),
	);
}

/** The hind leg of a lizard: a heavy haunch, a hock bent backwards, and a splayed foot with claws of bone. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, side: number, isSide: boolean): void {
	let knee: Point = isSide ? [x + 2.4, y - 5.4] : [x + side * 1.4, y - 5];
	let hock: Point = isSide ? [x - 2.4, y - 2.8] : [x, y - 2.4];
	let [heel, toe] = isSide ? [-3.4, 4.4] : [-3, 3];
	figure.draw(
		shaped([hip, knee, hock, [x - (isSide ? 1.6 : 0), y - 1]], [3.4, 2.9, 1.3, 1.5], "abc"),
	);
	figure.draw(
		flat(
			[
				[x + heel, y - 1.4],
				[x + toe * 0.4, y - 2.2],
				[x + toe, y - 0.8],
				[x + toe, y + 0.6],
				[x + heel, y + 0.6],
			],
			"a",
		),
	);
	figure.mark(
		pixels([isSide ? "w.w" : "w.w.w"], Math.round(x + (isSide ? 2 : -2.4)), Math.round(y - 0.4)),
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
		{ at: [-4.4, 4], angle: 0 },
		{ at: [-4, -2.6], angle: 180 },
		{ at: [-3, 4.4], angle: 180 },
		{ at: [-0.7, 8.5], angle: 180 },
	],
	side: [
		{ at: [8, 3.4], angle: 0 },
		{ at: [-6.2, 0.8], angle: 90 },
		{ at: [4.6, 1.1], angle: 90 },
		{ at: [9.2, 1.5], angle: 90 },
	],
	up: [
		{ at: [5, 4], angle: 0 },
		{ at: [4.6, 3.6], angle: 0 },
		{ at: [3, -3.7], angle: 0 },
		{ at: [1.2, -9.2], angle: 0 },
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
function drawLegs(figure: Figure, [x, y]: Point, { isHurt, step, thrust, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let wide = (thrust > 0 || isHurt ? 0.8 : 0) + 4;
		let foot: Point = [
			FEET[0] + (isSide ? side * 1.4 + stride * 3 : side * wide),
			FEET[1] - Math.max(0, stride) * 1.6,
		];
		drawLeg(figure, [x + side * (isSide ? 0.8 : 3), y + 3.6], foot, side, isSide);
	}
}

/** Draws its pieces in the order that they cover each other from where it is seen. */
function drawBody(figure: Figure, moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	let push = isSide ? choose(Math.round(thrust * 2), [isHurt, -2]) : 0;
	let middle: Point = [FEET[0] + push, FEET[1] - 11.4 + sink];
	let shoulder = middle[1] - 3.1;
	let place = (side: number, [across, down]: Point): readonly [Point, Point] => {
		let from: Point = [middle[0] + (isSide ? 0 : side * 5.4), shoulder];
		return [from, [from[0] + across, from[1] + down]];
	};
	let strike = (): void => {
		let grip = gripOf(moment);
		let [from, wrist] = place(turn, grip.at);
		drawSpear(figure, wrist, grip.angle, moment);
		drawArm(figure, from, wrist, turn, isSide);
	};
	let follow = (): void =>
		drawArm(figure, ...place(-turn, isSide ? [-1 - step * 2, 6] : [-turn * 3, 6.4]), -turn, isSide);
	let isBehind = view === "up" && thrust > 0;
	let isRaised = thrust < 0;
	if (view !== "up") drawTail(figure, middle, moment);
	if (isBehind) strike();
	if (isSide) follow();
	drawLegs(figure, middle, moment);
	figure.draw(ball(...middle, isSide ? 5.1 : 6, 5.4, "abc"));
	drawClothes(figure, middle, moment);
	if (isRaised) strike();
	if (!isSide) follow();
	if (view === "up") drawTail(figure, middle, moment);
	let head: Point = [
		middle[0] + choose(0, [isSide && isHurt, -1], [isSide, 1]),
		shoulder - 7 * (isTired ? 0.8 : 1) + (thrust > 0 && view !== "up" ? 1 : 0),
	];
	figure.head([head[0], shoulder], () => drawHead(figure, head, moment));
	if (!isBehind && !isRaised) strike();
	return figure;
}

/** The Lizardman. */
export const LIZARDMAN: StyleCreature = {
	head: 32,
	drawing: {
		width: 68,
		height: 52,
		feet: FEET,
		shadow: 1.1,
		rest: "side",
		draw: (moment) => drawBody(new Figure(68, 52), moment),
		palettes: coatsOf({
			a: "#90d880",
			b: "#409868",
			c: "#205c58",
			d: "#ff9c50",
			e: "#d86440",
			f: "#8c3440",
			y: "#e8e8b0",
			r: "#d8b868",
			R: "#94743c",
			w: "#fff8e4",
			W: "#c0b498",
			k: "#8c4c3c",
			K: "#5c3030",
			x: "#ffe850",
		}),
	},
};
