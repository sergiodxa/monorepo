/**
 * The oni king: red from its feet to its horns, with a black mane under a crown of gold, a rope of straw over its chest
 * and the hide of a tiger around its waist. Its club of iron is as long as another oni.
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
import { ball, choose, Figure, flat, limb, reach } from "../figure";
import { drawEyes } from "../human";

import { crownOf } from "./crown";

const FRAME = { width: 120, height: 102 } as const;
const FEET: Point = [60, 84];

/** Whether it calls its own in a moment. */
function isCalling({ isHurt, pose }: Moment): boolean {
	return pose === "drink" && !isHurt;
}

/** Its mane, in locks of uneven length that stand out all around the head. */
function locks([x, y]: Point, inner: number, outer: number): Shape {
	let corners = Array.from({ length: 26 }, (_, index): Point => {
		let uneven = 1 + Math.sin(index * 2.3) * 0.15;
		let angle = (index / 26) * 360;
		return reach([x, y], angle, index % 2 === 0 ? outer * uneven : inner);
	});
	return flat(corners, "m");
}

/** A horn that leaves the forehead outwards and turns up, ringed with gold. */
function drawHorn(figure: Figure, [x, y]: Point, side: number): void {
	figure.draw(
		limb(
			[
				[x, y],
				[x + side * 7, y - 4],
				[x + side * 8, y - 15],
			],
			3.6,
			0.8,
			"iIj",
		),
	);
	figure.mark(
		limb(
			[
				[x + side * 5, y - 5.4],
				[x + side * 6.4, y - 1],
			],
			1,
			1,
			"y",
		),
	);
}

/** Its crown, which its horns come out beside. */
function drawCrown(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(crownOf([x, y], 7.6, [7, 9, 12, 9, 7], { dip: 3.4, lean: 1.1 }), "y"),
		limb(
			[
				[x - 8, y],
				[x + 8, y],
			],
			1.7,
			1.7,
			"Y",
		),
	);
	figure.mark(ball(x, y - 4.4, 1.6, 2.2, "g"));
}

/** Its mouth with two tusks, wide open as it laughs or strikes. */
function drawMouth(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust } = moment;
	let gape = choose(0, [isCalling(moment), 4.4], [thrust > 0, 2.8], [isHurt || isTired, 1.8]);
	if (gape > 0)
		figure.mark(ball(x, y + gape * 0.5, 5.4, gape, "o"), ball(x, y + gape, 3, gape * 0.4, "t"));
	else
		figure.mark(
			limb(
				[
					[x - 5.4, y + 1.4],
					[x, y],
					[x + 5.4, y + 1.4],
				],
				0.8,
				0.8,
				"o",
			),
		);
	for (let side of [-1, 1])
		figure.mark(
			flat(
				[
					[x + side * 5 - 1.4, y + 2.4],
					[x + side * 5 + 1.4, y + 2.4],
					[x + side * 5.6, y - 3],
				],
				"w",
			),
		);
}

