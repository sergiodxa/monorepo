/**
 * The Raven: a black bird with a heavy beak, fingers at the ends of its wings and a tail like a wedge. It holds its
 * wings high before it dives, and folds them back on its way down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The size of its drawing and where its shadow falls. */
const FRAME = { width: 60, height: 50 } as const;
const FEET: Point = [30, 46];

/** How a wing is held: where its wrist and its tip are from the shoulder, going outwards. */
interface Hold {
	wrist: Point;
	tip: Point;
}

/** How it holds its wings in a moment: high, spread, low, or folded back in a dive. */
function holdOf({ frame, isHurt, isTired, pose, thrust }: Moment): Hold {
	let beats: ReadonlyArray<Hold> = [
		{ wrist: [9, -7], tip: [20, -3] },
		{ wrist: [9, -2], tip: [20, 4] },
		{ wrist: [8, 3], tip: [17, 11] },
		{ wrist: [9, -2], tip: [20, 4] },
	];
	return choose<Hold>(
		beats[(pose === "walk" ? frame : frame * 2) % 4]!,
		[isHurt, { wrist: [6, 4], tip: [9, 14] }],
		[isTired, { wrist: [8, 2 + frame], tip: [15, 12] }],
		[thrust < 0, { wrist: [12, -7], tip: [17, -18] }],
		[thrust > 0, { wrist: [10, -3], tip: [14, -14] }],
	);
}

/** One wing from its shoulder, with three feathers apart at its end. */
function drawWing(
	figure: Figure,
	[x, y]: Point,
	side: number,
	{ tip, wrist }: Hold,
	isFar = false,
): void {
	let at = ([out, down]: Point): Point => [x + side * out, y + down];
	let [body, dark] = isFar ? ["c", "c"] : ["b", "c"];
	let feather = (index: number): Point => {
		let share = index / 3;
		return [tip[0] * (1 - share) + 3 * share, tip[1] * (1 - share) + 9 * share];
	};
	let notch = (index: number): Point => {
		let [one, other] = [feather(index), feather(index + 1)];
		return [(one[0] + other[0]) * 0.42, (one[1] + other[1]) * 0.42 + 1];
	};
	figure.draw(
		flat(
			[
				at([0, -2]),
				at(wrist),
				at(feather(0)),
				at(notch(0)),
				at(feather(1)),
				at(notch(1)),
				at(feather(2)),
				at(notch(2)),
				at(feather(3)),
				at([0, 4]),
			],
			body,
		),
		flat(
			[
				at(notch(0)),
				at(feather(1)),
				at(notch(1)),
				at(feather(2)),
				at(notch(2)),
				at(feather(3)),
				at([0, 4]),
			],
			dark,
		),
	);
	figure.mark(
		limb(
			[at([0, -1]), at([wrist[0] * 0.92, wrist[1] * 0.92]), at([tip[0] * 0.86, tip[1] * 0.86])],
			0.9,
			0.6,
			isFar ? "b" : "a",
		),
	);
}

/** An eye that shuts in pain. */
function eyeOf({ isHurt }: Moment): string[] {
	return isHurt ? ["oo"] : ["xx", "xo"];
}

