/**
 * The Cactus: a plant with three arms that grew at three heights and a flower on top. Its scowl is two creases in
 * its skin until somebody comes near and every spine it has stands up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf, momentOf } from "../../creatures/creature";
import { ball, choose, Figure, limb, pixels, reach } from "../../creatures/figure";

/** The size of its picture, the middle of it, and where it grows. */
const SIZE = { width: 44, height: 44 } as const;
const MIDDLE = 22;
const FEET = 40;

/** Its arms from the lowest: the side each grows on, how high it leaves the trunk, how far it goes and how tall it is. */
const ARMS = [
	{ side: -1, from: 9, far: 12, tall: 7.4, wide: 2.6 },
	{ side: 1, from: 13, far: 11.8, tall: 8.6, wide: 2.5 },
	{ side: -1, from: 20.4, far: 10, tall: 3.6, wide: 1.9 },
] as const;

/** Where the spines of its trunk leave it: the side, the height and the angle they point at. */
const SPINES = [
	[-1, 5, -100],
	[1, 6.4, 104],
	[1, 20, 74],
	[-1, 14.4, -90],
	[1, 24, 52],
	[-1, 25, -48],
] as const;

/** Where the spines that face whoever looks are, which only show as dots: how far across, and how high. */
const DOTS = [
	[-1.5, 5.5],
	[1.5, 8.5],
	[-0.5, 12.5],
	[-4.5, 21.5],
	[4.5, 18.5],
] as const;

/** One spine, from the skin it stands on. */
function spine(from: Point, angle: number, long: number): Shape {
	return limb([from, reach(from, angle, long)], 0.8, 0.4, "w");
}

/** How far its spines stand out: lying on its skin, up, as far as they go, or gone. */
function spinesOf({ isTired, pose, thrust }: Moment): number {
	return choose(
		0,
		[isTired || pose === "fall", -1],
		[pose === "signal", 2.6 - thrust],
		[thrust > 0, 4 + thrust * 2.6],
	);
}

/** One of its arms: out of the trunk, a round elbow, and up. */
function drawArm(figure: Figure, arm: (typeof ARMS)[number], moment: Moment, lean: number): void {
	let side = moment.view === "up" ? -arm.side : arm.side;
	let droop = moment.isTired ? 3 : 0;
	let up = Math.max(0, moment.thrust) * 2;
	let y = FEET - arm.from + droop * 0.4;
	let elbow: Point = [MIDDLE + side * (arm.far + up) + lean, y];
	let hand: Point = [elbow[0] + side * (droop * 0.6 + up), y - arm.tall + droop];
	let long = spinesOf(moment);
	if (long > 0)
		figure.draw(
			spine([elbow[0], elbow[1] + 1], side * 125, long + 1),
			spine([elbow[0], (elbow[1] + hand[1]) / 2], side * 90, long + 1.6),
			spine(hand, side * 40, long + 2),
			spine(hand, side * -24, long + 2),
		);
	let shoulder: Point = [MIDDLE + side * 3 + lean * 0.5, y];
	figure.draw(limb([shoulder, elbow, hand], arm.wide, arm.wide, "abc"));
	if (long === 0)
		for (let [x, down] of [hand, elbow])
			figure.mark(pixels(["w"], Math.floor(x), Math.floor(down)));
}

/** Its scowl: creases while it waits, and eyes and teeth once it does not. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, pose, thrust, view } = moment;
	if (view === "up") return;
	let key = pose === "walk" ? "o" : "c";
	let creases = ["........", ".#....#.", "..#..#..", "........", "...##...", "..#..#.."];
	let face = choose(
		creases.map((row) => row.replaceAll("#", key)),
		[isHurt, ["........", "o.o..o.o", ".o....o.", "o.o..o.o", "...oo..."]],
		[isTired, ["........", "........", "ooo..ooo", "........", "...oo...", "..orro.."]],
		[thrust !== 0, ["oo....oo", "xoo..oox", "xx....xx", "........", ".oooooo.", ".owowow."]],
	);
	figure.mark(pixels(face, Math.round(x + (view === "side" ? 1.6 : 0)) - 4, Math.round(y) - 2));
}

/** The flower on its top, with as many petals as fit. */
function drawFlower(figure: Figure, [x, y]: Point): void {
	figure.draw(
		...[-76, -38, 0, 38, 76].map((angle) => ball(...reach([x, y], angle, 3), 1.7, 1.9, "de")),
	);
	figure.draw(ball(x, y - 0.6, 1.4, 1.2, "y"));
}