/** Its head around the middle: the mane, a broad face with heavy brows, the horns and the crown. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, isTired, view } = moment;
	let isSide = view === "side";
	let outer = choose(20 + (frame % 2) * 0.8, [isTired, 18], [isCalling(moment), 23]);
	figure.draw(locks([x - (isSide ? 4 : 0), y], 14, outer));
	if (view === "up") {
		figure.draw(ball(x, y + 1, 11, 11, "mM"));
		for (let [across, tall] of [
			[-6, 9],
			[0, 12],
			[6, 8],
		] as const)
			figure.mark(
				limb(
					[
						[x + across * 0.6, y - 3],
						[x + across, y + tall],
					],
					0.8,
					0.5,
					"M",
				),
			);
	} else {
		let front = isSide ? 4 : 0;
		figure.draw(
			ball(x + front * 0.5, y, isSide ? 10 : 11, 9.4, "abc"),
			ball(x + front, y + 6, 8.4, 5, "abc"),
		);
		drawEyes(figure, [x + front + (isSide ? 0.6 : 0), y - 1], moment, ["xxxo", "xxoo"], 2);
		for (let side of isSide ? [1] : [-1, 1])
			figure.mark(
				limb(
					[
						[x + front + side, y - 2],
						[x + front + side * 8, y - 5],
					],
					1.3,
					1.1,
					"m",
				),
			);
		figure.draw(ball(x + front * 2, y + 2.6, 2.8, 1.9, "ab"));
		drawMouth(figure, [x + front * 1.3, y + 7], moment);
	}
	for (let side of isSide ? [-0.4, 1] : [-1, 1])
		drawHorn(figure, [x + side * 7, y - 7], Math.sign(side));
	drawCrown(figure, [x, y - 8]);
}

/** The hide of a tiger, a belt of rope and the straw one that crosses its chest with paper streamers. */
function drawClothes(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let isSide = view === "side";
	let wide = isSide ? 11.6 : 14;
	figure.draw(
		flat(
			[
				[x - wide, y + 6],
				[x + wide, y + 6],
				[x + wide + 1.6, y + 17],
				[x + 5, y + 15],
				[x, y + 18],
				[x - 5, y + 15],
				[x - wide - 1.6, y + 17],
			],
			"h",
		),
	);
	for (let across of isSide ? [-8, -2, 4] : [-11, -5, 5, 11])
		figure.mark(
			flat(
				[
					[x + across - 2, y + 8],
					[x + across + 2, y + 8],
					[x + across + step * 0.8, y + 15],
				],
				"H",
			),
		);
	if (view !== "up") {
		let front = isSide ? 4 : 0;
		figure.mark(
			limb(
				[
					[x - 7 + front, y - 1],
					[x + front, y + 1],
					[x + 7 + front, y - 1],
				],
				0.7,
				0.7,
				"c",
			),
			limb(
				[
					[x + front, y + 1],
					[x + front, y + 5],
				],
				0.6,
				0.6,
				"c",
			),
		);
	}
	let [from, to]: [Point, Point] =
		view === "up"
			? [
					[x + 11, y - 9],
					[x - 12, y + 5],
				]
			: [
					[x - 11 + (isSide ? 4 : 0), y - 9],
					[x + 12 - (isSide ? 3 : 0), y + 5],
				];
	figure.draw(limb([from, to], 2.6, 2.6, "sS"));
	for (let share of [0.25, 0.5, 0.75]) {
		let at: Point = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
		figure.draw(
			flat(
				[
					[at[0] - 1.4, at[1] + 1],
					[at[0] + 1.4, at[1] + 1],
					[at[0] + 2, at[1] + 6],
					[at[0] - 1, at[1] + 5],
				],
				"w",
			),
		);
	}
	figure.draw(
		limb(
			[
				[x - wide, y + 6.4],
				[x + wide, y + 6.4],
			],
			2.2,
			2.2,
			"sS",
		),
	);
	if (!isSide) figure.draw(ball(x, y + 6.6, 3.4, 3, "sS"));
}

const KING: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 11, width: 5, apart: 8, tones: "abc", foot: "ab" },
	torso: { width: 15.4, height: 13, tones: "abc" },
	arm: { length: 17, width: 4.8, tones: "abc", hand: "ab" },
	shoulders: 16,
	neck: 13.4,
	style: "swing",
	lifts: (moment) => (isCalling(moment) ? { elbow: [9, 7], hand: [2, 10] } : null),
	clothes: drawClothes,
	head: drawHead,
	held: (figure, hand, angle) => {
		let at = (along: number, across = 0): Point =>
			reach(reach(hand, angle, along), angle + 90, across);
		figure.draw(limb([at(-6), at(6)], 1.9, 1.9, "sS"), ball(...at(-7), 2.4, 2.4, "yY"));
		figure.draw(limb([at(6), at(27)], 3.2, 6.2, "kkK"), limb([at(6), at(7.4)], 3.6, 3.8, "yY"));
		for (let [index, along] of [11, 16, 21, 26].entries())
			for (let across of index % 2 === 0 ? [0] : [-3.4, 3.4])
				figure.draw(ball(...at(along, across), 1.4, 1.4, "lk"));
	},
};

/** The oni king. */
export const ONI_KING: StyleCreature = {
	head: 66,
	poses: { "great-laugh": "drink" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2.4,
		rest: "side",
		extras: ["drink"],
		draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), KING, moment),
		palettes: coatsOf({
			a: "#f87858",
			b: "#c43840",
			c: "#701c3c",
			m: "#40344c",
			M: "#645478",
			i: "#fff4c0",
			I: "#d8b068",
			j: "#94683c",
			h: "#ffb840",
			H: "#583028",
			s: "#f0dca0",
			S: "#b0905c",
			k: "#78748c",
			K: "#403c54",
			l: "#d8d8e8",
			y: "#ffd850",
			Y: "#c08028",
			g: "#58d8e8",
			t: "#ff9088",
			x: "#fff060",
		}),
	},
};
