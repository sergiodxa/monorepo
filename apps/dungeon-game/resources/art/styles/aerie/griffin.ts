/**
 * The Griffin: an eagle to its shoulders and a lion behind them. It opens its wings to raise a gust, and then comes down
 * with its talons before it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, reach, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The size of its drawing, its middle and the line of its feet. */
const SIZE = { width: 76, height: 66 } as const;
const MIDDLE = 38;
const FLOOR = 59;

/** How a wing is held: the angles of its first and last feather, in degrees from the top, and how long they are. */
interface Wing {
	from: number;
	to: number;
	long: number;
}

/** A wing: a fan of feathers from its shoulder under a cover of short ones, only three of them once it is folded. */
function drawWing(figure: Figure, root: Point, { from, long, to }: Wing, tones: string): void {
	let last = Math.abs(to - from) < 40 ? 2 : 5;
	for (let index = last; index >= 0; index--) {
		let angle = from + ((to - from) * index) / last;
		let far = long * (1 - (index * 0.35) / last);
		let sideOf = (share: number, turn: number): Point =>
			reach(reach(root, angle, far * share), angle + turn, 3);
		figure.draw(
			flat(
				[
					root,
					sideOf(0.4, -90),
					sideOf(0.8, -90),
					reach(root, angle, far + 2),
					sideOf(0.72, 90),
					sideOf(0.4, 90),
				],
				tones[index % 2]!,
			),
		);
	}
	let middle = from + (to - from) * 0.4;
	figure.draw(
		shaped(
			[
				root,
				reach(root, from + (to - from) * 0.15, long * 0.24),
				reach(root, from + (to - from) * 0.15, long * 0.5),
			],
			[3, 4.4, 1.6],
			"de",
		),
		shaped(
			[root, reach(root, middle, long * 0.2), reach(root, middle, long * 0.42)],
			[3, 4, 1.6],
			"de",
		),
	);
}

/** How it holds its wings: folded at rest, high as it beats them, swept back as it dives. */
function wingOf({ frame, isHurt, isTired, thrust, view }: Moment): Wing {
	if (view === "side")
		return choose<Wing>(
			{ from: 282, to: 250, long: 21 },
			[isHurt, { from: 316, to: 262, long: 19 }],
			[isTired, { from: 254, to: 214, long: 21 }],
			[
				thrust < 0,
				frame === 1 ? { from: 372, to: 272, long: 28 } : { from: 330, to: 262, long: 26 },
			],
			[thrust > 0, { from: 316, to: 276, long: 27 }],
		);
	return choose<Wing>(
		{ from: 154, to: 184, long: 21 },
		[isHurt, { from: 64, to: 138, long: 19 }],
		[isTired, { from: 118, to: 164, long: 22 }],
		[thrust < 0, frame === 1 ? { from: 34, to: 128, long: 27 } : { from: 66, to: 142, long: 26 }],
		[thrust > 0, { from: 26, to: 86, long: 27 }],
	);
}

