/**
 * The triton king: a white beard to its belt, shells on its shoulders, and a crown of red coral. It rises over a coiled
 * tail, and blows a conch as long as its arm.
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
import { ball, choose, curve, Figure, flat, limb, reach, rod } from "../figure";
import { drawEyes } from "../human";

const FRAME = { width: 92, height: 78 } as const;
const FEET: Point = [46, 64];

/** Whether it calls its own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** The coils of its tail, with a fin as wide as an oar. */
function drawTail(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let way = view === "up" ? -1 : 1;
	let floor = FEET[1];
	let end: Point = [x - way * 23, floor - 12 - step * 2];
	figure.draw(
		limb(
			curve([[x + way * 5, floor - 3], [x - way * 11, floor - 1], [x - way * 21, floor - 5], end]),
			6,
			2.2,
			"abc",
		),
		flat(
			[
				[end[0] + 2, end[1] + 2],
				[end[0] + way * 6, end[1] - 11],
				[end[0], end[1] - 6],
				[end[0] - way * 9, end[1] - 10],
				[end[0] - 2, end[1] + 2],
			],
			"d",
		),
		ball(x + way, floor - 3.6, 14, 5.6, "abc"),
		limb(
			[
				[x, y + 4],
				[x + way, floor - 7],
			],
			8,
			10,
			"abc",
		),
	);
	if (view === "up") return;
	let front = view === "side" ? 4 : 0;
	for (let row of [0, 3.6, 7.2]) figure.mark(ball(x + front, y + 9 + row, 5 + row * 0.2, 1.2, "g"));
}

/** Its conch, from its mouth to the lips of the shell, with the fingers around it. */
function drawConch(figure: Figure, [x, y]: Point, way: number): void {
	let end: Point = [x + way * 15, y - 4];
	figure.draw(
		limb([[x, y], [x + way * 7, y - 1], end], 1.2, 5.4, "pPq"),
		ball(end[0] + way, end[1], 3, 5.6, "qR"),
	);
	for (let along of [5, 8.4, 11.6])
		figure.mark(
			limb(
				[
					[x + way * along, y - 1 - along * 0.35],
					[x + way * (along + 1), y + 1 + along * 0.12],
				],
				0.5,
				0.5,
				"q",
			),
		);
	figure.draw(ball(x + way * 8, y + 2.6, 2.8, 2.8, "ab"));
}

/** Its crown: branches of coral out of a band of gold. */
function drawCoral(figure: Figure, [x, y]: Point): void {
	for (let [across, tall, side] of [
		[-7, 9, -1],
		[7, 9, 1],
		[-3, 12, 1],
		[3, 13, 1],
	] as const) {
		let top: Point = [x + across * 1.3, y - tall];
		figure.draw(
			limb([[x + across, y], [x + across * 1.05, y - tall * 0.55], top], 1.4, 1, "rR"),
			limb(
				[
					[x + across * 1.05, y - tall * 0.5],
					[x + across * 1.05 + side * 3, y - tall * 0.85],
				],
				1,
				0.8,
				"rR",
			),
		);
	}
	figure.draw(
		limb(
			[
				[x - 7.6, y],
				[x + 7.6, y],
			],
			1.6,
			1.6,
			"yY",
		),
	);
	figure.mark(ball(x, y, 1.4, 1.4, "w"));
}

/** Its head around the middle: fins for ears, heavy brows, and the beard. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { step, thrust, view } = moment;
	let isSide = view === "side";
	for (let side of isSide ? [-1] : [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 5, y - 5],
					[x + side * 16, y - 10],
					[x + side * 13, y - 3],
					[x + side * 16, y + 2],
					[x + side * 12, y + 3],
					[x + side * 5, y + 5],
				],
				"d",
			),
		);
	if (view === "up" && isCalling(moment)) drawConch(figure, [x - 2, y + 4], -1);
	figure.draw(ball(x, y, isSide ? 9 : 9.8, 9, "abc"));
	if (view === "up") {
		figure.draw(ball(x, y + 5, 8, 6, "hHI"));
		drawCoral(figure, [x, y - 6]);
		return;
	}
	let front = isSide ? 4 : 0;
	let sway = step * 1.4 - thrust;
	figure.draw(
		flat(
			[
				[x - 8 + front, y + 2],
				[x + 8 + front * 0.6, y + 2],
				[x + 8 + front * 0.5, y + 9],
				[x + 4 + front + sway, y + 17],
				[x + front + sway, y + 21],
				[x - 4 + front + sway, y + 16],
				[x - 8 + front, y + 9],
			],
			"H",
		),
	);
	figure.mark(
		...[-4, 0, 4].map((across) =>
			limb(
				[
					[x + front + across, y + 5],
					[x + front + across * 0.7 + sway, y + 15],
				],
				1,
				0.6,
				"h",
			),
		),
	);
	figure.draw(ball(x + front, y + 3.4, 6.4, 1.9, "hH"), ball(x + front * 1.6, y + 0.8, 2, 2, "ab"));
	drawEyes(figure, [x + (isSide ? 2 : 0), y - 3], moment, ["hhhh", ".xxo"], isSide ? 1 : 2);
	drawCoral(figure, [x - (isSide ? 1 : 0), y - 6.6]);
	if (isCalling(moment)) drawConch(figure, [x + front + 2, y + 4.6], 1);
}

/** Its cape of weed behind it. */
function drawCape(figure: Figure, [x, y]: Point, { step, thrust, view }: Moment): void {
	let sway = step * 1.5 - thrust * 2;
	let isSide = view === "side";
	let [left, right] = isSide ? [-15, -1] : [-14, 14];
	figure.draw(
		flat(
			[
				[x - (isSide ? 5 : 9), y - 8],
				[x + (isSide ? 2 : 9), y - 8],
				[x + right + sway, y + 13],
				[x + (left + right) / 2 + 4 + sway, y + 10],
				[x + (left + right) / 2 + sway, y + 15],
				[x + (left + right) / 2 - 4 + sway, y + 10],
				[x + left + sway, y + 14],
			],
			"v",
		),
	);
	for (let share of isSide ? [0.3, 0.7] : [0.15, 0.38, 0.62, 0.85])
		figure.mark(
			limb(
				[
					[x + (left + (right - left) * share) * 0.6, y - 4],
					[x + left + (right - left) * share + sway, y + 9],
				],
				0.6,
				0.6,
				"V",
			),
		);
}

