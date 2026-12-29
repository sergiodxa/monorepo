/**
 * The wild elemental of water: a wave that stands up from its own swirl, with a crest of foam that curls over its
 * eyes, broad shoulders, horns and a dark hollow in the middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { handOf } from "../../creatures/elementals/gesture";
import { drawGaze, drawHollow, drawHorns, WILD_SIGN } from "../../creatures/elementals/wild";
import { ball, choose, curve, Figure, limb, pixels, shaped } from "../../creatures/figure";

/** Bubbles of foam in a row through some places, larger in its middle. */
function foam(places: ReadonlyArray<Point>, size: number): Shape[] {
	return places.map(([x, y], index) => {
		let share = 1 - Math.abs((index / (places.length - 1)) * 2 - 1) * 0.4;
		return ball(x, y, size * share, size * share * 0.9, "wwW");
	});
}

/** A light line that runs over the water. */
function ripple(places: ReadonlyArray<Point>, key = "a"): Shape {
	return limb(curve(places), 0.8, 0.4, key);
}

/** The swirl it stands on, one with its body: a skirt of water that opens to the floor and trails a thin curl. */
function skirtOf([x, floor]: Point, wide: number, turn: number): Shape[] {
	let rise = turn % 2 === 0 ? 1.6 : 0;
	let side = turn % 2 === 0 ? 1 : -1;
	return [
		limb(
			curve([
				[x + side * wide * 0.6, floor - 2.4],
				[x + side * (wide + 2), floor - 2.6],
				[x + side * (wide + 4), floor - 6 - rise],
			]),
			2.6,
			0.4,
			"ab",
		),
		ball(x, floor - 11, wide * 0.68, 6, "bc"),
		ball(x, floor - 7.4, wide * 0.82, 5, "bc"),
		ball(x, floor - 4.2, wide, 4.4, "bc"),
	];
}

/** The bands that go around the skirt and turn with each frame. */
function drawBands(figure: Figure, [x, floor]: Point, wide: number, turn: number): void {
	let slide = turn % 2 === 0 ? 1.6 : -1.6;
	let band = (from: number, to: number, down: number): Point[] =>
		curve([
			[x + from * wide, floor - down - 2],
			[x + ((from + to) / 2) * wide + slide, floor - down + 1],
			[x + to * wide, floor - down],
		]);
	figure.mark(
		limb(band(-0.7, 0.8, 8), 0.8, 0.5, "c"),
		limb(band(-0.9, 0.5, 4), 1, 0.4, "w"),
		limb(band(-0.2, 0.95, 2.4), 0.8, 0.4, "a"),
		limb(band(-0.5, 0.3, 11), 0.8, 0.4, "a"),
	);
}

/** What is left of it: a puddle with a little foam, that still ripples. */
function drawPuddle(figure: Figure, x: number, floor: number): Figure {
	figure.draw(
		ball(x, floor - 2.4, 17, 4, "bc"),
		ball(x - 12, floor - 1, 6, 2.4, "bc"),
		ball(x + 13, floor - 3, 5, 2.4, "bc"),
	);
	figure.mark(
		ripple([
			[x - 9, floor - 3],
			[x - 2, floor - 4.6],
			[x + 6, floor - 3],
		]),
		ripple([
			[x - 4, floor - 1.4],
			[x + 3, floor - 0.8],
			[x + 10, floor - 2],
		]),
		...foam(
			[
				[x - 14, floor - 2],
				[x - 12, floor - 2.6],
				[x - 10, floor - 1.6],
			],
			1.5,
		),
	);
	figure.draw(ball(x + 9, floor - 9, 1.3, 1.6, "ab"));
	return figure;
}

/** Where a hand is from its shoulder: back and wide as it swells, and first of all as it breaks. */
function handFor(moment: Moment, side: number): Point {
	let { isHurt, thrust, view } = moment;
	let isSide = view === "side";
	if (isHurt || thrust === 0) {
		let [across, down] = handOf(moment, side);
		return isSide ? [across + 1, down + 3] : [across + side * 2, down + 3];
	}
	if (thrust < 0) return isSide ? [thrust * 12 + side * 2, thrust * 6] : [side * 8, thrust * 13];
	if (isSide) return [thrust * 15, 1 + side * 3 + thrust * 3];
	return view === "up" ? [side * 5, thrust * -15] : [side * -3, thrust * 15];
}

/** An arm of water that gathers in its forearm and ends in a small wave with foam on its knuckles. */
function drawArm(figure: Figure, from: Point, [dx, dy]: Point, bend: number): void {
	let long = Math.hypot(dx, dy) || 1;
	let [ahead, aside]: [Point, Point] = [
		[dx / long, dy / long],
		[-dy / long, dx / long],
	];
	let to: Point = [from[0] + dx, from[1] + dy];
	let elbow: Point = [from[0] + dx * 0.45 + bend, from[1] + dy * 0.45];
	let wrist: Point = [from[0] + dx * 0.85 + bend * 0.4, from[1] + dy * 0.85];
	figure.draw(shaped([from, elbow, wrist, to], [4.2, 2.4, 3.8, 5], "abc"));
	let knuckle = (across: number): Point => [
		to[0] + ahead[0] * 3.6 + aside[0] * across,
		to[1] + ahead[1] * 3.6 + aside[1] * across,
	];
	figure.mark(...foam([knuckle(-2.6), knuckle(0), knuckle(2.6)], 1.5));
	figure.mark(ripple([from, elbow, wrist]));
}

