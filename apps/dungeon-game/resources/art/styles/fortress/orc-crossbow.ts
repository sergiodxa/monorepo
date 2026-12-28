/**
 * The Orc with a crossbow: a stout guard of the mine under a hood, who kneels to wind a weapon as wide as a door
 * and has nothing to cover with while it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, Figure, flat, limb, reach, rod, shaped } from "../../creatures/figure";

import type { OrcBuild } from "./orc-body";

import {
	drawOrcBody,
	drawOrcBoot,
	drawOrcFist,
	drawOrcHead,
	drawOrcNape,
	ORC_COLORS,
	ORC_FEET,
	ORC_FRAME,
} from "./orc-body";

/** The hood, with a dull point that falls back and an edge that leaves the face and the tusks out. */
function drawHood(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	drawOrcHead(figure, [x, y], moment);
	if (view === "up") {
		figure.draw(
			flat(
				[
					[x - 5, y - 4],
					[x - 2, y - 9],
					[x + 5, y - 4],
				],
				"d",
			),
			ball(x, y - 0.6, 7.4, 6.8, "def"),
		);
		drawOrcNape(figure, [x, y + 2], moment);
		return;
	}
	let isSide = view === "side";
	if (isSide)
		figure.draw(
			flat(
				[
					[x - 3, y - 8],
					[x - 11, y - 5.4],
					[x - 6, y + 1],
				],
				"e",
			),
		);
	let cheeks = isSide ? [-5.6] : [-7, 7];
	figure.draw(
		...cheeks.map((across) =>
			limb(
				[
					[x + across, y - 3],
					[x + across * 0.94, y + 4.4],
				],
				isSide ? 2.4 : 1.5,
				1.6,
				across < 0 ? "de" : "ef",
			),
		),
		ball(x - (isSide ? 0.6 : 0), y - 5.2, 7.6, 3.8, "def"),
		limb(
			[
				[x - 6.2, y - 3.8],
				[x + 6, y - 3.8],
			],
			1.5,
			1.5,
			"e",
		),
	);
	figure.mark(
		limb(
			[
				[x - (isSide ? 3 : 5), y - 2.6],
				[x + 6, y - 2.6],
			],
			0.5,
			0.5,
			"f",
		),
	);
}

/** How wide the bow looks: whole when it points at who looks or away, and narrow when it is seen from its side. */
function spanOf(angle: number): number {
	return Math.abs(Math.cos((angle * Math.PI) / 180)) > 0.6 ? 1 : 0.55;
}

/** The crossbow by its stock, pointing at an angle; its string goes back as it is wound. */
function drawCrossbow(
	figure: Figure,
	hand: Point,
	angle: number,
	wound: number,
	span = spanOf(angle),
): void {
	let front = reach(hand, angle, 9);
	let tip = (side: number): Point =>
		reach(reach(front, angle + 90 * side, 8.4 * span), angle + 180, 3 + span);
	let elbow = (side: number): Point => reach(front, angle + 90 * side, 4.6 * span);
	let nut = reach(hand, angle, 4 - wound * 4);
	figure.draw(rod(hand, angle, -7, 11, 1.8, "kK"));
	figure.draw(limb([tip(-1), elbow(-1), front, elbow(1), tip(1)], 1.4, 1.4, "mM"));
	figure.mark(limb([tip(-1), nut, tip(1)], 0.4, 0.4, "l"));
	figure.mark(rod(hand, angle, -4, 6, 0.6, "K"));
}

/** Hangs the crossbow behind it at rest, and points it as it shoots. From the side both hands go on it later. */
function holdCrossbow(figure: Figure, hand: Point, turn: number, { thrust, view }: Moment): void {
	if (view === "side") return;
	let hanging = view === "down" ? 200 : 155;
	drawCrossbow(figure, hand, thrust > 0 ? turn : hanging, thrust > 0 ? 0 : 0.4);
}

/** The arms of a moment on its feet: beside the body at rest, and both on the stock as it shoots. */
function buildOf({ isTired, sink, step, thrust, view }: Moment): OrcBuild {
	let base = { head: drawHood, held: holdCrossbow } as const;
	let isShooting = thrust > 0;
	if (view === "side") {
		let down = isShooting ? 2 : 5 + (isTired ? 1 : 0) - sink * 0.4;
		return {
			...base,
			strike: { at: [4.6, down], angle: 90 },
			other: { at: [8.4, down], angle: 90 },
			layer: "over",
		};
	}
	if (view === "up" && isShooting)
		return {
			...base,
			strike: { at: [-3.8, -10], angle: 0 },
			other: { at: [-1.6, 4], angle: 0 },
			layer: "under",
		};
	let turn = view === "up" ? 1 : -1;
	return {
		...base,
		strike: { at: isShooting ? [4, 6.4] : [turn * 4.4, 4.6], angle: 180 },
		other: { at: isShooting ? [-4, 3] : [-turn * 2.6, 6.4 + step], angle: 180 },
		layer: isShooting ? "over" : "under",
	};
}

