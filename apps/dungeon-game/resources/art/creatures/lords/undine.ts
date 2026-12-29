/**
 * Undine, the lady of the water: she rises from a wave that is also her gown, with hair that falls like a river, the
 * fins of a fish for ears and a pearl that never leaves her hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Biped } from "../biped";
import type { Moment } from "../creature";
import type { Figure as FigureOf, Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { ball, choose, Figure, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { driftOf, isDown, isRaising, lock } from "./parts";

const FRAME = { width: 128, height: 110 } as const;
const FEET: Point = [64, 98];

/** A crest that rises on one side of her and curls back over itself. */
function drawCrest(figure: FigureOf, [x, y]: Point, side: number, tall: number): void {
	let on = (across: number, up: number): Point => [x + side * across, y - up * tall];
	figure.draw(
		flat(
			[
				on(4, 0),
				on(26, 0),
				on(36, 10),
				on(38, 24),
				on(32, 34),
				on(22, 35),
				on(16, 28),
				on(22, 27),
				on(26, 22),
				on(22, 12),
				on(10, 6),
			],
			"b",
		),
		lock([on(37, 22), on(33, 35), on(21, 37), on(15, 28), on(20, 24)], 3.4, "dw"),
	);
	figure.mark(
		limb([on(18, 3), on(29, 12), on(31, 24)], 1.2, 0.8, "a"),
		limb([on(12, 3), on(24, 9)], 1, 0.6, "a"),
		ball(...on(42, 30), 1.6, 1.6, "d"),
		ball(...on(13, 40), 1.4, 1.4, "d"),
	);
}

/** Her gown of water, from the waist to the wave she stands on. */
function drawGown(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { lean, sway } = driftOf(moment);
	let { isTired, phase, thrust, view } = moment;
	let floor = FEET[1];
	let tall = choose(
		0.86 + phase * 0.14,
		[isTired, 0.42],
		[thrust < 0 || isRaising(moment), 1.24 + phase * 0.1],
		[thrust > 0, 1],
	);
	let isSide = view === "side";
	figure.mark(
		ball(x, floor - 3, 41 + sway, 8, "e"),
		ball(x, floor - 3, 38 + sway, 6.4, "d"),
		ball(x, floor - 3, 34 + sway, 5, "e"),
	);
	for (let side of isSide ? [thrust > 0 ? 1 : -1] : [-1, 1])
		drawCrest(figure, [x, floor - 3], side, tall + sway * 0.02 * side);
	figure.draw(
		flat(
			[
				[x - 5, y + 3],
				[x + 5, y + 3],
				[x + 10 + lean * 0.5, y + 16],
				[x + 22, floor - 4],
				[x + 8, floor],
				[x - 8, floor],
				[x - 22, floor - 4],
				[x - 10 + lean * 0.5, y + 16],
			],
			"b",
		),
	);
	figure.mark(
		...[-1, 0, 1].map((share) =>
			limb(
				[
					[x + share * 3, y + 7],
					[x + share * 7 + sway, y + 19],
					[x + share * 14, floor - 4],
				],
				0.9,
				1.8,
				share === 0 ? "d" : "a",
			),
		),
		flat(
			[
				[x + 7, y + 10],
				[x + 10, y + 16],
				[x + 21, floor - 4],
				[x + 12, floor - 2],
			],
			"c",
		),
	);
	figure.mark(
		...[-18, -9, 0, 9, 18].map((across, index) =>
			ball(x + across, floor - 3 + (index % 2), 4, 1.8, "d"),
		),
	);
	figure.draw(
		limb(
			[
				[x, y - 4],
				[x, y + 5],
			],
			isSide ? 5.8 : 7.2,
			isSide ? 4.8 : 5.2,
			"ggG",
		),
	);
	for (let row of [-3, 1])
		figure.mark(
			...[-4, 0, 4].map((across) =>
				pixels(["G.G", ".G."], Math.round(x + across - 1), Math.round(y + row)),
			),
		);
	figure.draw(
		limb(
			[
				[x - 6, y + 5],
				[x, y + 7],
				[x + 6, y + 5],
			],
			1.4,
			1.4,
			"yY",
		),
	);
	if (view !== "up") figure.draw(ball(x + (isSide ? 2 : 0), y + 7, 2.2, 2.2, "wl"));
}

/** Her hair, a fall of water down to the wave. */
function drawHair(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { frame, thrust, view } = moment;
	let sway = frame % 2 === 0 ? 1.6 : -1.6;
	let isSide = view === "side";
	let out = thrust < 0 || isRaising(moment) ? 6 : 0;
	for (let side of isSide ? [-1] : [-1, 1])
		figure.draw(
			lock(
				[
					[x + side * 3, y - 3],
					[x + side * (12 + out * 0.6), y + 6],
					[x + side * (11 + out) + sway, y + 20],
					[x + side * (17 + out * 1.6), y + 33],
				],
				6,
				"hhH",
			),
		);
	if (isSide || view === "up")
		figure.draw(
			lock(
				[
					[x - (isSide ? 4 : 0), y],
					[x - (isSide ? 9 : 0), y + 14],
					[x - (isSide ? 8 : 0) - sway, y + 26],
					[x - (isSide ? 13 : 0), y + 36],
				],
				7,
				"hhH",
			),
		);
	figure.mark(
		limb(
			[
				[x - 9, y + 5],
				[x - 10 - out * 0.7, y + 18],
			],
			0.8,
			0.6,
			"d",
		),
	);
}

