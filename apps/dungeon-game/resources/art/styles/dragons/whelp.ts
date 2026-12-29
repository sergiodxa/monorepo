/**
 * The Whelp: a baby dragon as round as it is tall, with wings too small to carry it and a head too large for
 * its horns, in the five colors of the grown ones. Its chest fills before it breathes, and every breath ends in a sneeze.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DragonColor } from "~/app/services/game/styles/dragons/colors";

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

import type { Place } from "./breeds";
import type { WhelpBreed } from "./whelp-breeds";

import { WHELP_BREEDS } from "./whelp-breeds";

/** The size of its picture, the middle of it, and where it stands. */
const SIZE = { width: 44, height: 38 } as const;
const MIDDLE = 22;
const FEET = 34;

/** A whelp of one breed, which its parts are asked of. */
class SmallFigure extends Figure {
	readonly breed: WhelpBreed;

	/** Starts empty, for a whelp of one breed. */
	constructor(breed: WhelpBreed) {
		super(SIZE.width, SIZE.height);
		this.breed = breed;
	}
}

/** A wing as stubby as its owner, with the edge of its breed, that beats as it moves. */
function drawWing(figure: SmallFigure, [x, y]: Point, side: number, up: number): void {
	let tip: Point = [x + side * 8.4, y - 5 - up * 2];
	figure.draw(
		flat(
			[
				[x, y - 1.6],
				tip,
				...figure.breed.hem.map(([out, down], index): Point => [
					x + side * out,
					y + down - up / (index * 2 + 1),
				]),
				[x, y + 3],
			],
			side < 0 ? "d" : "e",
		),
	);
	figure.mark(limb([[x, y], tip], 0.7, 0.5, side < 0 ? "w" : "d"));
}

/** Its tail, as fat as its owner at the root and thin before the end of its breed. */
function drawTail(figure: SmallFigure, [x, y]: Point, side: number, wag: number): void {
	let tip: Point = [x + side * 9.6, y - 2.6 - wag];
	let path = curve([[x, y], [x + side * 6, y + 3], tip]);
	let radii = path.map((_, index) => 4 - (3 * index) / (path.length - 1));
	figure.draw(
		shaped(path, radii, "abc"),
		...figure.breed.tip((out, up) => [tip[0] + side * out, tip[1] - 0.6 - up]),
	);
}

/** Its two legs, each a round thigh over a flat foot of three toes, lifted one at a time. */
function drawFeet(figure: SmallFigure, { step, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let lift = side === step ? 1.8 : 0;
		let x = MIDDLE + side * (isSide ? 3 : 5.6) + (isSide ? step * side * 1.4 : 0);
		let toes = isSide ? [0, 2, 3.8] : [-2.4, 2.4, 0];
		let y = FEET - 1.6 - lift;
		figure.draw(
			shaped(
				[
					[x - (isSide ? 1 : side * 0.6), y - 4],
					[x - (isSide ? 1.4 : 0), y],
				],
				[4, 2],
				"abc",
			),
		);
		figure.draw(...toes.map((across) => ball(x + across, y + 0.4, 1.9, 1.7, "ab")));
		if (view === "up") continue;
		figure.mark(
			pixels([isSide ? "w.w" : "w.w.w"], Math.round(x + (isSide ? 1.6 : -2.5)), FEET - 1 - lift),
		);
	}
}

/** One of its arms: a round shoulder, a thin wrist and a hand of two stubby claws that close together. */
function drawArm(figure: SmallFigure, shoulder: Point, hand: Point, way: number): void {
	let elbow: Point = [shoulder[0] + way * 1.6, (shoulder[1] + hand[1]) / 2 + 0.6];
	figure.draw(
		shaped([shoulder, elbow, hand], [2.6, 1.5, 1.1], "ab"),
		ball(hand[0], hand[1] + 0.8, 2.1, 1.7, "ab"),
	);
	figure.mark(pixels(["w.w"], Math.round(hand[0] - 1.5), Math.round(hand[1] + 1.4)));
}

/** The small plates that run down its back. */
function drawPlates(figure: SmallFigure, x: number, y: number): void {
	for (let down of [-3, 0.6, 4.2])
		figure.mark(
			flat(
				[
					[x - 1.8, y + down],
					[x, y + down - 3],
					[x + 1.8, y + down],
				],
				"d",
			),
		);
}

/** Its round body, with a pale belly that the breath fills. */
function drawBody(figure: SmallFigure, y: number, { thrust, view }: Moment): void {
	let puff = Math.max(0, -thrust);
	let isSide = view === "side";
	let wide = 7.4 + puff * 1.6;
	figure.draw(ball(MIDDLE, y, wide, 7.4 + puff, "abc"));
	if (view === "up") {
		drawPlates(figure, MIDDLE, y);
		return;
	}
	let front = MIDDLE + (isSide ? 3.4 + puff * 2 : 0);
	figure.draw(ball(front, y + 0.6 - puff, 5 + puff * 2.4, 5.6 + puff * 1.4, "yY"));
	for (let down of [-1, 2])
		figure.mark(
			limb(
				[
					[front - 2.6 - puff, y + down],
					[front + 2.6 + puff, y + down],
				],
				0.5,
				0.5,
				"Y",
			),
		);
	for (let side of isSide ? [0.5] : [-1, 1]) {
		let shoulder: Point = [MIDDLE + side * wide * 0.84, y - 2.4];
		let hand: Point = [shoulder[0] + (isSide ? 3 : side * -0.4), y + 2 - puff * 2.4];
		drawArm(figure, shoulder, hand, isSide ? -0.6 : side);
	}
}

