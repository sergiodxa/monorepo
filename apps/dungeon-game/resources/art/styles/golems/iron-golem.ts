/**
 * The Iron Golem: a boiler on two short legs. Plates held by rivets, coals that glow behind the grille of its chest, a
 * head too small for its shoulders and two fists like anvils that go up and come down together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** A row of rivets from its left end, one pixel of light over one of shade for each. */
function rivets([x, y]: Point, count: number): Shape {
	return pixels(["a...".repeat(count), "o...".repeat(count)], Math.round(x), Math.round(y));
}

/** A straight band around a volume. */
function band(from: Point, to: Point, width: number, tones: string): Shape {
	return limb([from, to], width, width, tones);
}

/** Where a fist is from its shoulder, outwards and down. */
function fistOf({ isHurt, isTired, step, thrust, view }: Moment, side: number): Point {
	let isSide = view === "side";
	if (isHurt) return isSide ? [-2 + side, 13] : [8, 11];
	if (isTired) return isSide ? [6 + side * 2, 20] : [1, 19];
	if (thrust < 0) return isSide ? [2 + side * 2, -4 + thrust * 15] : [-4, -4 + thrust * 15];
	if (thrust === 0) return isSide ? [2 - step * side * 4, 17] : [4, 17 - step * side];
	let isLanded = thrust === 1;
	if (isSide) return isLanded ? [16 + side * 2, 19] : [16 + side * 2, 0];
	if (view === "up") return isLanded ? [-8, -9] : [-3, -16];
	return isLanded ? [-8, 22] : [-2, 6];
}

/** A fist: a block with a flat face and the horn of an anvil on its outer side. */
function drawFist(figure: Figure, [x, y]: Point, way: number): void {
	let place = ([across, down]: Point): Point => [x + across * way, y + down];
	figure.draw(
		flat(
			[
				[-7, -5],
				[6, -5],
				[11, -2.6],
				[6, 0.6],
				[5, 5],
				[-6, 5],
			].map(([across, down]) => place([across!, down!])),
			"b",
		),
		flat(
			[
				[x - 6.4, y + 1.6],
				[x + 6, y + 1.6],
				[x + 5, y + 5],
				[x - 5.6, y + 5],
			],
			"c",
		),
		band([x - 5.4, y - 4], [x + 5, y - 4], 1, "a"),
	);
	figure.mark(pixels(["o...o", "o...o", "o...o"], Math.round(x - 2), Math.round(y + 2)));
}

/** An arm: a thick upper pipe, a ring at the elbow and a forearm that widens to the fist. */
function drawArm(figure: Figure, from: Point, side: number, moment: Moment): void {
	let isSide = moment.view === "side";
	let way = isSide ? 1 : side;
	let [across, down] = fistOf(moment, side);
	let hand: Point = [from[0] + across * way, from[1] + down];
	let elbow: Point = [
		(from[0] + hand[0]) / 2 + (isSide ? -2 : way * 4),
		(from[1] + hand[1]) / 2 + (down < 0 ? 1 : -1),
	];
	figure.draw(shaped([from, elbow, hand], [4.4, 3, 4.8], "abc"));
	figure.draw(ball(elbow[0], elbow[1], 3.4, 3.4, "de"));
	drawFist(figure, hand, way);
}

/** The shoulder over an arm: a dome of plate as big as the head should have been. */
function drawShoulder(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y, 8, 7.2, "abc"));
	figure.mark(band([x - 6.4, y + 3.4], [x + 6.4, y + 3.4], 0.7, "o"), rivets([x - 4.6, y], 3));
}

/** A leg, short and as wide as a pillar, on a flat plate. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, isSide: boolean): void {
	let toe = isSide ? 2.4 : 0;
	figure.draw(shaped([hip, [x, y - 5]], [5, 4], "bc"));
	figure.draw(
		flat(
			[
				[x - 5, y - 5],
				[x + 4 + toe * 0.5, y - 5],
				[x + 6.4 + toe, y + 1],
				[x - 6.4, y + 1],
			],
			"b",
		),
		band([x - 4.4, y - 4.4], [x + 3 + toe * 0.5, y - 4.4], 0.8, "a"),
		flat(
			[
				[x - 6.4, y + 1],
				[x - 6, y - 1],
				[x + 6 + toe, y - 1],
				[x + 6.4 + toe, y + 1],
			],
			"c",
		),
	);
}

/** The coals behind the bars, which burn brighter as it gathers a blow and die down when it is spent. */
function drawGrille(figure: Figure, [x, y]: Point, half: number, moment: Moment): void {
	let { isTired, thrust } = moment;
	let isHot = thrust !== 0 && !moment.isHurt;
	let glow = choose(["R", "r"], [isTired, ["f", "R"]], [isHot, ["r", "y"]]);
	figure.draw(ball(x, y, half + 1.6, 6.4, "de"));
	figure.mark(
		ball(x, y, half, 5, glow[0]!),
		ball(x, y + 1.4, half * 0.66, 3, glow[1]!),
		...[-0.62, 0, 0.62].map((at) => band([x + at * half, y - 5], [x + at * half, y + 5], 0.6, "o")),
		band([x - half, y - 0.4], [x + half, y - 0.4], 0.6, "o"),
	);
}

/** The door of the boiler on its back, with the wheel that closes it. */
function drawDoor(figure: Figure, [x, y]: Point): void {
	figure.mark(
		ball(x, y, 8, 7.4, "o"),
		ball(x, y, 7, 6.4, "abc"),
		ball(x, y, 4.4, 4.2, "o"),
		ball(x, y, 3.8, 3.6, "de"),
		ball(x, y, 2.2, 2, "c"),
		band([x - 3, y], [x + 3, y], 0.6, "d"),
		band([x, y - 3], [x, y + 3], 0.6, "d"),
	);
}