/** The raven from the side. */
function drawSide(figure: Figure, moment: Moment): void {
	let { sink, thrust } = moment;
	let dive = Math.max(0, thrust);
	let y = 24 + sink * 0.7;
	let hold = holdOf(moment);
	let back = (one: Hold): Hold => ({
		wrist: [one.wrist[0] * 0.5, one.wrist[1]],
		tip: [one.tip[0] * (dive > 0 ? 1.4 : 0.9), one.tip[1]],
	});
	drawWing(
		figure,
		[31, y - 1],
		-1,
		back({ ...hold, tip: [hold.tip[0] - 4, hold.tip[1] - 2] }),
		true,
	);
	figure.draw(
		flat(
			[
				[22, y - 1],
				[9, y - 1 - dive * 3],
				[8, y + 3 - dive * 3],
				[11, y + 6 - dive * 2],
				[23, y + 5],
			],
			"c",
		),
		ball(28, y + 1 + dive, 9, 5.4, "abc"),
	);
	for (let at of [27, 31])
		figure.mark(
			limb(
				[
					[at, y + 6],
					[at + 1 + dive * 5, y + 9],
					[at + 3 + dive * 6, y + 9],
				],
				0.8,
				0.7,
				"k",
			),
		);
	figure.head([36, y], () => {
		let [x, top] = [39, y - 4 + dive * 4];
		figure.draw(
			ball(x, top, 5, 4.6, "abc"),
			flat(
				[
					[x + 3, top - 2],
					[x + 12, top + 2],
					[x + 11, top + 4],
					[x + 3, top + 3],
				],
				"d",
			),
			flat(
				[
					[x + 3, top + 1],
					[x + 11, top + 4],
					[x + 3, top + 3],
				],
				"e",
			),
		);
		figure.draw(
			flat(
				[
					[x - 3, top + 3],
					[x + 3, top + 4],
					[x - 1, top + 8],
				],
				"b",
			),
		);
		figure.mark(pixels(eyeOf(moment), Math.round(x + 1), Math.round(top - 2)));
	});
	drawWing(figure, [27, y - 1], -1, back(hold));
}

/** The raven from the front or from behind. */
function drawAcross(figure: Figure, moment: Moment): void {
	let { sink, thrust, view } = moment;
	let isUp = view === "up";
	let dive = Math.max(0, thrust);
	let y = 25 + sink * 0.7;
	let hold = holdOf(moment);
	let tail: Point[] = [
		[27, y + 4],
		[33, y + 4],
		[36, y + 14],
		[33, y + 13],
		[30, y + 16],
		[27, y + 13],
		[24, y + 14],
	];
	if (!isUp) figure.draw(flat(tail, "c"));
	for (let side of [-1, 1]) drawWing(figure, [30 + side * 4, y - 1], side, hold);
	figure.draw(ball(30, y + 2, 5.8, 7, "abc"));
	if (isUp)
		figure.draw(
			flat(tail, "b"),
			flat(
				[
					[30, y + 4],
					[33, y + 4],
					[36, y + 14],
					[33, y + 13],
					[30, y + 16],
				],
				"c",
			),
		);
	else
		for (let side of [-1, 1])
			figure.mark(
				limb(
					[
						[30 + side * 2.4, y + 8],
						[30 + side * 3, y + 11 + dive * 2],
					],
					0.9,
					0.7,
					"k",
				),
				pixels(["k.k"], Math.round(28.5 + side * 3), Math.round(y + 11 + dive * 2)),
			);
	figure.head([30, y - 2], () => {
		let top = y - 6 + (isUp ? -dive * 2 : dive * 4);
		figure.draw(ball(30, top, 5.4, 4.9, "abc"));
		if (isUp) return;
		figure.draw(
			flat(
				[
					[27.4, top],
					[32.6, top],
					[31, top + 8],
					[30, top + 9],
					[29, top + 8],
				],
				"d",
			),
			flat(
				[
					[30, top],
					[32.6, top],
					[31, top + 8],
					[30, top + 9],
				],
				"e",
			),
		);
		figure.mark(
			pixels(eyeOf(moment), 25, Math.round(top - 2)),
			pixels(
				eyeOf(moment).map((row) => Array.from(row).reverse().join("")),
				33,
				Math.round(top - 2),
			),
		);
	});
}

/** The Raven. */
export const RAVEN: StyleCreature = {
	head: 34,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.5,
		rest: "back",
		draw: (moment) => {
			let figure = new Figure(FRAME.width, FRAME.height);
			if (moment.view === "side") drawSide(figure, moment);
			else drawAcross(figure, moment);
			return figure;
		},
		palettes: coatsOf({
			a: "#8c94cc",
			b: "#484c7c",
			c: "#2a2a4c",
			d: "#d8d0c8",
			e: "#8c8088",
			k: "#c8a078",
			x: "#ff5848",
		}),
	},
};
