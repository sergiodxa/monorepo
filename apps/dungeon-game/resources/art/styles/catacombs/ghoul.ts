/**
 * The Ghoul: a thin hunched thing in rags, with arms that reach the floor and long ears that hear who limps. It
 * drops to all fours before it leaps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The size of its drawing, and the place of its feet. */
const FRAME = { width: 46, height: 42 } as const;
const FEET: Point = [23, 36];

/** Where its joints are; the first of each pair is the one farther from the eye, or the left one. */
interface Stance {
	hip: Point;
	chest: Point;
	head: Point;
	hands: readonly [Point, Point];
	feet: readonly [Point, Point];
}

/** How it stands seen from its side: stooped, on all fours, or stretched through the air. */
function sideStance({ isHurt, isTired, sink, step, thrust }: Moment): Stance {
	if (thrust > 0)
		return {
			hip: [17, 23],
			chest: [24, 19],
			head: [30 + thrust, 15],
			hands: [
				[34 + thrust * 4, 14],
				[34 + thrust * 5, 20],
			],
			feet: [
				[8, 28],
				[10, 32],
			],
		};
	if (thrust < 0 && !isHurt) {
		let back = thrust * 2;
		return {
			hip: [14 + back, 25],
			chest: [22 + back, 26],
			head: [30 + back, 23],
			hands: [
				[31, 32],
				[26, 33],
			],
			feet: [
				[11, 34],
				[14, 35],
			],
		};
	}
	let lean = choose(0, [isHurt, -4]);
	let low = isTired ? 3 : 0;
	return {
		hip: [19, 26 + sink],
		chest: [23 + lean, 20 + sink + low * 0.6],
		head: [28 + lean * 1.4, 15 + sink + low],
		hands: isHurt
			? [
					[29, 14],
					[30, 21],
				]
			: [
					[29 - step * 3, 29],
					[26 + step * 3, 30.4],
				],
		feet: [
			[22 - step * 4, 34 - Math.max(0, -step)],
			[18 + step * 4, 35 - Math.max(0, step)],
		],
	};
}

/** How it stands seen from the front or from behind. */
function facingStance({ isHurt, isTired, sink, step, thrust, view }: Moment): Stance {
	let isUp = view === "up";
	let pair = (across: number, y: number, lift = 0): [Point, Point] => [
		[23 - across, y - Math.max(0, -step) * lift],
		[23 + across, y - Math.max(0, step) * lift],
	];
	if (thrust > 0)
		return isUp
			? {
					hip: [23, 25],
					chest: [23, 18],
					head: [23, 12],
					hands: pair(12 - thrust * 3, 10 - thrust * 4),
					feet: pair(6, 33),
				}
			: {
					hip: [23, 18],
					chest: [23, 20],
					head: [23, 18],
					hands: pair(17 - thrust * 5, 24 + thrust * 4),
					feet: pair(8, 26),
				};
	if (thrust < 0 && !isHurt)
		return isUp
			? {
					hip: [23, 27],
					chest: [23, 22],
					head: [23, 18 - thrust],
					hands: pair(10.6, 29),
					feet: pair(6.4, 35),
				}
			: {
					hip: [23, 21],
					chest: [23, 25],
					head: [23, 24 - thrust],
					hands: pair(10.6, 32),
					feet: pair(8, 32),
				};
	let low = isTired ? 3 : 0;
	return {
		hip: [23, 27 + sink],
		chest: [23, 21 + sink],
		head: [23 + (isHurt ? 1 : 0), 15 + sink + low - (isUp ? 1 : 0)],
		hands: isHurt ? pair(12, 19) : pair(8.6, 30, 2),
		feet: pair(5, 35, 1.6),
	};
}

/** The middle between two joints, where a muscle swells. */
function halfway([fromX, fromY]: Point, [toX, toY]: Point): Point {
	return [(fromX + toX) / 2, (fromY + toY) / 2];
}

/** A hand wider than its forearm, open towards an angle, with a thumb and three long claws that hook inwards. */
function drawHand(figure: Figure, wrist: Point, angle: number, thumb: number): void {
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across * thumb);
	let claw = (across: number, out: number, far: number): Shape =>
		flat([at(2, across - 1.1), at(far, across + out), at(2, across + 1.1)], "i");
	figure.draw(claw(-2, -1.4, 5), claw(0.2, 0, 6), claw(2.4, 0.4, 4.6));
	figure.draw(
		flat(
			[at(-1.4, -1), at(-1.4, 1), at(0.4, 3), at(2.4, 2.6), at(3, 0), at(2.6, -2.6), at(0.6, -2.2)],
			"a",
		),
	);
	figure.mark(flat([at(0.6, 0.6), at(0.4, 3), at(2.4, 2.6), at(2.6, 0.6)], "b"));
}

