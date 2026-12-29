/**
 * The lamia queen: closed plate of gold from the waist up under the hood of a cobra, and below it a snake in bands of
 * emerald and cream, thick as a column, which she stands on. Her scepter has the head of another snake.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { ball, choose, curve, Figure, flat, limb, pixels, reach, rod } from "../figure";
import { drawEyes } from "../human";

import { crownOf } from "./crown";

const FRAME = { width: 104, height: 88 } as const;
const FEET: Point = [52, 78];

/** Whether she calls her own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** The bands of her tail along a line, from its thick end to its thin one. */
function bands(line: ReadonlyArray<Point>, from: number, to: number): Shape[] {
	let last = line.length - 1;
	let thick = (index: number): number => from + ((to - from) * index) / last;
	return line
		.slice(1)
		.map((end, index) =>
			limb([line[index]!, end], thick(index), thick(index + 1), index % 3 === 2 ? "def" : "abc"),
		);
}

/** The near half of a turn of her body, seen from above. */
function turnOf([x, y]: Point, wide: number, way: number): Point[] {
	return Array.from({ length: 12 }, (_, index): Point => {
		let angle = (index / 11) * Math.PI;
		return [x - way * Math.cos(angle) * wide, y + Math.sin(angle) * wide * 0.32];
	});
}

/** The end of her tail, which lifts behind her and lashes ahead as she strikes. */
function drawTail(figure: Figure, { frame, isHurt, isTired, thrust, view }: Moment): void {
	let sway = frame % 2;
	let ends = choose<Point[]>(
		[
			[16, -7],
			[28, -5],
			[33, -14],
			[28, -23 - sway],
		],
		[
			isTired || isHurt,
			[
				[16, -6],
				[28, -3],
				[37, -4 - sway],
			],
		],
		[
			thrust < 0,
			[
				[16, -7],
				[30, -10],
				[36, -24],
				[27, -37 - sway],
			],
		],
		[
			thrust > 0 && view !== "up",
			[
				[-12, -4],
				[2, 3],
				[20, 2],
				[32 + thrust * 5, -5],
			],
		],
		[
			thrust > 0,
			[
				[16, -9],
				[30, -18],
				[26, -33],
				[10, -40],
			],
		],
	);
	let line = curve(ends.map(([across, down]): Point => [FEET[0] + across, FEET[1] + down]));
	figure.draw(...bands(line, 6, 1.1));
}

/** Her coils, three turns one over the other, up to the waist. */
function drawCoils(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { step, thrust, view } = moment;
	let isBefore = thrust > 0 && view !== "up";
	let spread = step + Math.max(0, -thrust) * 3;
	let floor = FEET[1];
	if (!isBefore) drawTail(figure, moment);
	figure.draw(ball(FEET[0], floor - 8, 18 + spread, 6.4, "bc"));
	figure.draw(...bands(turnOf([FEET[0], floor - 9], 16 + spread, 1), 6.4, 6.4));
	figure.draw(...bands(turnOf([FEET[0], floor - 17], 12 + spread * 0.5, -1), 5.8, 5.8));
	figure.draw(
		...bands(
			curve([
				[FEET[0], floor - 20],
				[x, y + 13],
				[x, y + 6],
			]),
			7.4,
			6.8,
		),
	);
	if (isBefore) drawTail(figure, moment);
}

/** Her plate of gold, closed up to the neck, over a sash of crimson. */
function drawPlate(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let isSide = view === "side";
	let wide = isSide ? 6.4 : 8;
	let front = isSide ? 2.4 : 0;
	figure.draw(
		limb(
			[
				[x, y - 3],
				[x, y + 4],
			],
			wide + 0.8,
			wide - 0.6,
			"yyY",
		),
		limb(
			[
				[x - wide, y + 7],
				[x + wide, y + 7],
			],
			2.4,
			2.4,
			"rR",
		),
	);
	for (let down of [-1, 2, 5])
		figure.mark(
			limb(
				[
					[x - wide + 1.4, y + down],
					[x, y + down + 1],
					[x + wide - 1.4, y + down],
				],
				0.5,
				0.5,
				"Y",
			),
		);
	if (view !== "up") figure.draw(ball(x + front, y + 7, 2.4, 2.2, "gG"));
	for (let side of isSide ? [0] : [-1, 1])
		figure.draw(ball(x + side * (wide + 1), y - 5, 4.4, 3.6, "yyY"));
}

