/**
 * The Kobold: a small scaled person with the snout of a dog, always crouched, who keeps a coil of rope for its snares
 * and jabs with a splinter of flint from behind a stone.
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
	shaped,
} from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The room it is drawn in. */
const FRAME = { width: 48, height: 40 } as const;
const FEET: Point = [24, 34];

/** Its crest, which spreads to both sides of the skull: it lies back when it hurts and rises before a jab. */
function drawCrest(figure: Figure, [x, y]: Point, { isHurt, thrust, view }: Moment): void {
	let rise = choose(0, [isHurt, -2.4], [thrust < 0, 2.4]);
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x + 2, y - 3],
					[x - 2, y - 9 - rise],
					[x - 11, y - 7 - rise],
					[x - 8, y - 2],
					[x - 10, y + 3],
					[x - 3, y + 3],
				],
				"d",
			),
		);
		return;
	}
	let foot = view === "up" ? y + 4 : y - 3;
	figure.draw(
		flat(
			[
				[x - 5, y + 1],
				[x - 11, y - 5 - rise],
				[x - 4, y - 6],
				[x, y - 9 - rise * 0.6],
				[x + 4, y - 6],
				[x + 11, y - 5 - rise],
				[x + 5, y + 1],
				[x, foot],
			],
			"d",
		),
	);
}

/** Its head from the side: a long snout with a dark nose, before a round skull. */
function drawProfile(figure: Figure, [x, y]: Point, moment: Moment): void {
	let gape = Math.max(0, moment.thrust) * 1.6;
	drawCrest(figure, [x, y], moment);
	if (gape > 0)
		figure.draw(
			limb(
				[
					[x + 2, y + 3],
					[x + 7, y + 4 + gape],
				],
				1.8,
				1.2,
				"b",
			),
		);
	figure.draw(
		ball(x, y, 6.6, 5.8, "abc"),
		limb(
			[
				[x + 3, y + 1.4],
				[x + 9, y + 2],
			],
			3.2,
			2,
			"ab",
		),
	);
	figure.mark(pixels(["oo", "oo"], Math.round(x + 9), Math.round(y)));
	drawEyes(figure, [x + 1, y - 2], moment, ["oo.", "xoo", "xx."], 0);
}

/** Its head: the crest over a round skull, two large eyes and a short snout with a dark nose. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { thrust, view } = moment;
	if (view === "side") {
		drawProfile(figure, [x + 1, y], moment);
		return;
	}
	if (view === "down") drawCrest(figure, [x, y], moment);
	figure.draw(ball(x, y, 7.4, 6, "abc"));
	if (view === "up") {
		drawCrest(figure, [x, y], moment);
		return;
	}
	drawEyes(figure, [x, y - 2], moment, ["oo.", "xoo", "xx."], 2);
	figure.draw(ball(x, y + 3.6 + Math.max(0, thrust) * 0.6, 3.8, 3, "ab"));
	figure.mark(pixels(["oooo", ".oo."], Math.round(x - 2), Math.round(y + 2)));
}

/** The coil of rope it carries on its back, which its body hides from the front. */
function drawCoil(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y, 3.8, 3.6, "y"));
	figure.mark(ball(x, y, 1.6, 1.5, "K"));
}

/** The middle between two joints, where a muscle swells. */
function halfway([fromX, fromY]: Point, [toX, toY]: Point): Point {
	return [(fromX + toX) / 2, (fromY + toY) / 2];
}

/** The angle from a joint to the next, in degrees from the top. */
function angleTo([fromX, fromY]: Point, [toX, toY]: Point): number {
	return (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI + 90;
}

/** Its tail: heavy where it starts, bent up, and thin at its end. */
function drawTail(figure: Figure, [x, y]: Point, { frame, step, view }: Moment): void {
	let wag = step * 2 + (frame % 2 === 0 ? 0.6 : -0.6);
	let places: Point[] =
		view === "side"
			? [
					[x - 2, y + 2],
					[x - 8, y + 5],
					[x - 13, y + 1 - wag],
				]
			: [
					[x + 4, y + 4],
					[x + 9, y + 6],
					[x + 13, y + 1 + wag],
				];
	figure.draw(limb(curve(places), view === "up" ? 2.7 : 3.4, 0.5, "bc"));
}

/** Its splinter of flint: chipped to a point, wide at its shoulder and bound where the hand holds it. */
function drawFlint(figure: Figure, hand: Point, turn: number, { thrust, view }: Moment): void {
	let angle = view === "side" ? choose(turn, [thrust === 0, 100], [thrust < 0, -80]) : turn;
	let at = (along: number, across: number): Point =>
		reach(reach(hand, angle, along), angle + 90, across);
	figure.draw(flat([at(1, -1), at(4, -2), at(9.4, 0.4), at(5, 1.8), at(1, 1)], "n"));
	figure.mark(flat([at(1, 0), at(9, 0.4), at(5, 1.8), at(1, 1)], "m"));
}

/** An arm with a sharp elbow, a turn of rope around its wrist, and a fist of three fingers. */
function drawArm(figure: Figure, from: Point, wrist: Point, side: number, isSide: boolean): void {
	let middle = halfway(from, wrist);
	let elbow: Point = isSide
		? [middle[0] - 1.4, middle[1] + 2.4]
		: [middle[0] + side * 2.2, middle[1] + 0.8];
	let angle = angleTo(elbow, wrist);
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across * side);
	figure.draw(
		shaped([from, elbow, halfway(elbow, wrist), wrist], [2.1, 1, 1.7, 0.9], "abc"),
		flat(
			[
				at(0, -1.2),
				at(0, 1.6),
				at(1.4, 2.8),
				at(2.2, 1.6),
				at(3.4, 1.6),
				at(3.4, -1.8),
				at(1, -2.2),
			],
			"a",
		),
	);
	figure.mark(limb([at(-0.4, -1.4), at(-0.4, 1.4)], 0.7, 0.7, "K"));
}