/** The spines of its trunk: a dot each while they lie on it. */
function drawSpines(figure: Figure, x: number, moment: Moment): void {
	let long = spinesOf(moment);
	let lean = (x - MIDDLE) / 26;
	if (long > 0)
		figure.draw(
			...SPINES.map(([side, high, angle]) =>
				spine([MIDDLE + side * 4.4 + lean * high, FEET - high], angle, long + 1.4),
			),
		);
}

/** Its trunk, with the folds that run from the ground to the top. */
function drawTrunk(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isUp = moment.view === "up";
	drawSpines(figure, x, moment);
	figure.draw(
		limb(
			[
				[MIDDLE, FEET - 4],
				[x, y],
			],
			5.8,
			5.4,
			"abc",
		),
	);
	let folds = (isUp ? [-2.6, 0.4, 3.2] : [-3.6, 3.4]).map((across) =>
		limb(
			[
				[MIDDLE + across, FEET - 2],
				[x + across, y + (isUp ? -1 : 3)],
			],
			0.5,
			0.5,
			"c",
		),
	);
	let dots = DOTS.map(([across, high]) => ball(MIDDLE + across, FEET - high, 0.6, 0.6, "w"));
	figure.mark(...folds, ...(spinesOf(moment) < 0 ? [] : dots));
}

/** The earth around its foot, that hides the roots it walks on. */
function drawGround(figure: Figure, { pose, step }: Moment): void {
	if (pose !== "walk") {
		figure.draw(ball(MIDDLE, FEET - 0.6, 9, 2.2, "gG"));
		return;
	}
	for (let side of [-1, 1])
		figure.draw(ball(MIDDLE + side * 4, FEET - 1 - (side === step ? 1.6 : 0), 3.2, 1.9, "gG"));
}

/** Draws it in a moment: it swells as its spines rise, and is smooth and bent once they are gone. */
function drawCactus(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(SIZE.width, SIZE.height);
	let bend = choose(0, [isTired, 3], [isHurt, -2.4], [view === "side", thrust * 2]);
	let lean = step * 1.4 + bend;
	let top: Point = [MIDDLE + lean, FEET - 23 + sink * 0.7 + (isTired ? 1.6 : 0)];
	for (let arm of ARMS) drawArm(figure, arm, moment, lean * (arm.from / 26));
	drawTrunk(figure, top, moment);
	drawGround(figure, moment);
	figure.head([top[0], top[1] + 6], () => {
		let crown: Point = [top[0], top[1]];
		figure.draw(limb([[top[0] - lean * 0.3, top[1] + 7], crown], 5.6, 5.4, "abc"));
		figure.mark(limb([[top[0] - lean * 0.36, top[1] + 9], crown], 5.6, 5.4, "abc"));
		drawFlower(figure, [top[0] + (view === "side" ? -1 : 1), top[1] - 5]);
		drawFace(figure, [top[0], top[1] + 2], moment);
	});
	return figure;
}

/** Draws it as the plant it waits as, in one of the two frames it breathes with. */
export function drawPlant(frame: number): Figure {
	return drawCactus(momentOf("idle", frame, "down"));
}

/** Its colors, with the pink of its flower and the ash it grows in. */
export const PLANT = {
	a: "#a4d870",
	b: "#4c9c50",
	c: "#245c48",
	d: "#ff9cc0",
	e: "#d84c80",
	f: "#842c58",
	g: "#a08478",
	G: "#5c4448",
	r: "#a83048",
	y: "#ffe070",
	w: "#fff8dc",
	x: "#ffd040",
	o: "#1d1626",
} as const;

/** The Cactus. */
export const CACTUS: StyleCreature = {
	head: 33,
	hint: "garden/cactus-hidden",
	drawing: {
		...SIZE,
		feet: [MIDDLE, FEET],
		shadow: 0.9,
		rest: "side",
		draw: drawCactus,
		palettes: coatsOf(PLANT),
	},
};
