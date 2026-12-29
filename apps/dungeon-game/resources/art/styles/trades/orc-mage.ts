/**
 * The Orc mage: a shaman of the mine under the skull of a ram, whose face and braid stay in sight, with a hide over its
 * shoulders and a crooked staff that holds a light. The light grows as the staff goes up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { Grip, OrcBuild } from "../fortress/orc-body";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, shaped } from "../../creatures/figure";
import {
	drawOrcBody,
	drawOrcHead,
	drawOrcNape,
	ORC_COLORS,
	ORC_FEET,
	ORC_FRAME,
} from "../fortress/orc-body";

/** A horn of the ram, which goes out, down and forward again to its tip. */
function drawHorn(figure: Figure, root: Point, side: number): void {
	let at = (across: number, down: number): Point => [root[0] + across * side, root[1] + down];
	let line = [at(0, 0), at(3, -3), at(6, -3.6), at(8.6, -1.4), at(9, 2), at(7.4, 4.4), at(5, 4.4)];
	figure.draw(limb(line, 2.3, 0.7, "tT"));
	figure.mark(...[2, 3, 4].map((index) => ball(line[index]![0], line[index]![1], 0.6, 1.1, "T")));
}

/** The skull of the ram over its brow: a bowl of bone with two empty eyes, and a muzzle that ends between its own. */
function drawRam(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	drawOrcHead(figure, [x, y], moment);
	if (view === "side") {
		figure.draw(
			ball(x - 0.6, y - 5.4, 7, 4, "ttT"),
			shaped(
				[
					[x + 3, y - 6],
					[x + 9.6, y - 4.4],
				],
				[3, 1.7],
				"tT",
			),
		);
		figure.mark(
			pixels(["oo", "oo"], Math.round(x + 3), Math.round(y - 7)),
			pixels(["o"], Math.round(x + 9), Math.round(y - 5)),
		);
		drawHorn(figure, [x - 1, y - 6.6], -1);
		return;
	}
	let isUp = view === "up";
	for (let side of [-1, 1]) drawHorn(figure, [x + side * 4.6, y - 6], side);
	let muzzle = flat(
		[
			[x - 3.4, y - 4],
			[x + 3.4, y - 4],
			[x + 2, y - 0.4],
			[x - 2, y - 0.4],
		],
		"t",
	);
	figure.draw(
		...(isUp ? [] : [muzzle]),
		ball(x, y - 5.2 + (isUp ? 1.4 : 0), 6.8, isUp ? 5.4 : 3.8, "ttT"),
	);
	if (isUp) {
		figure.mark(
			limb(
				[
					[x, y - 8],
					[x, y - 1],
				],
				0.6,
				0.6,
				"T",
			),
		);
		drawOrcNape(figure, [x, y], moment);
		return;
	}
	figure.mark(
		pixels(["ooo..ooo", ".oo..oo."], Math.round(x - 4), Math.round(y - 5)),
		pixels(["o.o"], Math.round(x - 1.5), Math.round(y - 2)),
		limb(
			[
				[x - 2.6, y - 8],
				[x - 0.6, y - 8.4],
			],
			0.6,
			0.6,
			"w",
		),
	);
}

/** The hide over its shoulders, with a ragged hem: whole on its back, and open on its chest. */
function drawHide(figure: Figure, [x, y]: Point, { frame, step, view }: Moment): void {
	let sway = step * 1.2 + (frame % 2) * 0.6;
	if (view === "down") {
		for (let side of [-1, 1])
			figure.draw(
				flat(
					[
						[x + side * 2, y - 6],
						[x + side * 8, y - 5.4],
						[x + side * 10.4, y + 1],
						[x + side * 9, y + 6],
						[x + side * 7.4, y + 3.6],
						[x + side * 6, y + 7],
						[x + side * 4.6, y + 3],
						[x + side * 3.6, y - 1],
					],
					side < 0 ? "u" : "U",
				),
			);
		figure.draw(
			limb(
				[
					[x - 2.6, y - 4],
					[x, y - 2.8],
					[x + 2.6, y - 4],
				],
				0.9,
				0.9,
				"t",
			),
		);
		return;
	}
	let isSide = view === "side";
	let [left, right] = isSide ? [-9.6, 1.6] : [-10.4, 10.4];
	let hem = [9, 6, 10.6, 7, 10.6, 6, 9].map((down, index): Point => {
		return [x + right + ((left - right) * index) / 6 + sway, y + down];
	});
	let top: Point[] = [
		[x - 7, y - 6],
		[x + (isSide ? 3 : 7), y - 6],
	];
	figure.draw(flat([...top, ...hem], "u"));
	figure.mark(
		flat([[x + right * 0.4, y - 5.4], [x + right * 0.7, y - 5.4], hem[0]!, hem[1]!], "U"),
		ball(x - 4, y + 1, 1.5, 1.2, "U"),
		ball(x - 6 + sway * 0.4, y + 5, 1.2, 1, "U"),
		ball(x + (isSide ? -1 : 1.6), y + 4.6, 1.4, 1.1, "U"),
	);
}

/** The light in the crook of the staff, a coal at rest and a small sun as it calls. */
function drawLight(
	figure: Figure,
	[x, y]: Point,
	{ frame, isHurt, isTired, thrust }: Moment,
): void {
	let size = choose(
		2,
		[isHurt || isTired, 1.4],
		[thrust < 0, 2.4 - thrust * 2.2],
		[thrust > 0, 3.4],
	);
	if (size > 3)
		for (let turn of [0, 90, 180, 270]) {
			let angle = turn + (frame % 2) * 45;
			let ray = (lean: number, far: number): Point => reach([x, y], angle + lean, far);
			figure.mark(flat([ray(-34, size), ray(0, size + 3), ray(34, size)], "g"));
		}
	figure.draw(ball(x, y, size, size, isTired ? "G" : "g"));
	figure.mark(ball(x - size * 0.1, y - size * 0.1, size * 0.66, size * 0.66, isTired ? "g" : "i"));
}