/** Its horns, which are only starting, and the frill of its cheeks. */
function drawHorns(figure: SmallFigure, [x, y]: Point, { isHurt, view }: Moment): void {
	let isSide = view === "side";
	let droop = isHurt ? 2.4 : 0;
	for (let side of isSide ? [-0.7, 0.1] : [-1, 1]) {
		let root: Point = [x + side * 5.4, y - 3.6];
		let way = isSide ? -1 : side;
		let on: Place = (out, up) => [root[0] + way * out, root[1] - up * (1 - droop * 0.2)];
		figure.draw(...figure.breed.horn(on));
	}
	for (let side of isSide ? [-1] : [-1, 1]) {
		let on: Place = (out, up) => [x + side * (6 + out), y - 2 - up + (out > 4 ? droop : 0)];
		figure.draw(...figure.breed.frill(on));
	}
}

/** Its muzzle: shut over full cheeks, wide open with the breath behind its teeth, or wrinkled by a sneeze. */
function drawMuzzle(figure: SmallFigure, [x, y]: Point, { isTired, thrust, view }: Moment): void {
	let isSide = view === "side";
	let open = Math.max(0, thrust);
	let puff = Math.max(0, -thrust);
	let at = x + (isSide ? 6 : 0);
	if (open > 0) figure.draw(ball(at - (isSide ? 1 : 0), y + 6, 3.8, 1.4 + open * 2, "bc"));
	figure.draw(ball(at, y + 2.8, 4.8 + puff * (isSide ? 0.6 : 2.4), 3 + puff * 0.6, "ab"));
	if (open > 0) {
		let throat = at + (isSide ? 0.4 : 0);
		figure.mark(
			ball(throat, y + 5.6, 2.8, 1 + open * 1.2, "r"),
			ball(throat, y + 6.2, 1.7, open, "z"),
			pixels(["w..w"], Math.round(throat - 2), Math.round(y + 4)),
		);
	}
	let nose = Math.round(at + (isSide ? 2 : -2));
	figure.mark(pixels([isSide ? "o" : "o..o"], nose, Math.round(y + 1)));
	if (!isTired) return;
	figure.mark(pixels([".oo.", "orro"], Math.round(at - 2), Math.round(y + 3)));
	figure.draw(
		ball(at + (isSide ? 6.4 : 5), y + 4, 2.2, 1.8, "wW"),
		ball(at + (isSide ? 9 : 7.8), y + 2.4, 1.5, 1.3, "wW"),
	);
}

/** Its head, as large as the rest of it. */
function drawHead(figure: SmallFigure, [x, y]: Point, moment: Moment): void {
	drawHorns(figure, [x, y], moment);
	figure.draw(ball(x, y, 8, 6.4, "abc"));
	if (moment.view === "up") {
		drawPlates(figure, x, y);
		return;
	}
	drawMuzzle(figure, [x, y], moment);
	let isSide = moment.view === "side";
	let eye: Point = [x + (isSide ? 1.4 : 0), y - 2.6];
	drawEyes(figure, eye, moment, ["oo.", "wxo", "wxo"], isSide ? 1 : 2);
}

/** Its wings, its feet and its body, in the order each side covers them. */
function drawRest(figure: SmallFigure, y: number, moment: Moment): void {
	let { frame, isTired, step, thrust, view } = moment;
	let up = choose(frame % 2, [thrust < 0, 2.4], [isTired, -2.4], [thrust > 0, 1.6]);
	let wings = (sides: ReadonlyArray<number>, apart: number) => {
		for (let side of sides) drawWing(figure, [MIDDLE + side * apart, y - 3], side, up);
	};
	if (view === "side") drawTail(figure, [MIDDLE - 4, y + 3], -1, step + Math.max(0, thrust));
	if (view === "down") drawTail(figure, [MIDDLE + 4, y + 3], 1, step);
	if (view === "down") wings([-1, 1], 5);
	drawFeet(figure, moment);
	drawBody(figure, y, moment);
	if (view === "side") wings([-1], 1);
	if (view !== "up") return;
	wings([-1, 1], 3.4);
	drawTail(figure, [MIDDLE + 1, y + 4], 1, step);
}

/** Draws it in a moment: it leans back as it fills, throws its head out with the breath, and hangs it to sneeze. */
function drawWhelp(moment: Moment, color: DragonColor): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new SmallFigure(WHELP_BREEDS[color]);
	let puff = Math.max(0, -thrust);
	let breath = Math.max(0, thrust);
	let y = FEET - 8.4 + sink * 0.6;
	let ahead = view === "side" ? 2.4 + breath * 3 - puff * 3 - (isHurt ? 2 : 0) : 0;
	let down = (isTired ? 3.6 : 0) + breath * (view === "down" ? 3 : 1) - puff * 1.6;
	let drawTop = () =>
		figure.head([MIDDLE, y - 5], () => drawHead(figure, [MIDDLE + ahead, y - 10.6 + down], moment));
	if (view === "up") drawTop();
	drawRest(figure, y, moment);
	if (view !== "up") drawTop();
	return figure;
}

/** The whelp of a color. */
function whelpOf(color: DragonColor): StyleCreature {
	return {
		head: 28,
		drawing: {
			...SIZE,
			feet: [MIDDLE, FEET],
			shadow: 0.9,
			rest: "side",
			draw: (moment) => drawWhelp(moment, color),
			palettes: WHELP_BREEDS[color].palettes,
		},
	};
}

/** The whelps by color. */
export const WHELPS: Readonly<Record<DragonColor, StyleCreature>> = {
	red: whelpOf("red"),
	blue: whelpOf("blue"),
	white: whelpOf("white"),
	black: whelpOf("black"),
	green: whelpOf("green"),
};
