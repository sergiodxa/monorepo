/**
 * The harpy queen: wings that would cover a door, a gown of violet plumage up to a high collar, and a crown of gold
 * quills over pale hair. She opens both wings to call, and strikes with her feet ahead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Moment } from "../creature";
import type { Point } from "../figure";

import { coatsOf } from "../creature";
import { ball, choose, Figure, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { crownOf } from "./crown";

const FRAME = { width: 108, height: 88 } as const;
const FEET: Point = [54, 76];

/** How high she flies over her shadow, which she comes down by to rest. */
const LIFT = 10;

/** How a wing is held: its wrist and its tip from the shoulder, going outwards. */
interface Hold {
	wrist: Point;
	tip: Point;
}

/** Whether she calls her own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** How she holds her wings in a moment: beating, wide open to call, high before a blow, or folded. */
function holdOf(moment: Moment): Hold {
	let { frame, isHurt, isTired, thrust } = moment;
	let beats: ReadonlyArray<Hold> = [
		{ wrist: [15, -8], tip: [34, -6] },
		{ wrist: [16, -3], tip: [35, 6] },
		{ wrist: [14, 3], tip: [29, 18] },
		{ wrist: [16, -3], tip: [35, 6] },
	];
	return choose<Hold>(
		beats[frame % 4]!,
		[isTired, { wrist: [9, 3], tip: [7, 25] }],
		[isHurt, { wrist: [12, -6], tip: [21, 14] }],
		[isCalling(moment), { wrist: [17, -13], tip: [38, -23 - (frame % 2) * 3] }],
		[thrust < 0, { wrist: [15, -13], tip: [25, -25 + thrust * 3] }],
		[thrust > 0, { wrist: [18, -4], tip: [38, 7] }],
	);
}

/** One wing from its shoulder: seven long feathers with gold ends under an arm of plumage. */
function drawWing(figure: Figure, [x, y]: Point, side: number, { tip, wrist }: Hold): void {
	let at = ([out, down]: Point): Point => [x + side * out, y + down];
	for (let index = 6; index >= 0; index--) {
		let share = index / 6;
		let bow = Math.sin(share * Math.PI) * 6;
		let from: Point = [wrist[0] * (1 - share * 0.85), wrist[1] * (1 - share) + share * 2];
		let to: Point = [
			tip[0] * (1 - share) + share * 5 + (wrist[0] * bow) / 14,
			tip[1] * (1 - share) + share * 16 + bow,
		];
		let near: Point = [from[0] + (to[0] - from[0]) * 0.8, from[1] + (to[1] - from[1]) * 0.8];
		figure.draw(limb([at(from), at(to)], 3.4, 2.2, "bc"));
		figure.mark(limb([at(near), at(to)], 1.2, 1.1, "y"));
	}
	figure.draw(limb([at([0, 0]), at(wrist)], 5, 4.6, "abb"));
	figure.mark(limb([at([2, -2]), at([wrist[0], wrist[1] - 2])], 0.8, 0.8, "A"));
}

/** A foot with three long talons, open as she strikes. */
function drawFoot(figure: Figure, hip: Point, [x, y]: Point, way: number): void {
	figure.draw(limb([hip, [x, y - 3]], 3.8, 2.2, "bc"));
	for (let across of [-3.6, 0, 3.6])
		figure.draw(
			limb(
				[
					[x, y - 2],
					[x + way * 2 + across, y + 2],
				],
				1.5,
				1,
				"yY",
			),
		);
}

/** The train of her gown, five feathers in a fan that end in gold. */
function drawTrain(figure: Figure, [x, y]: Point, lean: number): void {
	for (let across of [-10, 10, -5, 5, 0]) {
		let end: Point = [x + across + lean, y + 15 - Math.abs(across) * 0.4];
		figure.draw(limb([[x, y], end], 2.6, 3.2, across === 0 ? "ab" : "bc"));
		figure.mark(ball(end[0], end[1] + 0.6, 1.6, 1.6, "yY"));
	}
}

/** Her crown: a gold band with quills that open like a tail. */
function drawCrown(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(crownOf([x, y], 7, [7, 11, 14, 11, 7], { dip: 3.4, lean: 1.5 }), "y"),
		limb(
			[
				[x - 7, y],
				[x + 7, y],
			],
			1.4,
			1.4,
			"Y",
		),
	);
	figure.mark(ball(x, y - 4.4, 1.5, 2.2, "r"));
}

/** Her hair: pale and long, combed back into points. */
function drawHair(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x + 4, y - 9],
					[x - 7, y - 10],
					[x - 13, y - 3],
					[x - 11, y + 2],
					[x - 17, y + 8],
					[x - 10, y + 8],
					[x - 11, y + 15],
					[x - 3, y + 8],
				],
				"h",
			),
		);
		return;
	}
	let half = (side: number): Point[] => [
		[x + side * 7, y - 9],
		[x + side * 12, y - 2],
		[x + side * 11, y + 4],
		[x + side * 15, y + 10],
		[x + side * 9, y + 9],
		[x + side * 8, y + 15],
		[x + side * 3, y + 8],
	];
	figure.draw(flat([...half(1), ...half(-1).reverse()], "h"));
}

