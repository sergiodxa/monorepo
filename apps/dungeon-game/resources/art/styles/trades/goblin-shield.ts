/**
 * The goblin with a shield: one of the goblins behind the lid of a copper pot as big as it is, with a short knife. It
 * is very brave until it loses the lid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, rod } from "../../creatures/figure";

import {
	drawGoblinArm,
	drawGoblinHead,
	drawGoblinLegs,
	drawGoblinTunic,
	GOBLIN_COLORS,
} from "./goblin-lancer";

/** The size of its drawing and the place of its feet. */
const FRAME = { width: 56, height: 48 } as const;
const FEET: Point = [28, 38];

/** Half of the height of the lid. */
const LID = 8.6;

/** Where the lid is now and half of its width: edge on from the side, and wider as it is shoved at who looks. */
function lidOf({ isHurt, isTired, sink, thrust, view }: Moment): { at: Point; wide: number } {
	let gather = isHurt ? 0 : Math.max(0, -thrust);
	let shove = Math.max(0, thrust);
	let low = FEET[1] - 8 + sink + (isTired ? 2 : 0);
	if (view === "side") {
		let ahead = choose(8.4 - gather * 4 + shove * 8, [isHurt, 6], [isTired, 10]);
		return { at: [FEET[0] + ahead, low - gather * 3 - shove * 2], wide: 3.6 + gather * 1.6 };
	}
	let way = view === "up" ? -1 : 1;
	let across = choose(3.4 + gather * 3 - shove * 3.4, [isHurt, 7], [isTired, 8]);
	let ahead = view === "up" ? -4 - gather * 2 - shove * 8 : shove * 4 - gather * 4;
	return { at: [FEET[0] + across * way, low + ahead], wide: LID + (view === "down" ? shove : 0) };
}

/** The lid: beaten copper with a rolled rim, a ring, the knob it was lifted by, and the dents of other fights. */
function drawLid(figure: Figure, moment: Moment): void {
	let { at, wide } = lidOf(moment);
	let [x, y] = at;
	let tall = wide > LID ? wide : LID;
	let share = wide / tall;
	let isUp = moment.view === "up";
	figure.draw(ball(x, y, wide, tall, "pqQ"));
	figure.mark(ball(x, y, wide - 1.6 * share, tall - 1.6, "Q"));
	figure.mark(ball(x, y, wide - 2.2 * share, tall - 2.2, isUp ? "qQ" : "pqq"));
	if (isUp) {
		figure.mark(
			limb(
				[
					[x - 2, y - 3],
					[x - 2, y + 3],
				],
				1.1,
				1.1,
				"K",
			),
		);
		return;
	}
	figure.mark(
		ball(x, y, wide * 0.5, tall * 0.5, "qQ"),
		ball(x, y, wide * 0.4, tall * 0.4, "pq"),
		limb(
			[
				[x - 4.6 * share, y - 2.6],
				[x - 2.6 * share, y - 5],
			],
			0.7,
			0.7,
			"w",
		),
		limb(
			[
				[x + 3 * share, y + 4.6],
				[x + 5 * share, y + 3],
			],
			0.7,
			0.7,
			"Q",
		),
	);
	figure.draw(ball(x + (share < 0.8 ? 2.4 : 0), y, share < 0.8 ? 1.9 : 2.1, 2, "kK"));
}

/** Its knife: a short broad blade worn by the whetstone. */
function drawKnife(figure: Figure, hand: Point, angle: number): void {
	let at = (along: number, across: number): Point =>
		reach(reach(hand, angle, along), angle + 90, across);
	figure.draw(rod(hand, angle, -1.6, 2, 0.8, "K"));
	figure.draw(flat([at(2, -1.4), at(7, -1.4), at(9, 0.4), at(6, 1.6), at(2, 1.4)], "l"));
	figure.mark(limb([at(3, 0.9), at(6.6, 0.9)], 0.6, 0.5, "m"));
}

/** Where the hand of the knife is from its shoulder, and where the knife points. */
interface Reach {
	at: Point;
	angle: number;
}

/** The knife while it has its lid: low beside it, held back, and past the rim after the shove. */
function bravelyOf({ isHurt, isTired, thrust, view }: Moment): Reach {
	if (view === "side")
		return choose<Reach>(
			{ at: [-4, 5], angle: 215 },
			[isTired, { at: [0, 6.6], angle: 130 }],
			[thrust < 0, { at: [-7, 1], angle: -30 }],
			[thrust > 0, { at: [-6.4, 2], angle: -50 }],
		);
	let way = view === "up" ? 1 : -1;
	return choose<Reach>(
		{ at: [way * 3.4, 5], angle: way * 40 },
		[isHurt, { at: [way * 6.4, 1], angle: way * 50 }],
		[isTired, { at: [way * 2, 6.6], angle: way * 130 }],
		[thrust < 0, { at: [way * 5, 2], angle: way * 14 }],
		[thrust > 0, { at: [way * 6, 3], angle: way * 60 }],
	);
}

