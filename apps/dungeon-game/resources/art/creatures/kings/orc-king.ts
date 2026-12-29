/**
 * The orc king: shoulders wider than a door, a white wolf over them and a crown of iron with two horns. It holds an axe
 * of two blades, and throws its head back to shout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { ball, choose, Figure, flat, limb, pixels, reach, rod } from "../figure";
import { drawEyes } from "../human";

import { crownOf } from "./crown";

const FRAME = { width: 96, height: 78 } as const;
const FEET: Point = [48, 66];

/** Whether it calls its own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** Its crown: a band of iron with a horn on each side and a red stone. */
function drawCrown(figure: Figure, [x, y]: Point, isSide: boolean): void {
	for (let side of isSide ? [-1] : [-1, 1]) {
		let root: Point = [x + side * (isSide ? 2 : 8), y - 1];
		figure.draw(
			limb([root, [root[0] + side * 6, y - 4], [root[0] + side * 7.6, y - 12]], 2.8, 0.7, "tT"),
		);
	}
	figure.draw(
		flat(crownOf([x, y], 8.4, [6, 8.6, 6], { dip: 3.4, lean: 1 }), "l"),
		limb(
			[
				[x - 8.6, y],
				[x + 8.6, y],
			],
			1.7,
			1.7,
			"mM",
		),
	);
	figure.mark(ball(x + (isSide ? 3 : 0), y - 3, 1.7, 2, "r"));
}

/** Its jaw with two long tusks, wide open as it shouts. */
function drawJaw(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let front = isSide ? 4 : 0;
	let gape = choose(0, [isCalling(moment), 5], [moment.thrust > 0, 2], [moment.isTired, 1.6]);
	figure.draw(ball(x + front, y + 6 + gape * 0.6, isSide ? 7.4 : 9.4, 5 + gape * 0.6, "abc"));
	if (gape > 1) {
		figure.mark(ball(x + front * 1.4, y + 5.4 + gape * 0.5, isSide ? 5 : 6.4, gape * 0.8, "o"));
		figure.mark(ball(x + front * 1.4, y + 6 + gape * 0.8, isSide ? 3 : 4, gape * 0.4, "R"));
	} else {
		figure.mark(pixels([isSide ? "oooooooo" : "oooooooooooo"], x - (isSide ? -2 : 6), y + 6));
	}
	let tusk = ["w.", "ww", "ws"];
	if (isSide) figure.mark(pixels(tusk, Math.round(x + 8), Math.round(y + 3)));
	else
		figure.mark(
			pixels(tusk, Math.round(x - 8), Math.round(y + 3)),
			pixels([".w", "ww", "sw"], Math.round(x + 6), Math.round(y + 3)),
		);
}

/** Its head around the middle, low between its shoulders. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, view } = moment;
	let isSide = view === "side";
	let droop = isHurt ? 4 : 0;
	for (let side of isSide ? [] : [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 7, y - 3],
					[x + side * 17, y - 3 + droop],
					[x + side * 14, y + 1.6 + droop],
					[x + side * 7, y + 4],
				],
				side < 0 ? "a" : "b",
			),
		);
	figure.draw(ball(x, y, 10.4, 9, "abc"));
	if (view === "up") {
		figure.draw(
			limb(
				[
					[x, y - 3],
					[x, y + 8],
				],
				3,
				2,
				"hH",
			),
			ball(x, y + 9, 2, 1.4, "yY"),
		);
		drawCrown(figure, [x, y - 4.4], false);
		return;
	}
	drawJaw(figure, [x, y], moment);
	figure.draw(ball(x + (isSide ? 9.6 : 0), y + 1.6, isSide ? 2.4 : 3, 2, "ab"));
	drawEyes(figure, [x + (isSide ? 2.6 : 0), y - 3], moment, ["oooo", "xxoo"], isSide ? 1 : 2);
	if (!isSide) figure.mark(pixels(["c", "c", ".", "c", "c"], Math.round(x + 5), Math.round(y - 4)));
	if (isSide)
		figure.draw(
			flat(
				[
					[x - 1, y - 2],
					[x - 11, y - 3 + droop],
					[x - 8, y + 2 + droop],
					[x - 1, y + 3],
				],
				"b",
			),
		);
	drawCrown(figure, [x, y - 5], isSide);
}

/** Its cloak, dark red, with the hem torn by the years. */
function drawCloak(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let sway = step * 1.5 - thrust * 2;
	let isSide = view === "side";
	let [left, right] = isSide ? [-19, -2] : [-18, 18];
	let hem = [14, 11, 15, 12, 15, 11, 14].map((down, index): Point => {
		return [x + right + ((left - right) * index) / 6 + sway, y + down + 3];
	});
	figure.draw(flat([[x - (isSide ? 7 : 12), y - 9], [x + (isSide ? 2 : 12), y - 9], ...hem], "r"));
	for (let share of isSide ? [0.35] : [0.2, 0.5, 0.8])
		figure.mark(
			limb(
				[
					[x + (left + (right - left) * share) * 0.6, y],
					[x + left + (right - left) * share + sway, y + 13],
				],
				0.8,
				0.8,
				"R",
			),
		);
}