/** The staff: a branch with every bend it grew with, a crook at its end, and two feathers on a cord. */
function drawStaff(figure: Figure, hand: Point, angle: number, moment: Moment): void {
	let way = moment.view === "up" ? -1 : 1;
	let at = (along: number, across: number): Point =>
		reach(reach(hand, angle, along), angle + 90, across * way);
	let branch = [
		at(-9, 1),
		at(-4, -0.8),
		at(1, 0.4),
		at(6, -1.6),
		at(11, 0),
		at(13, -2.8),
		at(16, -3.4),
		at(19, -1),
		at(18.4, 3.4),
	];
	let sway = moment.step + (moment.frame % 2) * 0.6;
	let cord = at(8, -1);
	for (let [index, key] of ["r", "w"].entries()) {
		let drop: Point = [cord[0] + (index * 2 - 1) * 1.6 - way * 1.6 + sway * 0.5, cord[1] + 3];
		let end: Point = [drop[0] - way * 0.6 + sway * 0.6, drop[1] + 3.6 - index];
		figure.draw(shaped([cord, drop, end], [0.6, 1.4, 0.5], key));
	}
	figure.draw(limb(branch, 1.3, 0.9, "kK"));
	figure.mark(limb([at(7.4, -2.4), at(7.4, 0)], 0.8, 0.8, "y"));
	drawLight(figure, at(15.4, 1), moment);
}

/** The hand of the staff: at rest, high, halfway and struck ahead. */
const GRIPS: Readonly<Record<Moment["view"], readonly [Grip, Grip, Grip, Grip]>> = {
	down: [
		{ at: [-6, 5.4], angle: -16 },
		{ at: [-6.6, -7], angle: -10 },
		{ at: [-3, 2], angle: -120 },
		{ at: [0.6, 5], angle: 190 },
	],
	side: [
		{ at: [11, 4], angle: 14 },
		{ at: [11, -5], angle: 8 },
		{ at: [9, -2], angle: 50 },
		{ at: [10, 1], angle: 84 },
	],
	up: [
		{ at: [6, 5.4], angle: 16 },
		{ at: [6.6, -7], angle: 10 },
		{ at: [5, -5], angle: 20 },
		{ at: [0.6, -8], angle: 0 },
	],
};

/** Where the hand of the staff is in a moment; it leans on it when it is out of breath. */
function gripOf({ isHurt, isTired, thrust, view }: Moment): Grip {
	let [rest, gathered, half, struck] = GRIPS[view];
	let way = view === "down" ? -1 : 1;
	if (isHurt) return { at: [way * 7, 3], angle: way * 30 };
	if (isTired) return { at: [rest.at[0], 1], angle: way * 18 };
	if (thrust > 0) return thrust < 1 ? half : struck;
	let share = -thrust;
	return {
		at: [
			rest.at[0] + (gathered.at[0] - rest.at[0]) * share,
			rest.at[1] + (gathered.at[1] - rest.at[1]) * share,
		],
		angle: rest.angle + (gathered.angle - rest.angle) * share,
	};
}

/** Where its empty hand is: beside it, up with the staff as it calls, and back as it strikes. */
function emptyHandOf({ isHurt, isTired, step, thrust, view }: Moment): Point {
	if (view === "side")
		return choose<Point>(
			[-1.4 - step * 2, 6.4],
			[isHurt, [-6, 2]],
			[isTired, [2, 7]],
			[thrust < 0, [5, 2 + thrust * 7]],
			[thrust > 0, [-6, 4]],
		);
	let way = view === "up" ? -1 : 1;
	return choose<Point>(
		[way * 2.6, 6.6],
		[isHurt, [way * 6, 1]],
		[isTired, [way * 1, 8]],
		[thrust < 0, [way * 5, 2 + thrust * 8]],
		[thrust > 0, [way * 5, 4]],
	);
}

/** Draws it in a moment. The hide goes over the trunk and under both arms, before the staff. */
function drawMage(moment: Moment): Figure {
	let { isHurt, sink, thrust, view } = moment;
	let figure = new Figure(ORC_FRAME.width, ORC_FRAME.height);
	let isSide = view === "side";
	let push = isSide ? choose(Math.round(thrust * 2), [isHurt, -2]) : 0;
	let middle: Point = [ORC_FEET[0] + push, ORC_FEET[1] - 10.8 + sink];
	let build: OrcBuild = {
		strike: gripOf(moment),
		other: { at: emptyHandOf(moment), angle: 0 },
		layer: "between",
		head: drawRam,
		held: (target, hand, angle) => {
			drawHide(target, middle, moment);
			drawStaff(target, hand, angle, moment);
		},
	};
	return drawOrcBody(figure, build, moment);
}

/** The Orc mage. */
export const ORC_MAGE: StyleCreature = {
	head: 32,
	drawing: {
		...ORC_FRAME,
		feet: ORC_FEET,
		shadow: 1.3,
		rest: "side",
		draw: drawMage,
		palettes: coatsOf({
			...ORC_COLORS,
			d: "#70c0a8",
			e: "#347870",
			f: "#1f4450",
			t: "#f4e8cc",
			T: "#b49c7c",
			u: "#b88858",
			U: "#7c5040",
			r: "#e05848",
			g: "#ffa848",
			G: "#b05838",
			i: "#fff4c0",
		}),
	},
};