/** Her head, with fins for ears and a shell for a crown. */
function drawHead(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	if (view !== "up") drawHair(figure, [x, y], moment);
	for (let side of isSide ? [-0.6] : [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 6, y + 3],
					[x + side * 18, y - 5],
					[x + side * 15, y + 1],
					[x + side * 19, y + 5],
					[x + side * 7, y + 7],
				],
				"f",
			),
			limb(
				[
					[x + side * 7, y + 3],
					[x + side * 16, y - 3],
				],
				0.9,
				0.6,
				"d",
			),
		);
	if (view === "up") {
		figure.draw(ball(x, y, 9.4, 9, "hhH"));
		drawHair(figure, [x, y], moment);
	} else {
		let face = x + (isSide ? 2 : 0);
		figure.draw(ball(x, y, 9.4, 8.8, "hhH"), ball(face, y + 2, isSide ? 7 : 7.4, 6.4, "sS"));
		figure.mark(
			flat(
				[
					[face - 8, y + 1],
					[face - 6, y - 6],
					[face + 6, y - 6],
					[face + 8, y + 1],
					[face + 4, y - 2],
					[face, y - 4],
					[face - 4, y - 2],
				],
				"h",
			),
		);
		drawEyes(figure, [face + (isSide ? 1.4 : 0), y + 1], moment, ["ooo", "xwo", "xx."], 1);
		let isOpen = thrust > 0 || isRaising(moment);
		figure.mark(
			pixels(
				isOpen || isHurt || isTired ? ["rr", "rr"] : ["rr"],
				Math.round(face + (isSide ? 3 : 0)) - 1,
				Math.round(y + 6),
			),
		);
	}
	figure.draw(
		flat(
			[
				[x - 3, y - 5],
				[x - 8, y - 11],
				[x - 5, y - 16],
				[x, y - 18],
				[x + 5, y - 16],
				[x + 8, y - 11],
				[x + 3, y - 5],
			],
			"p",
		),
		limb(
			[
				[x - 8, y - 6],
				[x + 8, y - 6],
			],
			1.4,
			1.4,
			"yY",
		),
	);
	figure.mark(
		...[-4, 0, 4].map((across) =>
			limb(
				[
					[x + across * 0.5, y - 7],
					[x + across, y - 14],
				],
				0.6,
				0.6,
				"P",
			),
		),
		ball(x, y - 6.6, 2, 2, "w"),
	);
}

/** The pearl, inside a drop as large as the blow she is about to give. */
function drawPearl(
	figure: FigureOf,
	[x, y]: Point,
	_angle: number,
	{ frame, phase, thrust }: Moment,
): void {
	let wide = choose(5, [thrust < 0, 9 + phase], [thrust > 0, 7]) + (frame % 2) * 0.6;
	let up = y - wide - 1;
	figure.draw(ball(x, up, wide, wide, "ab"));
	figure.mark(ball(x, up, 2.4, 2.4, "w"), ball(x - wide * 0.4, up - wide * 0.44, 1.5, 1.2, "d"));
}

const LADY: Biped = {
	x: FEET[0],
	feet: 62,
	leg: { length: 0, width: 0, apart: 0, tones: "b", foot: "b" },
	torso: { width: 7.4, height: 8, tones: "ggG" },
	arm: { length: 14, width: 2.6, tones: "ggG", hand: "sS" },
	shoulders: 7.4,
	neck: 13,
	style: "cast",
	lifts: (moment) => (isRaising(moment) ? { elbow: [9, -4], hand: [13, -15] } : null),
	clothes: drawGown,
	head: drawHead,
	held: drawPearl,
};

/** What stays of her: a pool, with her shell and her pearl on it. */
function drawPool(): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let [x, y] = FEET;
	figure.draw(ball(x, y - 6, 38, 8, "b"), ball(x - 18, y - 9, 13, 5, "b"));
	figure.mark(
		ball(x + 2, y - 7, 30, 5, "a"),
		ball(x + 2, y - 7, 25, 3.6, "b"),
		limb(
			[
				[x - 26, y - 9],
				[x - 14, y - 11],
			],
			1,
			1,
			"d",
		),
	);
	figure.draw(
		flat(
			[
				[x - 3, y - 7],
				[x - 8, y - 13],
				[x - 5, y - 18],
				[x, y - 20],
				[x + 5, y - 18],
				[x + 8, y - 13],
				[x + 3, y - 7],
			],
			"p",
		),
		limb(
			[
				[x - 8, y - 8],
				[x + 8, y - 8],
			],
			1.4,
			1.4,
			"yY",
		),
	);
	figure.draw(ball(x + 17, y - 9, 3, 3, "wl"));
	return figure;
}

/** The lady of the water. */
export const UNDINE: StyleCreature = {
	head: 80,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0,
		rest: null,
		extras: ["drink"],
		draw: (moment) =>
			isDown(moment) ? drawPool() : drawBiped(new Figure(FRAME.width, FRAME.height), LADY, moment),
		palettes: coatsOf({
			a: "#88dcf8",
			b: "#3c9ce0",
			c: "#2864b0",
			d: "#e0fcff",
			e: "#2c80c8",
			f: "#e878a8",
			g: "#5068d0",
			G: "#343c90",
			h: "#48c8d8",
			H: "#2880a8",
			l: "#b0b8d8",
			p: "#ffc0c8",
			P: "#d06888",
			r: "#c04870",
			s: "#e0f0e8",
			S: "#98c8d0",
			x: "#2858c0",
			y: "#ffe488",
			Y: "#c89848",
		}),
	},
};