/** Its body from the front or behind: a wave that opens from its swirl to its shoulders. */
function drawFacing(
	figure: Figure,
	[x, y]: Point,
	floor: number,
	skirt: Shape[],
	moment: Moment,
): void {
	let { frame, view } = moment;
	let swell = 1 + Math.max(0, -moment.thrust) * 0.14;
	let turn = frame % 2 === 0 ? 1 : -1;
	figure.draw(
		...skirt,
		shaped(
			[
				[x, floor - 11],
				[x + turn * 0.8, floor - 13],
				[x, y + 3],
			],
			[10.4, 10.4, 11.6 * swell],
			"abc",
		),
		ball(x - 8 * swell, y - 3, 6 * swell, 5.6 * swell, "abc"),
		ball(x + 8 * swell, y - 3, 6 * swell, 5.6 * swell, "bc"),
	);
	figure.mark(
		ripple([
			[x - 9, y + 7],
			[x - 3, y + 11],
			[x + 6, y + 8],
		]),
	);
	if (view === "up")
		figure.mark(
			ripple([
				[x - 11, y - 1],
				[x - 3, y + 4],
				[x + 10, y + 1.4],
			]),
			ripple(
				[
					[x - 10, y + 2.4],
					[x - 1, y + 7],
					[x + 10, y + 4.6],
				],
				"c",
			),
		);
	else drawHollow(figure, [x, y + 2.6], 3.8, moment);
	for (let side of [-1, 1])
		figure.draw(
			...foam(
				[
					[x + side * 14 * swell, y - 4],
					[x + side * 11 * swell, y - 7.4 * swell],
					[x + side * 7 * swell, y - 8 * swell],
				],
				2.7,
			),
		);
}

/** Its body from the side: the back of the wave, bent the way it is about to break. */
function drawSide(
	figure: Figure,
	[x, y]: Point,
	[base, floor]: Point,
	skirt: Shape[],
	moment: Moment,
): void {
	let swell = 1 + Math.max(0, -moment.thrust) * 0.16;
	figure.draw(
		...skirt,
		shaped(
			curve([
				[base, floor - 11],
				[base - 3 + (x - base) * 0.3, floor - 14],
				[x - 1, y + 1],
			]),
			[9.4, 9, 8.6, 8.2, 8, 8.2, 8.6, 9 * swell, 9.4 * swell],
			"abc",
		),
	);
	figure.mark(
		ripple([
			[x - 6, y - 3],
			[x - 6, y + 5],
			[base - 5, floor - 9],
		]),
		ripple([
			[x - 2, y + 6],
			[base - 1, floor - 12],
			[base + 2, floor - 7],
		]),
	);
	drawHollow(figure, [x + 3.6, y + 2.4], 3, moment);
	figure.draw(
		...foam(
			[
				[x - 9 * swell, y - 2],
				[x - 8 * swell, y - 6],
				[x - 5, y - 8.4],
			],
			2.6,
		),
	);
}

/** The crest from its root to its tip, with foam along its outer edge. */
function curlOf(places: ReadonlyArray<Point>, from: number): { water: Shape; froth: Shape[] } {
	let joints = curve(places);
	let last = joints.length - 1;
	let radii = joints.map((_, index) => from * (1 - (index / last) ** 1.6 * 0.72));
	let froth = joints.flatMap(([x, y], index): Shape[] => {
		if (index < last * 0.4 || index % 2 === 1) return [];
		let [px, py] = joints[index - 1]!;
		let long = Math.hypot(x - px, y - py) || 1;
		let side = places.at(-1)![0] > places[0]![0] ? 1 : -1;
		let out = radii[index]! * 0.8;
		let at: Point = [x + ((y - py) / long) * out * side, y - ((x - px) / long) * out * side];
		return [ball(at[0], at[1], 2.6, 2.3, "wwW")];
	});
	return { water: shaped(joints, radii, "abc"), froth };
}

/** Its head from the side: the crest climbs over its back and curls ahead of its eyes. */
function drawCrestSide(figure: Figure, [x, y]: Point, tall: number, moment: Moment): void {
	let ahead = Math.max(0, moment.thrust) * 4;
	let { froth, water } = curlOf(
		[
			[x - 4, y + 2],
			[x - 5, y - tall * 0.6],
			[x + 1 + ahead * 0.6, y - tall - 1],
			[x + 8 + ahead, y - tall * 0.8],
			[x + 10 + ahead, y - tall * 0.3],
		],
		6.4,
	);
	figure.draw(ball(x + 0.6, y + 0.8, 6.6, 5.8, "abc"), water);
	figure.draw(...froth);
	figure.mark(
		ball(x + 3, y + 0.8, 4, 3.4, "c"),
		ripple([
			[x - 6, y + 3],
			[x - 7, y - 4],
			[x - 2, y - tall],
		]),
	);
	drawHorns(figure, [x + 1.4, y - 2.8], 6.4, "side");
	drawGaze(figure, [x + 2.6, y], moment);
}

