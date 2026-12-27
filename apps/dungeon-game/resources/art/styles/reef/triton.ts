/**
 * The Triton: a broad back with a sail of spines, fins for ears, and a tail coiled under it instead of legs. The
 * trident is as tall as its owner, and the hands are open while it is away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import {
	ball,
	choose,
	curve,
	Figure,
	flat,
	limb,
	pixels,
	reach,
	rod,
} from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The coils of the tail under the body, with the fin at its end. */
function drawTail(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let way = view === "up" ? -1 : 1;
	let floor = y + 12.4;
	let end: Point = [x - way * 15, floor - 7 - step * 1.4];
	figure.draw(
		limb(
			curve([[x + way * 3, floor - 1], [x - way * 8, floor], [x - way * 14, floor - 3], end]),
			4,
			1.6,
			"abc",
		),
		flat(
			[
				[end[0] + 1.6, end[1] + 1],
				[end[0] + way * 3, end[1] - 8],
				[end[0], end[1] - 4.6],
				[end[0] - way * 6, end[1] - 7],
				[end[0] - 1.6, end[1] + 1],
			],
			"d",
		),
		ball(x + 1, floor - 2, 9, 4.2, "abc"),
		limb(
			[
				[x, y + 2],
				[x + 1, floor - 4],
			],
			5.6,
			6.4,
			"abc",
		),
	);
	if (view === "up") return;
	let front = view === "side" ? 2.6 : 0;
	for (let row of [0, 3, 6]) figure.mark(ball(x + front + row * 0.2, y + 3 + row, 3.2, 1, "y"));
}

/** The sail along its back. */
function drawSail(figure: Figure, [x, y]: Point, { view }: Moment): void {
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x - 3, y - 8],
					[x - 9, y - 11],
					[x - 9, y - 5],
					[x - 13, y - 4],
					[x - 10, y + 1],
					[x - 11, y + 5],
					[x - 3, y + 5],
				],
				"d",
			),
		);
		for (let [across, up] of [
			[-8, -9],
			[-11, -3.6],
			[-9.6, 3],
		] as const)
			figure.mark(
				limb(
					[
						[x - 3, y + up * 0.3],
						[x + across, y + up],
					],
					0.5,
					0.5,
					"e",
				),
			);
		return;
	}
	figure.draw(
		flat(
			[
				[x - 2, y - 7],
				[x, y - 11],
				[x + 2, y - 7],
				[x + 2.6, y + 6],
				[x, y + 9],
				[x - 2.6, y + 6],
			],
			"d",
		),
	);
	figure.mark(
		limb(
			[
				[x, y - 8],
				[x, y + 7],
			],
			0.6,
			0.6,
			"e",
		),
	);
}

/** The head: bald and heavy, with fins at both sides and barbels for a beard. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	let isSide = view === "side";
	let fin = (side: number, long: number): void => {
		figure.draw(
			flat(
				[
					[x + side * 3, y - 3],
					[x + side * (5 + long), y - 7],
					[x + side * (4 + long * 0.8), y - 2.6],
					[x + side * (5 + long), y + 1],
					[x + side * (4 + long * 0.5), y + 2.4],
					[x + side * 3, y + 3],
				],
				"d",
			),
		);
	};
	if (isSide) fin(-1, 5);
	else for (let side of [-1, 1]) fin(side, 5.6);
	figure.draw(ball(x, y, 5.8, 5.8, "abc"));
	figure.draw(
		flat(
			[
				[x - 1.6, y - 4.4],
				[x + (isSide ? -3 : 0), y - 10.4],
				[x + 1.6, y - 4.4],
			],
			"d",
		),
	);
	if (view === "up") return;
	let front = isSide ? 2.6 : 0;
	figure.mark(pixels(["oooooo"], Math.round(x - 3 + front), Math.round(y - 2)));
	drawEyes(figure, [x + front, y - 0.6], moment, ["xx"], isSide ? 1 : 2);
	for (let across of isSide ? [1.4, 3.6] : [-3, 0, 3])
		figure.draw(
			limb(
				[
					[x + across + (isSide ? 1 : 0), y + 3.4],
					[x + across * 1.2 + (isSide ? 1 : 0), y + 8.4 - Math.abs(across) * 0.5],
				],
				1.2,
				0.7,
				"yY",
			),
		);
}

/** The trident, whose three points are wider than its hand. */
export function drawTrident(figure: Figure, hand: Point, angle: number): void {
	figure.draw(rod(hand, angle, -12, 11, 1, "tT"));
	let neck = reach(hand, angle, 11);
	let bar = [-90, 90].map((turn) => reach(neck, angle + turn, 5));
	figure.draw(limb([bar[0]!, bar[1]!], 1, 1, "tT"));
	for (let foot of [bar[0]!, neck, bar[1]!]) {
		let long = foot === neck ? 10 : 7;
		figure.draw(
			flat(
				[reach(foot, angle - 90, 1.5), reach(foot, angle, long), reach(foot, angle + 90, 1.5)],
				"w",
			),
		);
	}
}