/** The hind leg of a dog: a round haunch, a hock bent backwards, and a paw with its claws out. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, side: number, isSide: boolean): void {
	let knee: Point = isSide ? [x + 2, y - 4] : [x + side * 0.8, y - 3.6];
	let hock: Point = isSide ? [x - 2.4, y - 2] : [x, y - 1.6];
	figure.draw(shaped([hip, knee, hock], [2.8, 2.4, 1.1], "bc"));
	let [heel, toe] = isSide ? [-3, 3.6] : [-2.4, 2.4];
	figure.draw(
		flat(
			[
				[x + heel, y - 1.6],
				[x + toe - 1, y - 1.8],
				[x + toe, y],
				[x + heel, y],
			],
			"b",
		),
	);
	figure.mark(pixels([isSide ? "n.n" : "n.n.n"], Math.round(x + (isSide ? 1 : -2.4)), y - 1));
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
		{ at: [-4, -2.2], angle: 180 },
		{ at: [-3, 3.4], angle: 180 },
		{ at: [-1, 6], angle: 180 },
	],
	side: [
		{ at: [6.4, 2.8], angle: 0 },
		{ at: [-5.4, 0.4], angle: 90 },
		{ at: [4, 0.8], angle: 90 },
		{ at: [7.4, 1], angle: 90 },
	],
	up: [
		{ at: [4.4, 3.2], angle: 0 },
		{ at: [4, 2.6], angle: 0 },
		{ at: [3, -3], angle: 0 },
		{ at: [1.4, -7.4], angle: 0 },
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

/** Hangs the coil of rope from its back, for whoever sees it from there. */
function drawPack(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	if (view === "side") drawCoil(figure, [x - 3.4, y - 0.4]);
	if (view === "up") drawCoil(figure, [x - 1, y + 2.4]);
}

/** Its two legs, in step, with the feet apart when it strikes or staggers. */
function drawLegs(figure: Figure, [x, y]: Point, { isHurt, step, thrust, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let wide = (thrust > 0 || isHurt ? 0.8 : 0) + 3.4;
		let foot: Point = [
			FEET[0] + (isSide ? side * 1.4 + stride * 3 : side * wide),
			FEET[1] - Math.max(0, stride) * 1.6,
		];
		drawLeg(figure, [x + side * (isSide ? 0.8 : 2.4), y + 2.6], foot, side, isSide);
	}
}

/** Draws its pieces in the order that they cover each other from where it is seen. */
function drawBody(figure: Figure, moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	let push = isSide ? choose(Math.round(thrust * 2), [isHurt, -2]) : 0;
	let middle: Point = [FEET[0] + push, FEET[1] - 7.8 + sink];
	let shoulder = middle[1] - 2.3;
	let place = (side: number, [across, down]: Point): readonly [Point, Point] => {
		let from: Point = [middle[0] + (isSide ? 0 : side * 4.6), shoulder];
		return [from, [from[0] + across, from[1] + down]];
	};
	let strike = (): void => {
		let grip = gripOf(moment);
		let [from, wrist] = place(turn, grip.at);
		drawFlint(figure, reach(wrist, grip.angle, 0.6), grip.angle, moment);
		drawArm(figure, from, wrist, turn, isSide);
	};
	let follow = (): void =>
		drawArm(
			figure,
			...place(-turn, isSide ? [-1 - step * 2, 4.4] : [-turn * 2.6, 5]),
			-turn,
			isSide,
		);
	let isBehind = view === "up" && thrust > 0;
	let isRaised = thrust < 0;
	if (view !== "up") drawTail(figure, middle, moment);
	if (isBehind) strike();
	if (isSide) follow();
	drawLegs(figure, middle, moment);
	figure.draw(ball(...middle, isSide ? 4.3 : 5, 4.4, "kK"));
	drawPack(figure, middle, view);
	if (isRaised) strike();
	if (!isSide) follow();
	if (view === "up") drawTail(figure, middle, moment);
	let head: Point = [
		middle[0] + choose(0, [isSide && isHurt, -1], [isSide, 1]),
		shoulder - 5.2 * (isTired ? 0.8 : 1) + (thrust > 0 && view !== "up" ? 1 : 0),
	];
	figure.head([head[0], shoulder], () => drawFace(figure, head, moment));
	if (!isBehind && !isRaised) strike();
	return figure;
}

/** The Kobold. */
export const KOBOLD: StyleCreature = {
	head: 24,
	hint: "burrow/kobold-hidden",
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.9,
		rest: "side",
		draw: (moment) => drawBody(new Figure(FRAME.width, FRAME.height), moment),
		palettes: coatsOf({
			a: "#e48c58",
			b: "#ac5034",
			c: "#64282c",
			d: "#58bca4",
			e: "#389088",
			f: "#205058",
			k: "#8c6444",
			K: "#543828",
			y: "#d0a868",
			n: "#d8dce8",
			m: "#8890a4",
			x: "#d8ff58",
		}),
	},
};