/** Its trident, taller than it is, with three points of light. */
function drawTrident(figure: Figure, hand: Point, angle: number): void {
	figure.draw(rod(hand, angle, -17, 15, 1.3, "yY"));
	let neck = reach(hand, angle, 15);
	let bar = [-90, 90].map((turn) => reach(neck, angle + turn, 7));
	figure.draw(limb([bar[0]!, bar[1]!], 1.4, 1.4, "yY"));
	for (let foot of [bar[0]!, neck, bar[1]!]) {
		let long = foot === neck ? 13 : 9;
		figure.draw(
			flat([reach(foot, angle - 90, 2), reach(foot, angle, long), reach(foot, angle + 90, 2)], "w"),
		);
	}
}

const KING: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 14, width: 0, apart: 0, tones: "a", foot: "a" },
	torso: { width: 10, height: 9, tones: "abc" },
	arm: { length: 12, width: 3, tones: "abc", hand: "ab" },
	shoulders: 11,
	neck: 10,
	style: "swing",
	lifts: (moment) => {
		if (!isCalling(moment)) return null;
		return moment.view === "side"
			? { elbow: [9, 7], hand: [17, -1] }
			: { elbow: [5, 7], hand: [-1, -0.5] };
	},
	back: drawCape,
	clothes: (figure, at, moment) => {
		drawTail(figure, at, moment);
		let [x, y] = at;
		let isSide = moment.view === "side";
		figure.draw(ball(x, y - 1, isSide ? 8.6 : 10, 9, "abc"));
		if (moment.view !== "up") figure.mark(ball(x + (isSide ? 3 : 0), y, 6, 6.6, "gG"));
		figure.draw(
			limb(
				[
					[x - (isSide ? 8 : 9.4), y + 7],
					[x + (isSide ? 8 : 9.4), y + 7],
				],
				1.7,
				1.7,
				"yY",
			),
		);
		for (let side of isSide ? [0] : [-1, 1]) {
			let shell: Point = [x + side * 11, y - 7];
			figure.draw(ball(shell[0], shell[1], choose(5.4, [isSide, 5]), 4.4, "pPq"));
			for (let across of [-2.4, 0, 2.4])
				figure.mark(
					limb(
						[
							[shell[0], shell[1] - 3],
							[shell[0] + across * 1.3, shell[1] + 2.6],
						],
						0.4,
						0.4,
						"q",
					),
				);
		}
	},
	head: drawHead,
	held: (figure, hand, angle, { isBare }) => {
		if (!isBare) drawTrident(figure, hand, angle);
	},
};

/** The triton king. */
export const TRITON_KING: StyleCreature = {
	head: 62,
	poses: { conch: "drink" },
	thrown: { trident: "reef/trident" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.7,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), KING, moment),
		palettes: coatsOf({
			a: "#90e0d0",
			b: "#3c98a8",
			c: "#205078",
			d: "#ff9858",
			g: "#e0f8d0",
			G: "#a0cca0",
			h: "#ffffff",
			H: "#c8dcec",
			I: "#88a0c0",
			p: "#fff0d8",
			P: "#f0b8a0",
			q: "#b87878",
			v: "#3c8060",
			V: "#245444",
			r: "#f86058",
			R: "#a82848",
			y: "#ffe08c",
			Y: "#b87c38",
			x: "#ffe860",
		}),
	},
};