/** The hood of a cobra that opens around her head, wider as she threatens. */
function drawHood(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isTired, thrust, view } = moment;
	let open = choose(0, [isTired, -3], [thrust !== 0 || isCalling(moment), 2.4]);
	let isSide = view === "side";
	let [back, front] = isSide ? [-14 - open, 3] : [-15 - open, 15 + open];
	let middle = isSide ? x - 4 : x;
	figure.draw(
		flat(
			[
				[middle - 4, y - 11],
				[middle + 4, y - 11],
				[x + front * 0.8, y - 5],
				[x + front, y + 4],
				[x + front * 0.5, y + 15],
				[x + back * 0.5, y + 15],
				[x + back, y + 4],
				[x + back * 0.8, y - 5],
			],
			"b",
		),
	);
	if (view === "up") return;
	for (let side of isSide ? [-1] : [-1, 1]) {
		figure.mark(
			limb(
				[
					[x + side * 10, y - 3],
					[x + side * 12, y + 4],
					[x + side * 7, y + 12],
				],
				1.4,
				1,
				"d",
			),
		);
	}
}

/** The bands on the back of the hood, which point down to her tail. */
function drawBackOfHood(figure: Figure, [x, y]: Point): void {
	for (let [index, wide] of [11, 10, 7].entries())
		figure.mark(
			limb(
				[
					[x - wide, y - 3 + index * 6],
					[x, y + 1 + index * 6],
					[x + wide, y - 3 + index * 6],
				],
				1.3,
				1.3,
				index === 1 ? "e" : "d",
			),
		);
}

/** Her crown: a band of gold with a small snake that rises in the middle. */
function drawCrown(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(crownOf([x, y], 7.4, [6, 8, 8, 6], { dip: 3, lean: 1.2 }), "y"),
		limb(
			[
				[x - 7.4, y],
				[x + 7.4, y],
			],
			1.5,
			1.5,
			"Y",
		),
		limb(
			[
				[x, y],
				[x, y - 8],
				[x + 1.6, y - 11],
			],
			1.8,
			1.8,
			"gG",
		),
	);
	figure.mark(pixels(["r"], Math.round(x + 1.6), Math.round(y - 12)));
}

/** Her head around the middle, dark hair and a calm face inside the hood. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	drawHood(figure, [x, y], moment);
	if (view === "up") {
		drawBackOfHood(figure, [x, y]);
		drawCrown(figure, [x, y - 7]);
		return;
	}
	let face = x + (isSide ? 2 : 0);
	figure.draw(ball(x, y, 9.4, 8.6, "hH"), ball(face, y + 2, isSide ? 7 : 7.6, 6.6, "sS"));
	figure.mark(ball(face, y - 3.4, 7, 2.8, "hH"));
	for (let side of isSide ? [-1] : [-1, 1])
		figure.draw(
			limb(
				[
					[x + side * 8, y + 1],
					[x + side * 8, y + 10],
				],
				2.2,
				1.8,
				"hH",
			),
		);
	drawEyes(figure, [face + (isSide ? 1.4 : 0), y + 1], moment, ["ooo", "gxo", ".xo"], 1);
	let isOpen = isCalling(moment) || thrust > 0;
	let mouth = choose(["rr"], [isTired || isHurt, ["oo", "oo"]], [isOpen, ["wrrw", ".oo."]]);
	figure.mark(
		pixels(mouth, Math.round(face + (isSide ? 3 : 0) - mouth[0]!.length / 2), Math.round(y + 6)),
	);
	drawCrown(figure, [x, y - 6]);
}

const QUEEN: Biped = {
	x: FEET[0],
	feet: 50,
	leg: { length: 0, width: 0, apart: 0, tones: "b", foot: "b" },
	torso: { width: 8, height: 8.4, tones: "yyY" },
	arm: { length: 12, width: 2.4, tones: "yY", hand: "sS" },
	neck: 13,
	style: "cast",
	lifts: (moment) => (isCalling(moment) ? { elbow: [8, -2], hand: [11, -12] } : null),
	clothes: (figure, at, moment) => {
		drawCoils(figure, at, moment);
		drawPlate(figure, at, moment);
	},
	head: drawHead,
	held: (figure, hand, angle, { thrust }) => {
		figure.draw(rod(hand, angle, -12, 12, 1.1, "yY"));
		let at = (along: number, across: number): Point =>
			reach(reach(hand, angle, along), angle + 90, across);
		figure.draw(
			limb([at(12, 0), at(16, -3), at(20, 0)], 1.8, 2, "gG"),
			ball(...at(21, 1.4), 3, 2.6, "gG"),
		);
		figure.mark(ball(...at(21.4, 2), thrust === 0 ? 0.9 : 1.6, thrust === 0 ? 0.9 : 1.6, "r"));
	},
};

/** The lamia queen. */
export const LAMIA_QUEEN: StyleCreature = {
	head: 74,
	poses: { "queen-hiss": "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2.2,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), QUEEN, moment),
		palettes: coatsOf({
			a: "#58d890",
			b: "#20905c",
			c: "#105040",
			d: "#fff0b8",
			e: "#e0c078",
			f: "#a07848",
			g: "#90f0a0",
			G: "#38a068",
			h: "#4c3460",
			H: "#2c1c40",
			s: "#e8b088",
			S: "#b07050",
			y: "#ffd458",
			Y: "#b87828",
			r: "#e03c50",
			R: "#881c3c",
			x: "#e8c020",
		}),
	},
};
