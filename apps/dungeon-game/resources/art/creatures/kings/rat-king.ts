/**
 * The rat king: a fat rat that stands on two feet, in a torn mantle with a crown of bent forks, and more
 * tails than one behind it. It throws its head back to squeal, with its paws in the air.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Point } from "../figure";

import { flip } from "../../sprite";
import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { ball, choose, curve, Figure, flat, limb, pixels } from "../figure";

const FRAME = { width: 72, height: 62 } as const;
const FEET: Point = [36, 53];

/** Whether it squeals in a moment, or is about to. */
function isSquealing({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** One of its ears, round and pink inside unless it is seen from behind. */
function drawEar(figure: Figure, [x, y]: Point, size: number, isInside: boolean): void {
	figure.draw(ball(x, y, size, size, "abc"));
	if (isInside) figure.mark(ball(x + 0.3, y + 0.5, size - 1.8, size - 1.6, "tu"));
}

/** The crown: three points of silver, one of them bent, over a band of gold. */
function drawCrown(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(
			[
				[x - 6.5, y],
				[x - 8, y - 8.5],
				[x - 4, y - 4],
				[x - 0.5, y - 10],
				[x + 3, y - 4],
				[x + 9.5, y - 6.5],
				[x + 6.5, y],
			],
			"y",
		),
		flat(
			[
				[x - 6.5, y - 2],
				[x + 6.5, y - 2],
				[x + 6.5, y],
				[x - 6.5, y],
			],
			"Y",
		),
	);
	figure.mark(ball(x - 0.5, y - 3, 1.4, 1.6, "r"));
	for (let [across, up] of [
		[-8, 8.5],
		[-0.5, 10],
		[9.5, 6.5],
	] as const) {
		figure.mark(ball(x + across, y - up, 1.2, 1.2, "r"));
	}
}

/** Its two long teeth, by the middle of their root. */
function drawTeeth(figure: Figure, [x, y]: Point, wide: number): void {
	figure.draw(
		flat(
			[
				[x - wide, y],
				[x + wide, y],
				[x + wide * 0.8, y + 4.4],
				[x - wide * 0.8, y + 4.4],
			],
			"w",
		),
	);
	figure.mark(
		limb(
			[
				[x, y + 0.8],
				[x, y + 3.8],
			],
			0.4,
			0.4,
			"s",
		),
	);
}

/** The whiskers of one side. */
function drawWhiskers(figure: Figure, [x, y]: Point, side: number): void {
	for (let [rise, far] of [
		[-1.4, 8],
		[1, 8.6],
	] as const) {
		figure.mark(
			limb(
				[
					[x, y],
					[x + side * far, y + rise],
				],
				0.45,
				0.45,
				"s",
			),
		);
	}
}

/** Its head from the side: a long wedge that ends in the nose, thrown back as it squeals. */
function drawSide(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired } = moment;
	let squeals = isSquealing(moment);
	let tip: Point = squeals ? [x + 11, y - 7] : [x + 13.5, y + 3];
	drawEar(figure, [x + 1, y - 7], 4, false);
	if (squeals) {
		figure.draw(
			limb(
				[
					[x + 3, y + 3],
					[x + 11, y + 0.5],
				],
				3,
				1.5,
				"abc",
			),
		);
	}
	drawTeeth(figure, squeals ? [x + 9.6, y - 4.4] : [x + 10, y + 4], 1.3);
	figure.draw(ball(x, y, 9, 7.8, "abc"), limb([[x + 3, y], tip], 5.4, 2, "abc"));
	figure.mark(ball(tip[0] + 1.6, tip[1] - 0.4, 1.7, 1.6, "tu"));
	drawWhiskers(figure, [tip[0] - 3, tip[1] + 0.8], 1);
	drawEar(figure, [x - 4, y - 7], 5.4, true);
	figure.mark(
		pixels(
			isHurt || isTired ? ["ooo"] : ["oo.", "oxo", "ooo"],
			Math.round(x + 2),
			Math.round(y - 3 - (squeals ? 1.4 : 0)),
		),
	);
	drawCrown(figure, [x + 0.5, y - 6.6]);
}

/** Its face from the front: the ears at its sides, the nose, and the teeth under it. */
function drawFront(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired } = moment;
	let squeals = isSquealing(moment);
	let up = squeals ? 2.4 : 0;
	for (let side of [-1, 1]) drawEar(figure, [x + side * 10, y - 5], 5.6, true);
	figure.draw(ball(x, y, 10, 8.4, "abc"));
	if (squeals) figure.draw(ball(x, y + 6, 4.4, 4.2, "v"));
	drawTeeth(figure, [x, y + 5.6 - up], 1.9);
	figure.draw(ball(x, y + 3.6 - up, 5, 3.4, "sS"));
	figure.mark(ball(x, y + 1.6 - up, 2, 1.5, "tu"));
	for (let side of [-1, 1]) drawWhiskers(figure, [x + side * 4, y + 4 - up], side);
	let eye = isHurt || isTired ? ["oooo"] : ["oo..", "oxo.", "oxxo", ".oo."];
	let top = Math.round(y - 3 - up * 0.5);
	figure.mark(pixels(eye, Math.round(x - 7), top), pixels(flip(eye), Math.round(x + 3), top));
	drawCrown(figure, [x, y - 6.6]);
}