/** Her head around the middle: a stern face under her hair, and from behind nothing but hair. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	if (view === "up") {
		figure.draw(ball(x, y, 10, 9, "hH"));
		drawHair(figure, [x, y], view);
		for (let across of [-5, 0, 5])
			figure.mark(
				limb(
					[
						[x + across * 0.7, y - 2],
						[x + across, y + 8],
					],
					0.6,
					0.6,
					"H",
				),
			);
		drawCrown(figure, [x, y - 5]);
		return;
	}
	drawHair(figure, [x, y], view);
	let face = x + (isSide ? 2.4 : 0);
	figure.draw(ball(face, y + 1, isSide ? 7.6 : 8.6, 7.8, "ssS"));
	figure.mark(ball(face - (isSide ? 1 : 0), y - 5, 7.6, 3, "hH"));
	drawEyes(figure, [face + (isSide ? 1.6 : 0), y], moment, ["ooo", ".xo", ".xo"], 1);
	let isOpen = isCalling(moment) || thrust !== 0 || isHurt;
	let mouth = choose(["rr"], [isTired, ["oo"]], [isOpen, ["oooo", "orro", ".oo."]]);
	figure.mark(
		pixels(mouth, Math.round(face + (isSide ? 4 : 0) - mouth[0]!.length / 2), Math.round(y + 5)),
	);
	drawCrown(figure, [x - (isSide ? 1 : 0), y - 5.6]);
}

/** Her gown of plumage, with a high pale collar and a chain of gold. */
function drawGown(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let wide = view === "side" ? 8 : 9.6;
	figure.draw(ball(x, y + 1, wide, 11.4, "abc"));
	for (let [row, across] of [
		[4, -4],
		[4, 4],
		[8, 0],
		[8, -6],
		[8, 6],
	] as const)
		if (Math.abs(across) < wide - 2)
			figure.mark(pixels(["c.c", ".c."], Math.round(x + across - 1), Math.round(y + row - 1)));
	let tufts = view === "side" ? [-6, -2, 2, 6] : [-9, -6, -3, 0, 3, 6, 9];
	figure.draw(
		...tufts.map((across) => ball(x + across, y - 7 + Math.abs(across) * 0.12, 2.8, 4, "mmM")),
	);
	if (view === "up") return;
	let front = view === "side" ? 3 : 0;
	figure.draw(ball(x + front, y - 1.4, 2.4, 2.6, "yY"));
	figure.mark(ball(x + front, y - 1.4, 1, 1.2, "r"));
}

/** Draws her in a moment. */
function drawQueen(moment: Moment): Figure {
	let { frame, isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let isUp = view === "up";
	let strike = Math.max(0, thrust);
	let x = FEET[0] + (isSide ? choose(thrust * 3, [isHurt, -2]) : 0);
	let y = 51 + (isTired ? LIFT + sink * 0.5 - 2 : sink * 1.4) + strike * 3;
	let hold = holdOf(moment);
	let feet = (): void => {
		let sway = isTired ? 0 : (frame % 2) * 0.8;
		if (isSide)
			for (let across of [2, -2])
				drawFoot(
					figure,
					[x + across, y + 8],
					[x + across + strike * 12, y + 16 - strike * 3 - sway],
					1,
				);
		else
			for (let side of [-1, 1])
				drawFoot(
					figure,
					[x + side * 4, y + 8],
					[x + side * (4.4 + strike * 2), y + 16 + strike * 2 - sway],
					0,
				);
	};
	if (!isUp) drawTrain(figure, [x - (isSide ? 6 : 0), y + 6], isSide ? -10 : 0);
	if (isSide) {
		drawWing(figure, [x + 3, y - 4], -1, {
			wrist: [hold.wrist[0] * 0.5, hold.wrist[1] - 2],
			tip: [hold.tip[0] * 0.7 - 4, hold.tip[1] - 4],
		});
	} else if (!isTired)
		for (let side of [-1, 1]) drawWing(figure, [x + side * 7, y - 3], side, hold);
	feet();
	drawGown(figure, [x, y], moment);
	if (!isSide && isTired)
		for (let side of [-1, 1]) drawWing(figure, [x + side * 8, y - 4], side, hold);
	if (isUp) drawTrain(figure, [x, y + 6], 0);
	let head: Point = [
		x + (isSide ? 3 + strike * 2 : 0),
		y - 18 + (isTired ? 3 : 0) + (isUp ? 0 : strike * 2),
	];
	figure.head([x + (isSide ? 2 : 0), y - 9], () => drawHead(figure, head, moment));
	if (isSide)
		drawWing(figure, [x - 1, y - 4], -1, {
			wrist: [hold.wrist[0] * 0.7, hold.wrist[1]],
			tip: [hold.tip[0] * 0.95, hold.tip[1]],
		});
	return figure;
}

/** The harpy queen. */
export const HARPY_QUEEN: StyleCreature = {
	head: 72,
	poses: { "nest-call": "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.3,
		lift: LIFT,
		rest: "back",
		extras: ["drink"],
		draw: drawQueen,
		palettes: coatsOf({
			A: "#f0c8ff",
			a: "#c080ec",
			b: "#8044b8",
			c: "#4c2878",
			h: "#fff4cc",
			H: "#d8b878",
			m: "#fff8f0",
			M: "#c8b8d8",
			s: "#ffdcc0",
			S: "#e0a48c",
			y: "#ffd850",
			Y: "#c08028",
			r: "#e04068",
			x: "#38c8a0",
		}),
	},
};
