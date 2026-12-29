/**
 * The Orc: a stout guard of the mine with an iron cap, an axe for one hand and a round shield of planks. The shield
 * goes first, against the shoulder and then forward, and the axe comes after it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, rod } from "../../creatures/figure";

import type { Grip, OrcBuild } from "./orc-body";

import { drawOrcBody, drawOrcHead, drawOrcNape, ORC_COLORS, ORC_FEET, ORC_FRAME } from "./orc-body";

/** The iron cap: a bowl with a rim, a ridge over its middle and a rivet on each side. */
function drawCap(figure: Figure, [x, y]: Point, moment: Moment): void {
	drawOrcHead(figure, [x, y], moment);
	let isSide = moment.view === "side";
	let deep = moment.view === "up" ? 1.6 : 0;
	figure.draw(ball(x, y - 4.4 + deep * 0.5, 7, 4.6 + deep, "lmM"));
	figure.draw(
		limb(
			[
				[x - 6.8, y - 3 + deep],
				[x + 6.8 + (isSide ? 1 : 0), y - 3 + deep],
			],
			1.1,
			1.1,
			"mM",
		),
	);
	if (!isSide)
		figure.mark(
			limb(
				[
					[x, y - 8.4],
					[x, y - 4 + deep],
				],
				0.8,
				0.8,
				"M",
			),
		);
	drawOrcNape(figure, [x, y], moment);
}

/** The axe: a short handle, and one wide blade that curves away from it. */
function drawAxe(figure: Figure, hand: Point, turn: number, { thrust, view }: Moment): void {
	let angle = choose(turn, [thrust === 0 && view === "side", 124]);
	let way = view === "up" ? -1 : 1;
	if (view === "side" || thrust > 0) way = view === "down" ? -1 : 1;
	figure.draw(rod(hand, angle, -3, 9.4, 0.9, "kK"));
	let [low, high] = [reach(hand, angle, 5), reach(hand, angle, 9)];
	let edge = (from: Point, lean: number, far: number): Point =>
		reach(from, angle + (90 + lean) * way, far);
	figure.draw(
		flat(
			[low, edge(low, 34, 6), edge(reach(hand, angle, 7), 0, 6.4), edge(high, -34, 6), high],
			"m",
		),
	);
	figure.mark(limb([edge(low, 30, 5.4), edge(high, -30, 5.4)], 0.9, 0.9, "l"));
}

/** The hand it strikes with: at rest, gathered, halfway and struck. */
const GRIPS: Readonly<Record<Moment["view"], readonly [Grip, Grip, Grip, Grip]>> = {
	down: [
		{ at: [-3, 6.4], angle: -32 },
		{ at: [-5.4, -6.4], angle: 28 },
		{ at: [-7.4, 1.4], angle: -75 },
		{ at: [-0.6, 8], angle: -165 },
	],
	side: [
		{ at: [2.8, 7], angle: 118 },
		{ at: [-5.6, -5.8], angle: -48 },
		{ at: [7, -2.2], angle: 42 },
		{ at: [7.8, 3], angle: 100 },
	],
	up: [
		{ at: [3, 6.4], angle: 32 },
		{ at: [5.6, -6.4], angle: -28 },
		{ at: [7.2, 0], angle: 62 },
		{ at: [3.4, -6], angle: 8 },
	],
};

/** Where the hand it strikes with is in a moment; a blow it takes moves it a little towards its gathering. */
function gripOf({ thrust, view }: Moment): Grip {
	let [rest, gathered, half, struck] = GRIPS[view];
	if (thrust > 0) return thrust < 1 ? half : struck;
	let mix = (from: number, to: number): number => from + (to - from) * -thrust;
	return {
		at: [mix(rest.at[0], gathered.at[0]), mix(rest.at[1], gathered.at[1])],
		angle: mix(rest.angle, gathered.angle),
	};
}

