/**
 * The Wendigo: hunger bent under a heavy pale pelt, with the skull of a deer for a head and arms that nearly reach
 * the floor. It stretches up to breathe in, and only then shows the cold light in its chest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import { ball, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** The size of its picture and the place of its feet. */
const SIZE = { width: 80, height: 74 } as const;
const FEET: Point = [40, 67];

/** How far it has straightened its back, from bent at rest to its whole height. */
function stretchOf({ isHurt, thrust }: Moment): number {
	return isHurt ? 0.3 : Math.max(0, -thrust);
}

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

/** One antler: a thick beam that opens outwards, with two tines. */
function antlerOf([x, y]: Point, side: number, lean: number, tones: string): Shape[] {
	let on = (across: number, up: number): Point => [x + side * across + lean, y - up];
	return [
		limb([[x + side * 3, y - 3], on(8, 7), on(14, 11), on(15, 19)], 2.3, 1.2, tones),
		limb([on(8, 7), on(7, 16)], 1.8, 1.1, tones),
		limb([on(13, 10), on(20, 13)], 1.7, 1, tones),
	];
}

/** The great hump of fur over its shoulders, whose hem falls in a few large points. */
function drawMantle(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let [back, wide] = isSide ? [-4, 13] : [0, 16];
	let top = y - 5 - stretchOf(moment) * 2;
	let hem = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((share, index): Point => {
		let long = index % 2 === 0 ? 7 : 13;
		return [x + back + share * wide * 0.92, top + long + (isSide ? 0 : 1)];
	});
	figure.draw(
		flat([[x + back - wide * 0.95, top], ...hem, [x + back + wide * 0.95, top]], "b"),
		ball(x + back, top, wide, 9.4, "abb"),
	);
}

/** The light in its chest, which its bent back hides until it stretches. */
function drawHeart(figure: Figure, [x, y]: Point, moment: Moment): void {
	let glow = stretchOf(moment);
	if (moment.view === "up" || moment.isHurt || glow === 0) return;
	let at = x + (moment.view === "side" ? 6 : 0);
	figure.mark(
		ball(at, y + 3, 5 * glow, 5 * glow, "Q"),
		ball(at, y + 3, 2.8 * glow, 2.8 * glow, "q"),
	);
}

/** The body: fur down to its knees, and the mantle over it. */
function drawBody(figure: Figure, at: Point, moment: Moment): void {
	drawMantle(figure, at, moment);
	drawHeart(figure, at, moment);
}

/** The skull from the front: wide at the eyes, narrow at the nose, with a cold light in each hollow. */
function drawFrontSkull(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isDim = moment.isHurt || moment.isTired;
	let isOpen = moment.thrust !== 0 && !moment.isHurt;
	if (isOpen) {
		figure.draw(ball(x, y + 13, 4, 4.4, "W"));
		figure.mark(ball(x, y + 12.4, 2.8, 3, "o"));
	}
	figure.draw(
		ball(x, y, 9.4, 7.6, "wwW"),
		flat(
			[
				[x - 7, y + 3],
				[x + 7, y + 3],
				[x + 4, y + 13],
				[x - 4, y + 13],
			],
			"w",
		),
		flat(
			[
				[x + 3, y + 3],
				[x + 7, y + 3],
				[x + 4, y + 13],
				[x + 1.6, y + 13],
			],
			"W",
		),
	);
	let eye = isDim ? ["oooo", "oooo", ".oo."] : ["oooo", "oxxo", "oxxo", ".oo."];
	let top = Math.round(y - 1);
	figure.mark(
		pixels(eye, Math.round(x - 7), top),
		pixels(eye, Math.round(x + 3), top),
		pixels(["oo.oo", "oo.oo"], Math.round(x - 2.5), Math.round(y + 9)),
	);
}

/** The skull from the side: a round back, one deep hollow, and a long muzzle over its jaw. */
function drawSideSkull(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isDim = moment.isHurt || moment.isTired;
	let gape = moment.thrust !== 0 && !moment.isHurt ? 4 : 1;
	figure.draw(
		limb(
			[
				[x + 1, y + 5],
				[x + 12, y + 7 + gape],
			],
			2.6,
			1.8,
			"W",
		),
	);
	figure.draw(
		ball(x, y, 8.6, 7.6, "wwW"),
		limb(
			[
				[x + 4, y + 1],
				[x + 15, y + 5],
			],
			5,
			3,
			"wwW",
		),
	);
	figure.mark(
		pixels(
			isDim ? ["oooo", "oooo", ".oo."] : ["oooo", "oxxo", "oxxo", ".oo."],
			Math.round(x + 1),
			Math.round(y - 2),
		),
		pixels(["oo", "oo"], Math.round(x + 14), Math.round(y + 3)),
	);
}

/** The head from behind: a ruff of fur up to the skull, between the antlers. */
function drawBackSkull(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y, 9, 7.6, "wwW"));
	figure.draw(
		flat(
			[
				[x - 10, y + 8],
				[x - 9, y + 2],
				[x - 4, y + 4],
				[x, y],
				[x + 4, y + 4],
				[x + 9, y + 2],
				[x + 10, y + 8],
				[x + 5, y + 13],
				[x, y + 9],
				[x - 5, y + 13],
			],
			"a",
		),
	);
}

