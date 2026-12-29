/**
 * The Orc warrior: a stout fighter of the mine who left its shield behind for a cleaver that takes both hands. It
 * raises it over the shoulder and chops down with all its weight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { Grip, OrcBuild } from "../fortress/orc-body";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, reach, rod, shaped } from "../../creatures/figure";
import {
	drawOrcBody,
	drawOrcFist,
	drawOrcHead,
	drawOrcNape,
	ORC_COLORS,
	ORC_FEET,
	ORC_FRAME,
} from "../fortress/orc-body";

/** How far from its middle each shoulder is. */
const SHOULDER = 7;

/** How far behind the first hand the second one holds the handle. */
const BEHIND = -5;

/** The cloth around its brow with its two tails, and the hair tied up in a tuft over it. */
function drawTopknot(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, step, thrust, view } = moment;
	let isSide = view === "side";
	let back = isSide ? -2.4 : 0;
	let sway = step + (frame % 2) * 0.6;
	drawOrcHead(figure, [x, y], moment);
	let lean = isSide ? -2.6 : 0;
	let tuft: ReadonlyArray<Point> = [
		[-1.6, -5],
		[-5.4 + lean * 1.4, -6.6],
		[-3 + lean, -8.6],
		[-4 + lean * 1.4, -11.6],
		[-0.8 + lean * 0.6, -10],
		[1.6 + lean, -13],
		[2 + lean * 0.4, -9.4],
		[5 + lean * 0.6, -10.4],
		[3, -7.6],
		[1.6, -5],
	];
	figure.draw(
		flat(
			tuft.map(([across, down]): Point => [
				x + back + across + (down < -8 ? sway * 0.6 : 0),
				y + down,
			]),
			"h",
		),
	);
	figure.mark(
		limb(
			[
				[x + back + 0.8, y - 7],
				[x + back + 1 + lean * 0.4, y - 9.6],
			],
			0.9,
			0.7,
			"H",
		),
	);
	figure.draw(
		limb(
			[
				[x + back - 1.2, y - 6],
				[x + back + 1.2, y - 6],
			],
			1,
			1,
			"yY",
		),
	);
	let low = view === "up" ? -0.8 : -3.2;
	let knot: Point = isSide ? [x - 6, y + low] : [x + 6.4, y + low];
	let away = isSide ? -1 : 1;
	let fly = Math.max(0, thrust) * 2;
	for (let [index, key] of ["f", "e"].entries())
		figure.draw(
			shaped(
				[
					knot,
					[knot[0] + away * (3 + index), knot[1] + 1.4 + index * 1.4 - fly],
					[knot[0] + away * (6 - index), knot[1] + 3 + index * 3 + sway - fly * 1.4],
				],
				[0.9, 1.5, 0.8],
				key,
			),
		);
	figure.draw(
		limb(
			[
				[x - 6, y + low],
				[x, y + low + (view === "up" ? 0.8 : -0.5)],
				[x + 6, y + low],
			],
			1.4,
			1.4,
			"def",
		),
	);
	drawOrcNape(figure, [x, y + 1], moment);
}

/** The cleaver: a long handle wrapped in leather, and one slab of iron with a notch in its edge and a hole. */
function drawCleaver(figure: Figure, hand: Point, angle: number, { view }: Moment): void {
	let way = view === "down" ? -1 : 1;
	let at = (along: number, across: number): Point =>
		reach(reach(hand, angle, along), angle + 90, across * way);
	figure.draw(rod(hand, angle, -8, 7, 1.1, "kK"), ball(...at(-8, 0), 1.7, 1.7, "mM"));
	figure.draw(
		flat(
			[
				at(5, -2),
				at(17.6, -3),
				at(20, 0),
				at(19, 6),
				at(14.4, 5.4),
				at(13, 4),
				at(11.6, 5.4),
				at(6, 5),
				at(5, 1.6),
			],
			"m",
		),
	);
	figure.mark(
		limb([at(18.2, 5), at(14.6, 4.6)], 0.9, 0.9, "l"),
		limb([at(11.4, 4.4), at(6.8, 4)], 0.9, 0.9, "l"),
		limb([at(6, -1.2), at(17, -2)], 0.8, 0.8, "M"),
		ball(...at(16.6, 0.6), 1.2, 1.2, "o"),
	);
}

/** The first hand on the handle: at rest, gathered, halfway and struck. */
const GRIPS: Readonly<Record<Moment["view"], readonly [Grip, Grip, Grip, Grip]>> = {
	down: [
		{ at: [-3, 5], angle: -152 },
		{ at: [-4.6, -7], angle: 14 },
		{ at: [-3, 0], angle: -104 },
		{ at: [1, 4], angle: 194 },
	],
	side: [
		{ at: [4.6, 5], angle: 132 },
		{ at: [-4, -7.4], angle: -52 },
		{ at: [7, -5], angle: 42 },
		{ at: [9, 3], angle: 118 },
	],
	up: [
		{ at: [3, 5], angle: 152 },
		{ at: [4.6, -7], angle: -14 },
		{ at: [2, -4], angle: 48 },
		{ at: [-4.4, -8], angle: 2 },
	],
};

/** Where the first hand is in a moment. A blow it takes throws the cleaver outwards, and tired it leans on it. */
function gripOf({ isHurt, isTired, thrust, view }: Moment): Grip {
	let [rest, gathered, half, struck] = GRIPS[view];
	let way = view === "down" ? -1 : 1;
	if (isHurt) return { at: [way * 6, 2], angle: way * 112 };
	if (isTired) return { at: [way * (view === "side" ? 10 : 4), 0], angle: 180 };
	if (thrust > 0) return thrust < 1 ? half : struck;
	return thrust < 0 ? { ...gathered, angle: gathered.angle * (0.4 - thrust * 0.6) } : rest;
}

/** Both arms on the handle whenever it is raised, struck or leaned on, and one free as it walks. */
function buildOf(moment: Moment): OrcBuild {
	let { isHurt, isTired, step, thrust, view } = moment;
	let isSide = view === "side";
	let isUp = view === "up";
	let turn = isUp ? 1 : -1;
	let wide = isSide ? 0 : SHOULDER;
	let strike = gripOf(moment);
	let [x, y] = reach(strike.at, strike.angle, BEHIND);
	let isFree = isHurt || (thrust === 0 && !(isTired && !isUp));
	let loose: Point = isSide
		? [-1.4 - step * 2, 6.4]
		: [-turn * (isHurt ? 5 : 2.6), isHurt ? 2 : 6.6];
	return {
		strike,
		other: { at: isFree ? loose : [x + turn * wide * 2, y], angle: 0 },
		layer: choose<OrcBuild["layer"]>(
			"over",
			[isUp && thrust > 0, "under"],
			[(thrust < 0 && !isHurt) || (view === "down" && (thrust > 0 || isTired)), "between"],
		),
		head: drawTopknot,
		held: (figure, hand, angle) => {
			drawCleaver(figure, hand, angle, moment);
			if (isSide && !isFree) drawOrcFist(figure, reach(hand, angle, BEHIND), angle + 90, 1);
		},
	};
}

/** The Orc warrior. */
export const ORC_WARRIOR: StyleCreature = {
	head: 33,
	drawing: {
		...ORC_FRAME,
		feet: ORC_FEET,
		shadow: 1.3,
		rest: "side",
		draw: (moment) =>
			drawOrcBody(new Figure(ORC_FRAME.width, ORC_FRAME.height), buildOf(moment), moment),
		palettes: coatsOf({ ...ORC_COLORS, d: "#f0c058", e: "#b07830", f: "#643c24" }),
	},
};