/** Its head: the crest of the wave, that rises over its brow and curls to one side. */
function drawCrest(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isTired, thrust, view } = moment;
	let tall = choose(10, [isTired, 6], [thrust < 0, 10 - thrust * 3], [thrust > 0, 8]);
	if (view === "side") {
		drawCrestSide(figure, [x, y], tall, moment);
		return;
	}
	let way = view === "up" ? -1 : 1;
	let { froth, water } = curlOf(
		[
			[x - way * 2, y],
			[x - way * 3, y - tall * 0.6],
			[x + way * 2, y - tall - 1],
			[x + way * 9, y - tall * 0.9],
			[x + way * 11, y - tall * 0.5],
		],
		5.8,
	);
	figure.draw(water);
	figure.draw(...froth);
	drawHorns(figure, [x, y - 1.4], 6.4, view);
	figure.draw(ball(x, y + 0.4, 7.2, 6.2, "abc"));
	if (view === "up") {
		figure.mark(
			ripple([
				[x + 2, y - tall],
				[x + 2, y - 3],
				[x + 3, y + 4],
			]),
			ripple([
				[x - 2, y - tall + 2],
				[x - 3, y - 2],
				[x - 2, y + 5],
			]),
		);
		return;
	}
	figure.mark(ball(x, y + 1.6, 5.6, 3.6, "c"));
	figure.draw(
		...foam(
			[
				[x - 5.4, y - 2],
				[x - 2, y - 4],
				[x + 2, y - 4],
				[x + 5.4, y - 2],
			],
			2,
		),
	);
	drawGaze(figure, [x, y + 0.6], moment);
}

/** The foam that jumps where the wave breaks. */
function drawSplash(figure: Figure, x: number, floor: number, isSide: boolean): void {
	let from = isSide ? x + 14 : x - 12;
	figure.draw(
		...foam(
			[
				[from, floor - 1],
				[from + 4, floor - 2.4],
				[from + 8, floor - 1.4],
				[from + 12, floor - 2.4],
			],
			3,
		),
	);
	if (!isSide)
		figure.draw(
			...foam(
				[
					[x + 5, floor - 2],
					[x + 9, floor - 2.6],
					[x + 13, floor - 1],
				],
				3,
			),
		);
	figure.mark(pixels(["w...w", "..w.."], from + 3, floor - 9));
}

/** Draws it in a moment. */
function drawWave(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(56, 50);
	let [x, floor] = [28, 46];
	if (pose === "fall" && frame === 1) return drawPuddle(figure, x, floor);
	let isSide = view === "side";
	let blow = Math.max(0, thrust);
	let lean = isSide ? choose(blow * 8 + Math.min(0, thrust) * 5, [isHurt, -4]) : step * 0.8;
	let drop = choose(blow * 4, [thrust < 0 && !isHurt, thrust * 2], [isTired, 3]);
	let chest: Point = [x + lean, 26 + sink + drop];
	let base: Point = [x - (isSide ? Math.abs(step) * 2 : 0), floor];
	let wide = isHurt || isTired ? 15.5 : 17;
	let skirt = skirtOf(base, wide, frame + step);

	let arm = (side: number): void => {
		let from: Point = [chest[0] + (isSide ? side * 1.6 + 1 : side * 11), chest[1] - 2];
		drawArm(figure, from, handFor(moment, side), isSide ? -1.6 : side * 2.4);
	};
	let isBehind = view === "up";
	if (isSide) arm(-1);
	else if (isBehind) for (let side of [-1, 1]) arm(side);
	if (isSide) drawSide(figure, chest, base, skirt, moment);
	else drawFacing(figure, chest, floor, skirt, moment);
	drawBands(figure, base, wide, frame + step);
	let head: Point = [chest[0] + (isSide ? 4 : 0), chest[1] - 9.4 + (isTired ? 1.4 : 0)];
	figure.head([head[0], head[1] + 5], () => drawCrest(figure, head, moment));
	if (isSide) arm(1);
	else if (!isBehind) for (let side of [-1, 1]) arm(side);
	if (thrust === 1 && view !== "up") drawSplash(figure, x, floor, isSide);
	return figure;
}

/** The wild elemental of water. */
export const WILD_WATER: StyleCreature = {
	head: 43,
	drawing: {
		width: 56,
		height: 50,
		feet: [28, 46],
		shadow: 1.5,
		rest: null,
		draw: drawWave,
		palettes: coatsOf({
			...WILD_SIGN,
			a: "#58b8dc",
			b: "#2870ac",
			c: "#183c70",
			w: "#f4ffff",
			W: "#a4d0e0",
			x: "#ff5040",
		}),
	},
};