/** The crossbow over the body from the side, with both hands on it: low at rest, and level as it shoots. */
function drawAimed(figure: Figure, { isHurt, isTired, sink, thrust }: Moment): void {
	let [x, floor] = ORC_FEET;
	let isLevel = thrust > 0;
	let angle = isLevel ? 90 : 118 + (isTired ? 22 : 0);
	let hand: Point = [x + (isHurt ? 4 : 7), floor - (isLevel ? 14.6 : 12) + sink];
	drawCrossbow(figure, hand, angle, isLevel ? 0 : 0.4, 0.75);
	let [front, trigger] = [reach(hand, angle, 4.6), reach(hand, angle, -4)];
	drawOrcFist(figure, [front[0] - 1, front[1] + 3.4], 30, 1);
	drawOrcFist(figure, [trigger[0] - 2, trigger[1] - 0.6], 90, 1);
}

/** The arms of one on its knee, which go before the chest to the crank. */
function kneelingOf({ view }: Moment): OrcBuild {
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	return {
		strike: { at: isSide ? [5.4, 2.4] : [-turn * 1.6, 4], angle: 90 },
		other: { at: isSide ? [8, 0.6] : [turn * 1.6, 4], angle: 90 },
		layer: "over",
		head: drawHood,
		isKneeling: true,
	};
}

/** The crossbow with its nose on the floor, and the crank that turns at its end. */
function drawWinding(figure: Figure, [x, y]: Point, { frame, thrust, view }: Moment): void {
	let isSide = view === "side";
	drawCrossbow(figure, [x, y - 7], 180, -thrust, isSide ? 0.6 : 1);
	let top: Point = [x, y - 14];
	let turn = frame % 2 === 0 ? 60 : 130;
	figure.draw(
		limb([reach(top, turn, 4.4), reach(top, turn + 180, 4.4)], 0.9, 0.9, "lm"),
		ball(...top, 1.7, 1.7, "mM"),
	);
	for (let side of [0, 180])
		drawOrcFist(figure, reach(top, turn + side, 3.4), turn + side, side === 0 ? 1 : -1);
}

/** The knee it rests on and the boot it keeps before it, seen from the front or from the side. */
function drawKnee(figure: Figure, { view }: Moment): void {
	let [x, floor] = ORC_FEET;
	if (view === "side") {
		figure.draw(
			shaped(
				[
					[x - 2, floor - 4],
					[x - 3.4, floor - 1.6],
					[x - 9, floor - 1.4],
				],
				[3.2, 2.2, 1.6],
				"kK",
			),
		);
		figure.draw(
			shaped(
				[
					[x, floor - 6],
					[x + 5, floor - 7],
					[x + 5, floor - 3],
				],
				[3.2, 2.8, 1.8],
				"kK",
			),
		);
		drawOrcBoot(figure, [x + 5, floor], true);
		return;
	}
	figure.draw(ball(x - 5, floor - 2, 3.4, 2.4, "kK"));
	figure.draw(
		shaped(
			[
				[x + 4, floor - 6],
				[x + 6.4, floor - 5],
			],
			[3.2, 2.6],
			"kK",
		),
	);
	drawOrcBoot(figure, [x + 6.6, floor], false);
}

/** It as it winds the string, open to anybody who comes close. */
function drawKneeling(figure: Figure, moment: Moment): Figure {
	let { view } = moment;
	let still: Moment = { ...moment, thrust: 0, sink: 0 };
	let [x, floor] = ORC_FEET;
	let at: Point = view === "side" ? [x + 11, floor - 1] : [x, floor + (view === "up" ? -6 : 1)];
	if (view === "up") drawWinding(figure, [x + 8, floor - 4], moment);
	drawOrcBody(figure, kneelingOf(still), still);
	drawKnee(figure, moment);
	if (view !== "up") drawWinding(figure, at, moment);
	return figure;
}

/** Draws it in a moment. */
function drawOrc(moment: Moment): Figure {
	let figure = new Figure(ORC_FRAME.width, ORC_FRAME.height);
	if (moment.thrust < 0 && !moment.isHurt) return drawKneeling(figure, moment);
	drawOrcBody(figure, buildOf(moment), moment);
	if (moment.view === "side") drawAimed(figure, moment);
	return figure;
}

/** The Orc with a crossbow. */
export const ORC_CROSSBOW: StyleCreature = {
	head: 32,
	drawing: {
		...ORC_FRAME,
		feet: ORC_FEET,
		shadow: 1.3,
		rest: "side",
		draw: drawOrc,
		palettes: coatsOf({ ...ORC_COLORS, d: "#90a8c0", e: "#4c6480", f: "#2c3850" }),
	},
};