/** The place at a share of the way between two others. */
function between(from: Point, to: Point, share: number): Point {
	return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

/** A lion's leg: the haunch, a knee before it, a hock bent behind and a paw with its toes, turned one way. */
function drawHaunch(figure: Figure, hip: Point, paw: Point, tones: string, way = 1): void {
	let knee = between(hip, paw, 0.4);
	let hock = between(hip, paw, 0.72);
	figure.draw(
		shaped(
			[hip, [knee[0] + way * 2.6, knee[1]], [hock[0] - way * 2.6, hock[1] - 0.6], paw],
			[6, 3.6, 2, 1.6],
			tones,
		),
	);
	let at = (across: number, down: number): Point => [paw[0] + across * way, paw[1] + down];
	figure.draw(
		flat([at(-2.4, -1.4), at(1.6, -1.8), at(5, 0.4), at(5, 2.4), at(-2.6, 2.4)], tones[1] ?? "c"),
	);
	figure.mark(limb([at(2.8, 1), at(2.8, 2)], 0.6, 0.6, "c"));
}

/** An eagle's leg: feathered to the knee, where they end in points, then a thin shank and three hooked toes. */
function drawTalon(figure: Figure, hip: Point, foot: Point, isOpen: boolean): void {
	let knee = between(hip, foot, 0.6);
	figure.draw(shaped([knee, foot], [1.7, 1.2], "yY"));
	for (let across of [-1, 1, 0]) {
		let claw: Point = [
			foot[0] + across * (isOpen ? 4.4 : 3.6),
			foot[1] + (isOpen ? 4.4 - Math.abs(across) : 1.4),
		];
		figure.draw(shaped([foot, claw], [1.7, 1.1], "yY"));
		figure.mark(ball(claw[0] + across * 0.6, claw[1] + 0.8, 0.9, 0.9, "o"));
	}
	figure.draw(
		shaped([hip, between(hip, knee, 0.5), knee], [4.6, 4, 2.4], "wW"),
		flat(
			[
				[knee[0] - 3.6, knee[1] - 2.4],
				[knee[0] + 3.6, knee[1] - 2.4],
				[knee[0] + 2.6, knee[1] + 2.8],
				[knee[0], knee[1] + 1],
				[knee[0] - 2.6, knee[1] + 2.8],
			],
			"w",
		),
	);
}

/** Its tail, with a tuft that sways. */
function drawTail(figure: Figure, places: ReadonlyArray<Point>): void {
	let line = curve(places);
	let end = places.at(-1)!;
	figure.draw(limb(line, 1.6, 1.2, "bc"));
	figure.draw(ball(end[0], end[1], 3, 2.8, "ef"));
}

/** Its head from the side: a hooked beak and feathers that stand up behind. */
function drawProfile(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isOpen = moment.thrust !== 0;
	for (let [across, up] of [
		[-9, 6],
		[-8.4, 1],
		[-5, 10],
	] as const)
		figure.draw(
			limb(
				[
					[x - 2, y - 2],
					[x + across, y - up],
				],
				2.2,
				0.8,
				"wW",
			),
		);
	if (isOpen)
		figure.draw(
			flat(
				[
					[x + 3, y + 3],
					[x + 7.8, y + 5.2],
					[x + 3, y + 5.6],
				],
				"Y",
			),
		);
	figure.draw(ball(x, y, 6.8, 6.2, "wW"));
	figure.draw(
		flat(
			[
				[x + 5, y - 2],
				[x + 8, y - 1.8],
				[x + 10.6, y + 0.4],
				[x + 10.4, y + 4.6],
				[x + 8.4, y + 2.4],
				[x + 5, y + 2.6],
			],
			"y",
		),
	);
	figure.mark(
		limb(
			[
				[x + 6, y + 2],
				[x + 8.4, y + 1.8],
			],
			0.5,
			0.5,
			"Y",
		),
	);
	drawEyes(figure, [x + 1.4, y - 1.4], moment, ["oo.", "oxo", ".xo"], 0);
}

/** Its head from the front, or the feathers of its nape from behind. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 2, y - 5],
					[x + side * 8.6, y - 11],
					[x + side * 8.4, y - 6],
					[x + side * 11.4, y - 5],
					[x + side * 7, y],
				],
				side < 0 ? "w" : "W",
			),
		);
	figure.draw(ball(x, y, 7.6, 6.8, "wW"));
	if (moment.view === "up") {
		for (let [across, down] of [
			[-3, -2],
			[3, -2],
			[0, 2],
		] as const)
			figure.mark(
				limb(
					[
						[x + across - 2, y + down - 1],
						[x + across, y + down + 1],
						[x + across + 2, y + down - 1],
					],
					0.6,
					0.6,
					"W",
				),
			);
		return;
	}
	if (moment.thrust !== 0)
		figure.draw(
			flat(
				[
					[x - 2, y + 4],
					[x + 2, y + 4],
					[x, y + 9],
				],
				"Y",
			),
		);
	figure.draw(
		flat(
			[
				[x - 2.2, y + 0.4],
				[x, y - 1],
				[x + 2.2, y + 0.4],
				[x + 1.8, y + 3.6],
				[x, y + 6],
				[x - 1.8, y + 3.6],
			],
			"y",
		),
	);
	figure.mark(
		limb(
			[
				[x + 0.8, y + 1],
				[x + 0.4, y + 5],
			],
			0.6,
			0.6,
			"Y",
		),
	);
	drawEyes(figure, [x, y - 2], moment, ["oo.", "oxo", ".xo"], 2.4);
}

/** It from its side, facing right. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let dive = Math.max(0, thrust);
	let rear = isHurt ? 0 : Math.max(0, -thrust);
	let push = isHurt ? -3 : 0;
	let rump: Point = [28 + push - dive * 2, 45 + sink - dive * 9];
	let chest: Point = [44 + push + dive * 2 - rear * 2, 41 + sink - dive * 2 - rear * 4];
	let wing = wingOf(moment);
	let shoulder: Point = [chest[0] - 4, chest[1] - 6];
	drawWing(
		figure,
		[shoulder[0] + 3, shoulder[1]],
		{ ...wing, from: wing.from + 10, to: wing.to + 10 },
		"ff",
	);
	drawTail(figure, [
		[rump[0] - 6, rump[1]],
		[rump[0] - 13, rump[1] + 3],
		[rump[0] - 17, rump[1] - 3 - step],
		[rump[0] - 15, rump[1] - 9 - step],
	]);
	let paw = (stride: number, far: number): Point =>
		dive > 0
			? [rump[0] - 11 + far, rump[1] + 11 * (1.2 - dive * 0.4)]
			: [rump[0] - 1 + far + stride * 3, FLOOR - 2 - Math.max(0, stride) * 1.6];
	let talon = (stride: number, far: number): Point =>
		dive > 0
			? [chest[0] + 10 + far, chest[1] + 11 + dive * 2]
			: [
					chest[0] + 1 + far + stride * 3 + rear * 5,
					FLOOR - 2 - Math.max(0, stride) * 1.6 - rear * (4 + far),
				];
	drawHaunch(figure, [rump[0] + 3, rump[1] + 3], paw(-step, 5), "cc");
	drawTalon(figure, [chest[0] + 3, chest[1] + 5], talon(step, 5), dive + rear > 0);
	figure.draw(limb([rump, [36 + push, (rump[1] + chest[1]) / 2 + 0.6], chest], 7.8, 8.2, "abc"));
	drawHaunch(figure, [rump[0] - 1, rump[1] + 3], paw(step, 0), "abc");
	let head: Point = [chest[0] + 8 + dive * 3 - rear, chest[1] - 14 + dive * 8 + (isTired ? 7 : 0)];
	figure.head([chest[0] + 3, chest[1] - 4], () =>
		figure.draw(
			limb(
				[
					[chest[0] + 2, chest[1] - 1],
					[head[0] - 1, head[1] + 2],
				],
				7.4,
				5.4,
				"wW",
			),
		),
	);
	drawTalon(figure, [chest[0] + 1, chest[1] + 6], talon(-step, 0), dive + rear > 0);
	figure.head([chest[0] + 3, chest[1] - 4], () => drawProfile(figure, head, moment));
	drawWing(figure, shoulder, wing, "ef");
}

/** It from the front, its breast full of white feathers. */
function drawFront(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust } = moment;
	let dive = Math.max(0, thrust);
	let y = 43 + sink - dive * 4;
	let wing = wingOf(moment);
	drawTail(figure, [
		[MIDDLE + 4, y + 4],
		[MIDDLE + 13, y + 6],
		[MIDDLE + 17, y + 1 - step],
		[MIDDLE + 15, y - 5 - step],
	]);
	for (let side of [-1, 1]) {
		drawHaunch(
			figure,
			[MIDDLE + side * 7, y + 5],
			[MIDDLE + side * 10.4, FLOOR - 3 - Math.max(0, -step * side) * 1.6 - dive * 4],
			"bc",
			side,
		);
		drawWing(
			figure,
			[MIDDLE + side * 8, y - 6],
			{ from: wing.from * side, to: wing.to * side, long: wing.long },
			"ef",
		);
	}
	figure.draw(ball(MIDDLE, y, 9.4, 11, "abc"));
	for (let side of [-1, 1])
		drawTalon(
			figure,
			[MIDDLE + side * 5, y + 6],
			[MIDDLE + side * (5 + dive * 4), FLOOR - 2 - Math.max(0, step * side) * 1.6 + dive],
			dive > 0,
		);
	let head: Point = [MIDDLE, y - 16 + dive * 7 + (isTired ? 6 : 0)];
	figure.head([MIDDLE, head[1] + 6], () => {
		figure.draw(
			flat(
				[
					[MIDDLE - 7, head[1] + 2],
					[MIDDLE + 7, head[1] + 2],
					[MIDDLE + 8, head[1] + 12],
					[MIDDLE + 4, head[1] + 14],
					[MIDDLE, head[1] + 19],
					[MIDDLE - 4, head[1] + 14],
					[MIDDLE - 8, head[1] + 12],
				],
				"w",
			),
		);
		figure.mark(
			flat(
				[
					[MIDDLE + 3, head[1] + 4],
					[MIDDLE + 7, head[1] + 4],
					[MIDDLE + 8, head[1] + 12],
					[MIDDLE + 4, head[1] + 14],
					[MIDDLE + 1, head[1] + 17],
				],
				"W",
			),
		);
		drawFace(figure, head, moment);
	});
}