/** The knife once the lid is gone: before its chin, in both hands, and poked out with its arm as long as it goes. */
function fearfullyOf({ isHurt, isTired, thrust, view }: Moment): Reach {
	let way = view === "up" ? 1 : -1;
	if (view === "side")
		return choose<Reach>(
			{ at: [6, 3], angle: 50 },
			[isHurt, { at: [7, 5], angle: 110 }],
			[isTired, { at: [2, 6.6], angle: 130 }],
			[thrust < 0, { at: [-6.4, -1], angle: -24 }],
			[thrust > 0, { at: [6 + thrust * 3, 2], angle: 90 }],
		);
	return choose<Reach>(
		{ at: [view === "up" ? 2.4 : 2, 4], angle: way * 72 },
		[isHurt, { at: [way * 6, 1], angle: way * 60 }],
		[isTired, { at: [way * 2, 6.6], angle: way * 130 }],
		[thrust < 0, { at: [way * 4, 0], angle: way * 14 }],
		[
			thrust > 0,
			view === "up" ? { at: [1, -8], angle: 0 } : { at: [-1.4, 5 + thrust * 2], angle: 196 },
		],
	);
}

/** Where its other hand is without the lid: on the knife too, over its mouth, or out to keep its balance. */
function emptyHandOf({ isHurt, isTired, thrust, view }: Moment, turn: number): Point {
	if (view === "side")
		return choose<Point>([5, 4], [isHurt, [-6, -2]], [isTired, [-2, 7]], [thrust > 0, [-7, 0]]);
	return choose<Point>(
		[turn * 3, 4.4],
		[isHurt, [-turn * 6, -2]],
		[isTired, [-turn * 2, 7]],
		[thrust !== 0, [-turn * 6, -1]],
	);
}

/** The knees of one that shakes, knocked together under the tunic. */
function trembleOf({ frame, isTired, pose }: Moment, isAfraid: boolean): number {
	return isAfraid && !isTired && pose === "idle" ? frame * 0.8 : 0;
}

/** Draws its pieces in the order that they cover each other from where it is seen. */
function drawGuard(moment: Moment): Figure {
	let { isBare, isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let isUp = view === "up";
	let turn = isUp ? 1 : -1;
	let push = isSide ? choose(thrust * 2, [isHurt, -2]) : trembleOf(moment, isBare);
	let middle: Point = [FEET[0] + push, FEET[1] - 8.4 + sink + (isBare ? 0.6 : 0)];
	let shoulder = middle[1] - 2.4;
	let from = (side: number): Point => [middle[0] + (isSide ? 0 : side * 4.4), shoulder];
	let bend = (side: number): Point => (isSide ? [-1.2, 1.4] : [side, 0.8]);
	let { angle, at } = isBare ? fearfullyOf(moment) : bravelyOf(moment);
	let stab = (): void => {
		let [x, y] = from(turn);
		let hand: Point = [x + at[0], y + at[1]];
		drawKnife(figure, hand, angle);
		drawGoblinArm(figure, [x, y], hand, bend(turn));
	};
	let cover = (): void => {
		let [x, y] = from(-turn);
		let [across, down] = emptyHandOf(moment, turn);
		let grip = isBare ? ([x + across, y + down] as const) : lidOf(moment).at;
		drawGoblinArm(figure, [x, y], grip, bend(-turn));
		if (!isBare) drawLid(figure, moment);
	};
	let isHeldBefore = isBare && isUp && !isTired && !isHurt && thrust >= 0;
	let isUnderChin = view === "down" && (!isBare || thrust !== 0 || isTired);
	if (isUp && !isBare) cover();
	if (isHeldBefore) stab();
	if (isBare && (isSide || (isHeldBefore && thrust === 0))) cover();
	drawGoblinLegs(figure, middle, FEET, { ...moment, step: moment.step * (isBare ? 1.2 : 1) });
	drawGoblinTunic(figure, middle, moment);
	if (isUp && isBare && !(isHeldBefore && thrust === 0)) cover();
	if (isUnderChin) stab();
	let isDucked = !isBare && thrust < 0 && !isHurt;
	let head: Point = [
		middle[0] + (isSide ? 1 : 0),
		shoulder - 5.6 + choose(0, [isTired, 1.2], [isDucked || isBare, 1]),
	];
	figure.head([middle[0], shoulder], () => {
		drawGoblinHead(figure, head, moment, isBare);
		if (isBare && !isUp && !isHurt)
			figure.mark(
				pixels(["t", "t"], Math.round(head[0] + (isSide ? -2 : 6)), Math.round(head[1] - 5)),
			);
	});
	if (!isHeldBefore && !isUnderChin) stab();
	if (!isUp && !(isSide && isBare)) cover();
	return figure;
}

/** The goblin with a shield. */
export const GOBLIN_SHIELD: StyleCreature = {
	head: 24,
	isBared: true,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.9,
		rest: "side",
		draw: drawGuard,
		palettes: coatsOf({
			...GOBLIN_COLORS,
			d: "#c898e0",
			e: "#8050a0",
			f: "#482c68",
			p: "#ffb878",
			q: "#d07840",
			Q: "#8c4430",
			l: "#dce0ec",
			m: "#8c94a8",
			t: "#b8ecff",
		}),
	},
};