/** The wolf over its shoulders, whose head rests on one of them. */
function drawPelt(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	let isSide = view === "side";
	let tufts = isSide ? [-8, -4, 0, 4, 8] : [-14.5, -10.5, -6, -2, 2, 6, 10.5, 14.5];
	figure.draw(
		...tufts.map((across) => ball(x + across, y - 8 + Math.abs(across) * 0.14, 3.8, 5, "wsS")),
	);
	if (view === "up") return;
	let at: Point = [x + (isSide ? 4 : 13), y - 7];
	figure.draw(ball(at[0], at[1], 4.4, 3.8, "wsS"), ball(at[0] + 1, at[1] + 3.6, 2.4, 2.6, "sS"));
	figure.mark(
		pixels(["o..o"], Math.round(at[0] - 2), Math.round(at[1])),
		pixels(["oo"], Math.round(at[0]), Math.round(at[1] + 5)),
	);
}

const KING: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 9, width: 4, apart: 6.4, tones: "kkK", foot: "mM" },
	torso: { width: 13.4, height: 11.4, tones: "abc" },
	arm: { length: 14, width: 4, tones: "abc", hand: "ab" },
	shoulders: 14,
	neck: 11,
	style: "swing",
	lifts: (moment) => (isCalling(moment) ? { elbow: [9, -2], hand: [8, -14] } : null),
	back: drawCloak,
	clothes: (figure, at, { view }) => {
		let [x, y] = at;
		let isSide = view === "side";
		let front = isSide ? 3 : 0;
		if (view !== "up") {
			figure.mark(
				limb(
					[
						[x - 5 + front, y - 1],
						[x + front, y + 1],
						[x + 5 + front, y - 1],
					],
					0.6,
					0.6,
					"c",
				),
			);
		}
		figure.draw(
			flat(
				[
					[x - (isSide ? 9 : 11), y + 5],
					[x + (isSide ? 9 : 11), y + 5],
					[x + (isSide ? 9 : 12), y + 14],
					[x + 3, y + 12],
					[x - 3, y + 12],
					[x - (isSide ? 9 : 12), y + 14],
				],
				"k",
			),
			limb(
				[
					[x - (isSide ? 10 : 12), y + 5.6],
					[x + (isSide ? 10 : 12), y + 5.6],
				],
				2,
				2,
				"mM",
			),
		);
		if (view !== "up") {
			figure.draw(ball(x + front, y + 6, 3.4, 3.2, "wsS"));
			figure.mark(pixels(["o.o", "...", "ooo"], Math.round(x + front - 1.5), Math.round(y + 5)));
		}
		drawPelt(figure, at, view);
	},
	head: drawHead,
	held: (figure, hand, angle) => {
		figure.draw(rod(hand, angle, -8, 19, 1.5, "kK"));
		let at = (along: number, across: number): Point =>
			reach(reach(hand, angle, along), angle + 90, across);
		for (let side of [-1, 1]) {
			figure.draw(
				flat(
					[at(12, side), at(7, side * 10), at(13, side * 11.4), at(19, side * 10), at(16, side)],
					"m",
				),
			);
			figure.mark(limb([at(8, side * 9.4), at(13, side * 10.6), at(18, side * 9.4)], 1, 1, "l"));
		}
		figure.draw(ball(...at(14, 0), 2.4, 2.4, "yY"));
	},
};

/** The orc king. */
export const ORC_KING: StyleCreature = {
	head: 57,
	poses: { "war-shout": "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), KING, moment),
		palettes: coatsOf({
			a: "#b4bc94",
			b: "#74846c",
			c: "#444e50",
			h: "#6c5450",
			H: "#40303c",
			k: "#94704c",
			K: "#553a2c",
			y: "#ffd868",
			Y: "#b07830",
			l: "#dce0ec",
			m: "#8c94a8",
			M: "#505468",
			r: "#b83040",
			R: "#701c30",
			s: "#d8d8e0",
			S: "#9898b0",
			t: "#f0e0b8",
			T: "#a88c60",
			x: "#ffb838",
		}),
	},
};