/** It from behind: the wings over the back of a lion. */
function drawBack(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust } = moment;
	let dive = Math.max(0, thrust);
	let y = 43 + sink - dive * 4;
	let wing = wingOf(moment);
	let head: Point = [MIDDLE, y - 17 - dive * 2 + (isTired ? 6 : 0)];
	figure.head([MIDDLE, head[1] + 6], () => {
		figure.draw(limb([head, [MIDDLE, y - 6]], 6, 7.4, "wW"));
		drawFace(figure, head, moment);
	});
	figure.draw(ball(MIDDLE, y + 1, 9.4, 12, "abc"));
	for (let side of [-1, 1])
		drawHaunch(
			figure,
			[MIDDLE + side * 6, y + 6],
			[MIDDLE + side * (7.6 + dive * 2), FLOOR - 2 - Math.max(0, step * side) * 1.6],
			"abc",
			side,
		);
	for (let side of [-1, 1])
		drawWing(
			figure,
			[MIDDLE + side * 6, y - 6],
			{ from: wing.from * side, to: wing.to * side, long: wing.long },
			"ef",
		);
	drawTail(figure, [
		[MIDDLE + 1, y + 6],
		[MIDDLE + 8, y + 10],
		[MIDDLE + 16, y + 9],
		[MIDDLE + 17 + step, y + 2],
	]);
}

/** Draws it in a moment, from the side it is seen. */
function drawGriffin(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	({ down: drawFront, side: drawSide, up: drawBack })[moment.view](figure, moment);
	return figure;
}

/** The Griffin. */
export const GRIFFIN: StyleCreature = {
	head: 38,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FLOOR],
		shadow: 1.6,
		rest: "flat",
		draw: drawGriffin,
		palettes: coatsOf({
			a: "#f0c070",
			b: "#c08840",
			c: "#7c5038",
			d: "#e8a878",
			e: "#a85c48",
			f: "#683848",
			w: "#fffaf0",
			W: "#c8c0cc",
			y: "#ffd050",
			Y: "#c08030",
			x: "#ff8838",
		}),
	},
};