/** Draws its head by the side it is seen from. */
function drawHead(figure: Figure, at: Point, moment: Moment): void {
	if (moment.view === "side") return drawSide(figure, at, moment);
	if (moment.view === "down") return drawFront(figure, at, moment);
	let [x, y] = at;
	for (let side of [-1, 1]) drawEar(figure, [x + side * 10, y - 5], 5.6, false);
	figure.draw(ball(x, y, 10, 8.6, "abc"));
	figure.mark(pixels(["c..c", ".cc."], x - 2, y + 2));
	drawCrown(figure, [x, y - 6.4]);
}

/** Its tails, tangled where they begin, which rise as it gathers. */
function drawTails(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isTired, step, thrust, view } = moment;
	let lift = isTired ? -5 : Math.max(0, -thrust) * 9 + (isSquealing(moment) ? 9 : 0);
	let ways = view === "side" ? [-1, -0.72, -0.44] : [1, -1, 0.62];
	for (let [index, way] of ways.entries()) {
		let sway = step * (index % 2 === 0 ? 1.4 : -1.4);
		figure.draw(
			limb(
				curve([
					[x + way * 5, y + 8],
					[x + way * 15, y + 13 - lift * 0.4],
					[x + way * 22, y + 7 - index * 2.5 - lift + sway],
					[x + way * 19, y - 1 - index * 3 - lift - sway],
				]),
				1.9,
				0.8,
				"tu",
			),
		);
	}
}

/** The torn mantle behind it, over its tails. */
function drawBack(figure: Figure, [x, y]: Point, moment: Moment): void {
	drawTails(figure, [x, y], moment);
	if (moment.view === "up") return;
	drawMantle(figure, [x, y], moment);
}

/** The mantle, whose edge ends in points of many lengths. */
function drawMantle(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let sway = step * 1.4 - thrust * 1.6;
	let [left, right] = view === "side" ? [-15, 2] : [-14.5, 14.5];
	let edge = [13, 9, 15, 10, 14, 9, 13].map((down, index): Point => {
		return [x + right + ((left - right) * index) / 6 + sway, y + down];
	});
	figure.draw(flat([[x - 8, y - 8], [x + (view === "side" ? 4 : 8), y - 8], ...edge], "d"));
	for (let fold of view === "side" ? [-6] : [-7, 7]) {
		figure.mark(
			limb(
				[
					[x + fold * 0.8, y - 3],
					[x + fold + sway * 0.6, y + 8],
				],
				0.8,
				0.8,
				"f",
			),
		);
	}
}

/** The pale belly, and the clasp and the collar of the mantle, which covers its back seen from behind. */
function drawClothes(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	if (view === "up") drawMantle(figure, [x, y], moment);
	else figure.mark(ball(x + (view === "side" ? 4 : 0), y + 2, 7, 7.4, "sS"));
	let tufts = view === "side" ? [-6, -2, 2, 6] : [-9, -5, -1.5, 2, 5.5, 9];
	figure.draw(...tufts.map((at) => ball(x + at, y - 8 + Math.abs(at) * 0.14, 2.8, 2.3, "de")));
	if (view !== "up") figure.draw(ball(x + (view === "side" ? 5 : 0), y - 6, 2, 2, "yY"));
}

const KING: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 4, width: 3, apart: 5, tones: "abc", foot: "tu" },
	torso: { width: 11.4, height: 10.4, tones: "abc" },
	arm: { length: 9.5, width: 2.4, tones: "abc", hand: "tu" },
	neck: 7.5,
	style: "swing",
	lifts: (moment) => {
		if (!isSquealing(moment)) return null;
		return choose({ elbow: [7, -1] as Point, hand: [10, -9] as Point }, [
			moment.view === "side",
			{ elbow: [6, 1], hand: [11, -6] },
		]);
	},
	head: drawHead,
	back: drawBack,
	clothes: drawClothes,
};

/** The rat king. */
export const RAT_KING: StyleCreature = {
	head: 42,
	poses: { squeal: "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.7,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), KING, moment),
		palettes: coatsOf({
			a: "#b4a49c",
			b: "#786a6c",
			c: "#463c48",
			d: "#7cb068",
			e: "#48784c",
			f: "#2c4c3c",
			r: "#e04858",
			s: "#efe2cc",
			S: "#bca692",
			t: "#ffb8ac",
			u: "#c87078",
			v: "#6c2c40",
			x: "#ff5040",
			y: "#ffd850",
			Y: "#c08020",
		}),
	},
};