/** An arm of skin and bone: a knob at the shoulder, a sharp elbow that sticks out, and a forearm that swells. */
function drawArm(
	figure: Figure,
	from: Point,
	wrist: Point,
	bend: Point,
	{ angle, thumb }: { angle: number; thumb: number },
): void {
	let middle = halfway(from, wrist);
	let elbow: Point = [middle[0] + bend[0], middle[1] + bend[1]];
	let point: Point = [elbow[0] + bend[0] * 0.5, elbow[1] + bend[1] * 0.5 - 0.6];
	figure.draw(
		shaped([elbow, point], [1.4, 0.5], "ab"),
		shaped(
			[from, halfway(from, elbow), elbow, halfway(elbow, wrist), wrist],
			[2.6, 1.5, 1.2, 2.3, 1],
			"abc",
		),
	);
	drawHand(figure, wrist, angle, thumb);
}

/** A leg folded under it: a heavy thigh, a thin shin, and a long foot whose toes end in claws. */
function drawLeg(figure: Figure, from: Point, [x, y]: Point, bend: number, isSide: boolean): void {
	let knee: Point = [(from[0] + x) / 2 + bend, (from[1] + y) / 2 - 1];
	figure.draw(shaped([from, knee, [x - (isSide ? 1.6 : 0), y - 1]], [3.2, 2.4, 1.1], "bc"));
	let sole: Point[] = isSide
		? [
				[x - 3.4, y - 1.6],
				[x, y - 2],
				[x + 4.4, y - 0.4],
				[x + 4.4, y + 1.2],
				[x - 3, y + 1.2],
			]
		: [
				[x - 1.8, y - 2],
				[x + 1.8, y - 2],
				[x + 3.4, y + 1.2],
				[x - 3.4, y + 1.2],
			];
	figure.draw(flat(sole, "b"));
	let toes = isSide ? ["..i", "i.i"] : ["i.i.i"];
	figure.mark(pixels(toes, Math.round(x + (isSide ? 2 : -2.4)), Math.round(y + (isSide ? -1 : 0))));
}

/** Its rags: a tunic that ends in strips, and a cloth around the neck. */
function drawRags(figure: Figure, { chest, hip }: Stance, isSide: boolean): void {
	let wide = isSide ? 4 : 4.8;
	figure.draw(
		flat(
			[
				[hip[0] - wide, hip[1] - 1],
				[hip[0] + wide, hip[1] - 1],
				[hip[0] + wide + 0.8, hip[1] + 5],
				[hip[0] + 2.6, hip[1] + 3],
				[hip[0] + 0.6, hip[1] + 6],
				[hip[0] - 1.8, hip[1] + 3],
				[hip[0] - wide - 0.8, hip[1] + 5.4],
			],
			"e",
		),
		limb([hip, chest], wide, wide + 0.4, "def"),
	);
	figure.mark(
		pixels(["f.", "ff", ".f"], Math.round(hip[0] - 2), Math.round((hip[1] + chest[1]) / 2)),
	);
	figure.draw(
		limb(
			[
				[chest[0] - wide + 0.4, chest[1] - 3],
				[chest[0], chest[1] - 1.6],
				[chest[0] + wide - 0.4, chest[1] - 3],
			],
			1.5,
			1.5,
			"gG",
		),
	);
}

/** Its ears, which fold back as it gathers and hang when it is tired or hurt. */
function drawEar(
	figure: Figure,
	[x, y]: Point,
	side: number,
	{ isHurt, isTired, thrust, view }: Moment,
): void {
	let up = choose(-6, [isTired || isHurt, 3], [thrust < 0, -2], [thrust > 0, -4]);
	figure.draw(
		flat(
			[
				[x + side * 3.4, y - 3.4],
				[x + side * 12, y + up],
				[x + side * 4, y + 2.4],
			],
			"b",
		),
	);
	if (view !== "up")
		figure.mark(
			limb(
				[
					[x + side * 5, y - 0.6],
					[x + side * 9, y + up * 0.7],
				],
				0.7,
				0.5,
				"p",
			),
		);
}

