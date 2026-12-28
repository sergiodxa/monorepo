/**
 * The lich: a tall skull under a crown of black iron, in a robe that ends in rags over the floor, with a
 * staff whose green flame is the one in its eyes and on the ones it gets up.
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

const FRAME = { width: 64, height: 72 } as const;
const FEET: Point = [32, 64];

/** Whether it raises the fallen in a moment, or is about to. */
function isRaising({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** A crown of iron with points of different lengths. */
function drawCrown(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(
			[
				[x - 9, y + 1],
				[x - 11, y - 11],
				[x - 6, y - 4],
				[x - 3.5, y - 10],
				[x, y - 4.5],
				[x, y - 15],
				[x + 3, y - 4.5],
				[x + 5.5, y - 10],
				[x + 7, y - 4],
				[x + 11, y - 11],
				[x + 9, y + 1],
			],
			"m",
		),
		flat(
			[
				[x - 9, y - 2],
				[x + 9, y - 2],
				[x + 9, y + 1],
				[x - 9, y + 1],
			],
			"M",
		),
	);
	figure.mark(
		ball(x, y - 1, 1.6, 1.8, "g"),
		pixels(["G"], x - 6, y - 1),
		pixels(["G"], x + 5, y - 1),
	);
}

/** The skull around its middle, with a flame deep in each eye that goes out when it hurts. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, view } = moment;
	let side = view === "side" ? 2 : 0;
	if (view === "up") {
		figure.draw(ball(x, y, 9.4, 9, "sSS"));
		drawCrown(figure, [x, y - 4.5]);
		return;
	}
	let falls = choose(0, [isRaising(moment), 2.5], [moment.thrust > 0, 1.5]);
	figure.draw(
		flat(
			[
				[x - 5 + side * 2, y + 5],
				[x + 5 + side * 1.5, y + 5],
				[x + 4 + side * 1.5, y + 11 + falls],
				[x - 4 + side * 2, y + 11 + falls],
			],
			"S",
		),
	);
	figure.draw(ball(x, y, 9.6, 8.6, "ssS"), ball(x + side * 1.5, y + 4, 6.4, 4, "sS"));
	let sockets = view === "side" ? [5] : [-4.2, 4.2];
	for (let at of sockets) {
		figure.mark(ball(x + at, y + 1, 2.9, 3, "o"));
		if (!isHurt) figure.mark(ball(x + at + side * 0.3, y + 1.2, 1.4, 1.5, "x"));
	}
	figure.mark(
		pixels(["oo", "oo"], x + side * 4 - 1, y + 4.5),
		pixels(["o.o.o.o"], Math.round(x - 3.5 + side * 2), Math.round(y + 7)),
		pixels(["o.o.o.o"], Math.round(x - 3.5 + side * 2), Math.round(y + 8 + falls)),
	);
	drawCrown(figure, [x, y - 4.5]);
}

/** The robe down to the floor, whose hem is torn and moves by itself. */
function drawRobe(figure: Figure, [x, y]: Point, { sink, step, view }: Moment): void {
	let sway = step * 1.5 + (sink % 2 === 0 ? 0.8 : -0.8);
	let wide = view === "side" ? 9 : 13;
	let end = FEET[1];
	figure.draw(
		flat(
			[
				[x - 7, y - 5],
				[x + 7, y - 5],
				[x + wide + sway, end - 3],
				[x + wide * 0.6 + sway, end],
				[x + wide * 0.35 + sway, end - 5],
				[x + sway, end + 0.5],
				[x - wide * 0.35 + sway, end - 4],
				[x - wide * 0.65 + sway, end],
				[x - wide + sway, end - 4],
			],
			"b",
		),
	);
	for (let fold of [-0.5, 0.45]) {
		figure.mark(
			limb(
				[
					[x + fold * 6, y + 3],
					[x + fold * wide + sway, end - 7],
				],
				1,
				1.6,
				"c",
			),
		);
	}
	if (view === "up") return;
	figure.mark(
		limb(
			[
				[x, y - 4],
				[x + sway * 0.6, end - 8],
			],
			1.9,
			2.3,
			"e",
		),
		limb(
			[
				[x, y],
				[x + sway * 0.6, end - 10],
			],
			0.6,
			0.6,
			"d",
		),
	);
}

/** Its shoulders of iron, and a chain with a green stone. */
function drawClothes(figure: Figure, [x, y]: Point, moment: Moment): void {
	drawRobe(figure, [x, y], moment);
	let shoulders = moment.view === "side" ? [0] : [-9, 9];
	for (let at of shoulders) {
		figure.draw(
			ball(x + at, y - 5.5, 4.8, 3.4, "nmM"),
			flat(
				[
					[x + at - 2, y - 7.5],
					[x + at + Math.sign(at) * 3, y - 13],
					[x + at + 2, y - 7.5],
				],
				"m",
			),
		);
	}
	if (moment.view !== "up") figure.draw(ball(x, y - 1.5, 2.1, 2.4, "gG"));
}

/** A flame of its own green. */
function drawFlame(figure: Figure, [x, y]: Point, size: number): void {
	figure.mark(
		ball(x, y, size, size, "G"),
		flat(
			[
				[x - size * 0.8, y],
				[x - size * 0.2, y - size * 2],
				[x + size * 0.8, y],
			],
			"G",
		),
		ball(x, y + size * 0.15, size * 0.65, size * 0.7, "g"),
		ball(x, y + size * 0.3, size * 0.3, size * 0.35, "w"),
	);
}

const BODY: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 0, width: 1, apart: 0, tones: "c", foot: "c" },
	torso: { width: 9, height: 8, tones: "abc" },
	arm: { length: 12, width: 2.6, tones: "abc", hand: "sS" },
	neck: 12,
	style: "cast",
	head: drawHead,
	clothes: drawClothes,
	held: (figure, hand, angle, moment) => {
		figure.draw(rod(hand, angle, -15, 13, 1.1, "kK"));
		let top = reach(hand, angle, 16);
		for (let side of [-1, 1]) {
			figure.draw(
				limb(
					[
						reach(hand, angle, 12),
						reach(top, angle + 90 * side, 4.5),
						reach(top, angle + 30 * side, 7),
					],
					1.2,
					0.6,
					"mM",
				),
			);
		}
		drawFlame(figure, top, isRaising(moment) || moment.thrust !== 0 ? 4.6 : 3);
	},
	other: (figure, hand, _angle, moment) => {
		if (isRaising(moment)) drawFlame(figure, [hand[0], hand[1] - 5], 3.4);
	},
};

/** Draws it over the floor, where its robe has no feet under it; to raise the fallen it lifts its staff. */
function drawLich(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let body = { ...BODY, feet: FEET[1] - 22 };
	let raised = isRaising(moment) ? { ...moment, thrust: moment.frame === 0 ? -0.6 : -1 } : moment;
	return drawBiped(figure, body, raised);
}

/** The lich. */
export const LICH: StyleCreature = {
	head: 62,
	poses: { raise: "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.6,
		rest: "side",
		extras: ["drink"],
		draw: drawLich,
		palettes: coatsOf({
			a: "#8c70b8",
			b: "#54407c",
			c: "#342654",
			d: "#d8b850",
			e: "#281c44",
			f: "#1c1430",
			g: "#a8ff78",
			G: "#38b048",
			k: "#806858",
			K: "#4c3c40",
			m: "#687088",
			M: "#3c4058",
			n: "#a8b0c8",
			s: "#f0ecd8",
			S: "#b0a890",
			x: "#90ff68",
		}),
	},
};