/** The arms of a moment: the axe comes from behind the head, and the shield arm hangs or goes to its rim. */
function buildOf(moment: Moment): OrcBuild {
	let { step, thrust, view } = moment;
	return {
		strike: gripOf(moment),
		other: {
			at: view === "side" ? [-1.4 - step * 2, 6.4] : [view === "up" ? -2.6 : 2.6, 6.6],
			angle: 180,
		},
		layer: choose<OrcBuild["layer"]>(
			"over",
			[view === "up" && thrust > 0, "under"],
			[thrust < 0, "between"],
		),
		head: drawCap,
		held: drawAxe,
	};
}

/** Where the shield is now, and half of its width: edge on from the side, and larger as it is pushed forward. */
function shieldOf({ isHurt, isTired, sink, thrust, view }: Moment): { at: Point; wide: number } {
	let gather = isHurt ? 0 : Math.max(0, -thrust);
	let isPushing = thrust > 0 && thrust < 1;
	let low = ORC_FEET[1] - 9 + sink + (isTired ? 3 : 0);
	if (view === "side") {
		let ahead = choose(11, [isPushing, 13.4], [thrust === 1, 5], [isHurt, 9], [isTired, 5]);
		return { at: [ORC_FEET[0] + ahead - gather, low - 2 - gather * 3], wide: 3.8 + gather * 1.2 };
	}
	let across = choose(8.4, [isPushing, 2.6], [thrust === 1, 9], [isHurt, 10.4]) - gather * 5.4;
	let ahead = choose(-gather * 3.4, [isPushing, 3.4]);
	if (view === "up")
		return {
			at: [ORC_FEET[0] - across - 1 - gather * 4, low - 2 - gather * 5 - ahead * 1.6],
			wide: 6.8,
		};
	return { at: [ORC_FEET[0] + across, low + ahead], wide: isPushing ? 7.4 : 6.6 };
}

/** The shield: planks inside a rim of iron, with a boss and a painted band. */
function drawShield(figure: Figure, moment: Moment): void {
	let { at, wide } = shieldOf(moment);
	let [x, y] = at;
	let tall = 6.8;
	let share = wide / tall;
	figure.draw(ball(x, y, wide + 0.4, tall + 0.4, "mM"));
	figure.mark(ball(x, y, wide - 1, tall - 1, "kkK"));
	for (let across of [-2.6, 2.2])
		figure.mark(
			limb(
				[
					[x + across * share, y - 4.6],
					[x + across * share, y + 4.6],
				],
				0.5,
				0.5,
				"K",
			),
		);
	if (moment.view === "up") return;
	figure.mark(
		limb(
			[
				[x - 4 * share, y - 2.8],
				[x + 4 * share, y + 2.8],
			],
			2 * Math.min(1, share + 0.2),
			2 * Math.min(1, share + 0.2),
			"de",
		),
	);
	figure.draw(ball(x + (share < 0.8 ? 0.8 : 0), y, 2 * share + 0.4, 2, "lm"));
	figure.mark(pixels(["w"], Math.round(x - 1), Math.round(y - 1)));
}

/** Draws it in a moment: whatever is before the body goes over it, and from behind the body hides it. */
function drawOrc(moment: Moment): Figure {
	let figure = new Figure(ORC_FRAME.width, ORC_FRAME.height);
	let { isBare, isHurt, thrust, view } = moment;
	let isBehind = view === "up" || (view === "side" && (thrust === 0 || thrust === 1 || isHurt));
	if (!isBare && isBehind) drawShield(figure, moment);
	drawOrcBody(figure, buildOf(moment), moment);
	if (!isBare && !isBehind) drawShield(figure, moment);
	return figure;
}

/** The Orc. */
export const ORC: StyleCreature = {
	isBared: true,
	head: 32,
	drawing: {
		...ORC_FRAME,
		feet: ORC_FEET,
		shadow: 1.3,
		rest: "side",
		draw: drawOrc,
		palettes: coatsOf({ ...ORC_COLORS, d: "#e07850", e: "#a04038", f: "#5c2834" }),
	},
};