/** Its head: bald and narrow at the chin, with large pale eyes and a few crooked teeth. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	for (let side of isSide ? [-1] : [-1, 1]) drawEar(figure, [x, y], side, moment);
	let front = isSide ? 2 : 0;
	figure.draw(ball(x, y, 6.4, 5.4, "abc"), ball(x + front * 1.2, y + 3.2, 4.4, 3, "abc"));
	if (view === "up") {
		for (let [across, tall] of [
			[-3.4, 4],
			[-1, 9],
			[2.6, 7],
		] as const)
			figure.mark(
				limb(
					[
						[x + across * 0.3, y - 4.6],
						[x + across, y - 4 + tall],
					],
					0.7,
					0.4,
					"h",
				),
			);
		return;
	}
	figure.mark(ball(x + front - (isSide ? -1.4 : 2.8), y, 2.4, 2, "c"));
	if (!isSide) figure.mark(ball(x + 2.8, y, 2.4, 2, "c"));
	drawEyes(figure, [x + front, y - 1], moment, ["xx", "xo"], 1.6);
	let isOpen = thrust > 0 || isTired || isHurt;
	let mouth: Point = [x + front * 1.6, y + 4];
	figure.mark(ball(...mouth, 2.8, isOpen ? 1.7 : 0.7, "k"));
	figure.mark(
		pixels(
			isOpen ? ["i.i.i"] : ["i..i"],
			Math.round(mouth[0] - 2),
			Math.round(mouth[1] - (isOpen ? 1.4 : 0)),
		),
	);
}

/** It from its side, facing right. */
function drawSide(figure: Figure, moment: Moment): void {
	let stance = sideStance(moment);
	let { chest, feet, hands, head, hip } = stance;
	let isLeaping = moment.thrust > 0;
	let hand = { angle: isLeaping || moment.isHurt ? 80 : 140, thumb: 1 };
	let elbow: Point = isLeaping ? [-1, 3.4] : [-4, 0.6];
	let bend = isLeaping ? 0.6 : 3.4;
	drawArm(figure, [chest[0] + 1, chest[1]], hands[0], elbow, hand);
	drawLeg(figure, [hip[0] + 1, hip[1] + 2], feet[0], bend, true);
	drawLeg(figure, [hip[0] - 1, hip[1] + 2], feet[1], bend, true);
	drawRags(figure, stance, true);
	figure.head([head[0] - 3, head[1] + 3], () => drawHead(figure, head, moment));
	drawArm(figure, [chest[0] - 1, chest[1]], hands[1], elbow, hand);
}

/** It from the front or from behind, whose order of pieces turns around with it. */
function drawFacing(figure: Figure, moment: Moment): void {
	let stance = facingStance(moment);
	let { chest, feet, hands, head, hip } = stance;
	let isUp = moment.view === "up";
	let isLeaping = moment.thrust > 0;
	let isRaised = isUp && isLeaping;
	let drawArms = (): void => {
		for (let [index, side] of [-1, 1].entries())
			drawArm(
				figure,
				[chest[0] + side * 5, chest[1] - 1],
				hands[index]!,
				[side * (isRaised ? 3 : 3.8), isRaised ? 1.4 : -0.8],
				{ angle: isRaised ? 0 : 180 + side * 10, thumb: isRaised ? -side : side },
			);
	};
	let drawLegs = (): void => {
		for (let [index, side] of [-1, 1].entries())
			drawLeg(figure, [hip[0] + side * 3, hip[1] + 2], feet[index]!, side * 2.4, false);
	};
	let drawFace = (): void =>
		void figure.head([head[0], head[1] + 5], () => drawHead(figure, head, moment));
	if (isUp) {
		if (isLeaping) drawArms();
		drawFace();
		drawLegs();
		drawRags(figure, stance, false);
		if (!isLeaping) drawArms();
		return;
	}
	drawLegs();
	drawRags(figure, stance, false);
	if (!isLeaping) drawArms();
	drawFace();
	if (isLeaping) drawArms();
}

/** Draws it in a moment. */
function drawGhoul(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	if (moment.view === "side") drawSide(figure, moment);
	else drawFacing(figure, moment);
	return figure;
}

/** The Ghoul. */
export const GHOUL: StyleCreature = {
	head: 26,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.9,
		rest: "side",
		draw: drawGhoul,
		palettes: coatsOf({
			a: "#c8bcd8",
			b: "#8c80a8",
			c: "#544c74",
			d: "#8c7c70",
			e: "#5c5054",
			f: "#383440",
			g: "#a86058",
			G: "#683c48",
			p: "#c890a8",
			h: "#383048",
			i: "#f4ecd8",
			k: "#2c1c34",
			x: "#f0f8a0",
		}),
	},
};