/** The chest: a barrel of plates between two hoops. */
function drawBoiler(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let half = isSide ? 11 : 14;
	let barrel = (left: number, right: number, key: string): Shape =>
		flat(
			[
				[x + half * left * 0.8, y - 11],
				[x + half * right * 0.8, y - 11],
				[x + half * right, y - 6],
				[x + half * right, y + 4],
				[x + half * right * 0.76, y + 11],
				[x + half * left * 0.76, y + 11],
				[x + half * left, y + 4],
				[x + half * left, y - 6],
			],
			key,
		);
	figure.draw(barrel(-1, 1, "b"), barrel(-1, -0.56, "a"), barrel(0.48, 1, "c"));
	figure.mark(
		band([x - half + 0.6, y + 6], [x + half - 0.6, y + 6], 1.3, "de"),
		rivets([x - half * 0.6, y + 8], isSide ? 4 : 5),
	);
	if (moment.view === "up") drawDoor(figure, [x, y - 2]);
	else drawGrille(figure, [x + (isSide ? 5 : 0), y - 2.4], isSide ? 4.6 : 7, moment);
}

/** The pipe on its back, and the smoke that comes out in puffs as it works. */
function drawPipe(figure: Figure, [x, y]: Point, { frame, isTired, thrust }: Moment): void {
	figure.draw(
		band([x, y], [x, y - 9], 2.2, "bc"),
		band([x - 2, y - 10], [x + 2, y - 10], 1.4, "de"),
	);
	let size = choose(1.8, [isTired, 1.2], [thrust < 0, 3]);
	let rise = (frame % 2) * 1.6;
	figure.mark(
		ball(x - 1, y - 14 - rise, size, size * 0.9, "sS"),
		ball(x - 3 - rise, y - 17 - rise, size * 0.7, size * 0.6, "s"),
	);
}

/** The head: a cap of iron with a slot, deep between the shoulders. */
function drawHead(figure: Figure, [x, y]: Point, { isHurt, isTired, view }: Moment): void {
	let isSide = view === "side";
	figure.draw(
		ball(x, y, 5, 5.4, "abc"),
		flat(
			[
				[x - 5, y],
				[x + 5, y],
				[x + 4.6, y + 5],
				[x - 4.6, y + 5],
			],
			"b",
		),
		band([x - 5, y - 0.6], [x + 5 + (isSide ? 1 : 0), y - 0.6], 0.9, "de"),
	);
	if (view === "up") {
		figure.mark(
			band([x, y - 5], [x, y - 2], 0.6, "c"),
			band([x - 3.4, y + 3], [x + 3.4, y + 3], 0.7, "c"),
		);
		return;
	}
	let eye = isHurt || isTired ? "R" : "x";
	let slot = isSide ? ["ooooo", `oo${eye}${eye}o`] : ["ooooooo", `o${eye}${eye}o${eye}${eye}o`];
	figure.mark(pixels(slot, Math.round(x - (isSide ? 0 : 3.5)), Math.round(y + 0.8)));
}

/** Draws it in a moment. */
function drawIronGolem(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(66, 56);
	let isSide = view === "side";
	let lean = isSide ? choose(thrust * 3, [isHurt, -3]) : 0;
	let drop = choose(0, [thrust > 0, view === "up" ? -1 : 2], [isTired, 1]);
	let [x, y] = [33 + lean, 31 + sink + drop];
	let isAway = view === "up" && thrust > 0;
	let arm = (side: number): void => {
		let from: Point = [x + (isSide ? side * 2 : side * 16), y - 8];
		drawArm(figure, from, side, moment);
		drawShoulder(figure, from);
	};
	if (view !== "up") drawPipe(figure, [x + (isSide ? -8 : 9), y - 9], moment);
	if (isAway) for (let side of [-1, 1]) arm(side);
	if (isSide) arm(-1);
	for (let side of [-1, 1]) {
		let stride = step * side;
		let foot: Point = [
			33 + (isSide ? side * 3 + stride * 5 : side * 8),
			50 - Math.max(0, stride) * 2,
		];
		drawLeg(figure, [x + side * (isSide ? 2 : 7), y + 9], foot, isSide);
	}
	drawBoiler(figure, [x, y], moment);
	let head: Point = [x + (isSide ? 4 : 0), y - 15 + (isTired ? 2 : 0)];
	figure.head([head[0], head[1] + 6], () => drawHead(figure, head, moment));
	if (view === "up") drawPipe(figure, [x - 9, y - 8], moment);
	if (isSide) arm(1);
	else if (!isAway) for (let side of [-1, 1]) arm(side);
	return figure;
}

/** The Iron Golem. */
export const IRON_GOLEM: StyleCreature = {
	head: 40,
	drawing: {
		width: 66,
		height: 56,
		feet: [33, 50],
		shadow: 2.2,
		rest: "flat",
		draw: drawIronGolem,
		palettes: coatsOf(
			{
				a: "#a4a8b8",
				b: "#646880",
				c: "#3a3c54",
				d: "#c88858",
				e: "#8c5040",
				f: "#54302c",
				y: "#ffc850",
				r: "#f07828",
				R: "#a83c20",
				s: "#c8c4cc",
				S: "#8c8898",
				x: "#ffb040",
			},
			{
				rare: { y: "#ffffff", r: "#ffa8f0", R: "#c048a8" },
				"rare-strong": { y: "#ffffff", r: "#88f0ff", R: "#3088c0" },
			},
		),
	},
};