const BUILD: Biped = {
	x: 34,
	feet: 46,
	leg: { length: 9, width: 0, apart: 0, tones: "a", foot: "a" },
	torso: { width: 6.4, height: 6, tones: "abc" },
	arm: { length: 8, width: 2.3, tones: "abc", hand: "ab" },
	shoulders: 7.6,
	neck: 7,
	style: "swing",
	back: drawSail,
	clothes: (figure, at, moment) => {
		drawTail(figure, at, moment);
		let [x, y] = at;
		figure.draw(ball(x, y - 1, moment.view === "side" ? 5.6 : 6.6, 6, "abc"));
		if (moment.view === "up") return;
		let front = moment.view === "side" ? 1.6 : 0;
		figure.mark(ball(x + front, y + 1, 3.8, 3.4, "y"));
		figure.draw(
			limb(
				[
					[x - 5 + front, y - 5],
					[x + 4 + front, y + 2],
				],
				1.1,
				1.1,
				"tT",
			),
		);
	},
	head: drawFace,
	held: (figure, hand, angle, { isBare }) => {
		if (!isBare) drawTrident(figure, hand, angle);
	},
};

/** It on the floor, on its side, with its tail behind and the trident by it. */
function drawFallen(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	let way = choose<-1 | 1>(1, [moment.view === "up", -1]);
	let at = (x: number, y: number): Point => [34 + x * way, y];
	if (!moment.isBare) drawTrident(figure, at(0, 50), 86 * way);
	figure.draw(
		limb(curve([at(-2, 41), at(8, 43), at(16, 40), at(21, 35)]), 5.4, 1.6, "abc"),
		flat([at(20, 37), at(18, 29), at(22, 32), at(27, 29), at(23, 37)], "d"),
		flat([at(-10, 38), at(-7, 31), at(-3, 34), at(1, 30), at(3, 38)], "d"),
		ball(34 - 5 * way, 41, 8, 5, "abc"),
		limb([at(-6, 43), at(-1, 47), at(5, 47)], 2.3, 2, "abc"),
	);
	figure.head(at(-10, 41), () =>
		drawFace(figure, at(-15, 41), {
			...moment,
			view: moment.view === "up" ? "up" : "down",
			isHurt: true,
		}),
	);
	return figure;
}

/** The size of its picture. */
const SIZE = { width: 68, height: 62 } as const;

/** The Triton. */
export const TRITON: StyleCreature = {
	head: 38,
	thrown: { trident: "reef/trident" },
	drawing: {
		width: SIZE.width,
		height: SIZE.height,
		feet: [34, 46],
		shadow: 1.2,
		rest: null,
		draw: (moment) =>
			moment.pose === "fall" && moment.frame === 1
				? drawFallen(moment)
				: drawBiped(new Figure(SIZE.width, SIZE.height), BUILD, moment),
		palettes: coatsOf({
			a: "#88e8c0",
			b: "#38a898",
			c: "#1c5c70",
			d: "#ff9858",
			e: "#c84c48",
			f: "#782848",
			y: "#e8f8c8",
			Y: "#a0c890",
			t: "#ffe08c",
			T: "#b87c38",
			w: "#ffffff",
			x: "#ffe860",
		}),
	},
};