/** Its head, which hangs low ahead of the hump until it stretches. */
function drawHead(figure: Figure, [middle, top]: Point, moment: Moment): void {
	let { isTired, thrust, view } = moment;
	let isSide = view === "side";
	let ahead = isSide ? (1 - stretchOf(moment)) * 7 + Math.max(0, thrust) * 3 : 0;
	let at: Point = [middle + ahead, top + (isTired ? 5 : 0) - (isSide && thrust > 0 ? 5 : 0)];
	if (isSide) {
		figure.draw(...antlerOf([at[0] + 2, at[1] - 2], 1, -4, "H"));
		figure.draw(...antlerOf([at[0] - 1, at[1] - 2], -1, 2, "hH"));
		drawSideSkull(figure, at, moment);
		return;
	}
	for (let side of [-1, 1])
		figure.draw(...antlerOf([at[0] + side * 2, at[1] - 1], side, 0, side < 0 ? "hH" : "H"));
	if (view === "up") drawBackSkull(figure, at);
	else drawFrontSkull(figure, at, moment);
}

/** Its hand: a narrow palm and three hooked claws as long as itself, which spread as it reaches. */
function drawHand(figure: Figure, at: Point, angle: number, { thrust }: Moment): void {
	let long = thrust === 0 ? 10 : 12.6;
	for (let across of [-1, 0, 1])
		figure.draw(
			flat(
				around(at, angle, [
					[2, across * 3 - 1.7],
					[long * 0.6, across * 5.4 - 1],
					[long, across * 4.4],
					[2, across * 3 + 1.7],
				]),
				"k",
			),
		);
	figure.draw(
		flat(
			around(at, angle, [
				[-2, -2.4],
				[2, -4.6],
				[4.4, -3],
				[4.4, 3],
				[2, 4.6],
				[-2, 2.4],
			]),
			"b",
		),
	);
}

/** An arm that nearly reaches the floor: a heavy shoulder, a thin elbow with a long tuft, and a thick forearm. */
function drawArm(figure: Figure, side: number, hand: Point, angle: number, moment: Moment): void {
	let isSide = moment.view === "side";
	let from = shoulderOf(moment, side, 23.4 + stretchOf(moment) * 5, 15);
	let to: Point = [hand[0], hand[1] + 3];
	let joints = jointsOf(from, to, bendOf(from, to, side, isSide) * 5);
	let [x, y] = joints[2]!;
	let out = isSide ? -1 : side;
	figure.draw(
		flat(
			[
				[x, y - 5],
				[x + out * 4, y - 1],
				[x + out * 7, y + 6],
				[x, y + 4],
			],
			"b",
		),
	);
	figure.draw(shaped(joints, [5.8, 5, 2.6, 4.8, 2.4], "abc"));
	drawHand(figure, to, angle, moment);
}

/** A deer's leg: a full haunch, a hock that bends backwards, and a split hoof. */
function drawLegs(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust, view } = moment;
	let isSide = view === "side";
	let push = isSide ? Math.round(isHurt ? -2 : thrust * 2) : 0;
	let hip = FEET[1] - 12 - stretchOf(moment) * 3 + sink;
	for (let side of [-1, 1]) {
		let x = FEET[0] + side * (isSide ? 2.6 : 7) + (isSide ? step * side * 5 : 0);
		let y = FEET[1] - (step * side > 0 ? 1.6 : 0);
		let start = FEET[0] + push + side * (isSide ? 1.6 : 6);
		let joints: Point[] = [
			[start, hip],
			[start + (isSide ? 1.6 : side * 1.4), hip + (y - hip) * 0.32],
			[x + (isSide ? -3 : side * 0.6), hip + (y - hip) * 0.6],
			[x, y - 3],
		];
		figure.draw(shaped(joints, [5.4, 5, 2.4, 2], "bc"));
		figure.draw(
			flat(
				[
					[x - 2.4, y - 4],
					[x + 2.4, y - 4],
					[x + (isSide ? 5 : 3.8), y],
					[x - 3.8, y],
				],
				"k",
			),
		);
	}
}

/** Its measures, which grow a little as it stretches. The body leaves its limbs out, and each is drawn on its own. */
function buildFor(moment: Moment): Biped {
	let stretch = stretchOf(moment);
	let turn = moment.view === "up" ? 1 : -1;
	return {
		x: FEET[0],
		feet: FEET[1] - 11 - stretch * 3,
		leg: { length: 0, width: 0, apart: 0, tones: "b", foot: "b" },
		torso: { width: 11, height: 10 + stretch, tones: "abc" },
		arm: { length: 18, width: -0.351, tones: "b", hand: "b" },
		shoulders: 13,
		neck: stretch * 5 - 0.4,
		style: "claw",
		back: (figure) => {
			if (moment.view !== "up") drawLegs(figure, moment);
		},
		clothes: drawBody,
		head: drawHead,
		held: (figure, hand, angle) => drawArm(figure, turn, hand, angle, moment),
		other: (figure, hand, angle) =>
			drawArm(figure, -turn, hand, moment.view === "side" ? -angle : angle, moment),
	};
}

/** Draws it in a moment; from behind, its legs go under everything else. */
function drawWendigo(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	if (moment.view === "up") drawLegs(figure, moment);
	return drawBiped(figure, buildFor(moment), moment);
}

/** The Wendigo. */
export const WENDIGO: StyleCreature = {
	head: 46,
	drawing: {
		...SIZE,
		feet: FEET,
		shadow: 1.8,
		rest: "side",
		draw: drawWendigo,
		palettes: coatsOf({
			a: "#e4ecf8",
			b: "#a4b0d0",
			c: "#606c98",
			w: "#fff4d4",
			W: "#d0b088",
			h: "#a87048",
			H: "#6c4434",
			k: "#343050",
			q: "#d0ffff",
			Q: "#38b8f0",
			x: "#60e8ff",
		}),
	},
};
