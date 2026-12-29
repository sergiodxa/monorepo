/**
 * The Crystal Golem: thin and tall, made of cut stones that hardly touch, with a cluster on each shoulder and a light in
 * its chest. All of it lights up before it throws its arms ahead, and it falls to pieces when it is beaten.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { choose, Figure, flat, limb, pixels } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** A cut stone from its foot to its point, widest near its foot, with its bright face to the upper left. */
function shard(from: Point, to: Point, wide: number, tones: string): Shape[] {
	let [dx, dy] = [to[0] - from[0], to[1] - from[1]];
	let long = Math.hypot(dx, dy) || 1;
	let way = dx - dy > 0 ? 1 : -1;
	let [nx, ny] = [(dy / long) * way, (-dx / long) * way];
	let at = (along: number, across: number): Point => [
		from[0] + dx * along + nx * across * wide,
		from[1] + dy * along + ny * across * wide,
	];
	return [
		flat([at(0, 0.6), at(0.34, 1), at(1, 0), at(0.34, -1), at(0, -0.6)], tones[1]!),
		flat([at(0, 0.6), at(0.34, 1), at(1, 0), at(0.34, 0.24), at(0, 0.1)], tones[0]!),
		flat([at(0, -0.24), at(0.34, -0.34), at(1, 0), at(0.34, -1), at(0, -0.6)], tones[2]!),
	];
}

/** Whether its stones are lit: from the moment it gathers its blow until it lands. */
function isLit({ isHurt, thrust }: Moment): boolean {
	return thrust !== 0 && !isHurt;
}

/** The stones of a shoulder, which point up and outwards. */
function drawCluster(figure: Figure, [x, y]: Point, way: number, moment: Moment): void {
	let isBright = isLit(moment) && moment.thrust < 0;
	let tones = isBright ? "wdd" : "def";
	let grown = isBright ? 1.18 : 1;
	for (let [across, up, wide] of [
		[8, 6, 2.4],
		[-1.6, 9.4, 2.4],
		[3.6, 12.6, 3],
	] as const)
		figure.draw(
			...shard(
				[x + way * across * 0.2, y + 1],
				[x + way * across * grown, y - up * grown],
				wide,
				tones,
			),
		);
}

/** Where a hand is from its shoulder, outwards and down. */
function handOf({ isHurt, isTired, step, thrust, view }: Moment, side: number): Point {
	let isSide = view === "side";
	if (isHurt) return isSide ? [2 + side * 5, 9] : [10, 8];
	if (isTired) return isSide ? [3 + side * 2, 18] : [1, 18];
	if (thrust < 0) return isSide ? [side * 11 - 2, -2 + thrust * 4] : [14, -1 + thrust * 5];
	if (thrust === 0) return isSide ? [3 - step * side * 4, 15] : [5, 15 - step * side];
	let isLanded = thrust === 1;
	if (isSide) return isLanded ? [18, 1 + side * 2] : [13, -3 + side * 2];
	if (view === "up") return isLanded ? [-1, -20] : [5, -14];
	return isLanded ? [-4, 17] : [4, 10];
}

/** An arm of two stones and three splinters for fingers. */
function drawArm(figure: Figure, from: Point, side: number, moment: Moment): void {
	let isSide = moment.view === "side";
	let way = isSide ? 1 : side;
	let [across, down] = handOf(moment, side);
	let hand: Point = [from[0] + across * way, from[1] + down];
	let elbow: Point = [
		(from[0] + hand[0]) / 2 + (isSide ? -1.4 : way * 2.6),
		(from[1] + hand[1]) / 2 + (down < 0 ? 1.6 : 0),
	];
	let long = Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1]) || 1;
	let [dx, dy] = [(hand[0] - elbow[0]) / long, (hand[1] - elbow[1]) / long];
	figure.draw(...shard(from, [elbow[0] + dx, elbow[1] + dy], 2.6, "abc"));
	let fingers = [-1, 1, 0].flatMap((spread) =>
		shard(
			[hand[0] - dx, hand[1] - dy],
			[hand[0] + dx * 5.4 - dy * spread * 3.4, hand[1] + dy * 5.4 + dx * spread * 3.4],
			1.3,
			"def",
		),
	);
	figure.draw(...fingers);
	figure.draw(...shard(elbow, [hand[0] + dx * 1.6, hand[1] + dy * 1.6], 3.5, "pab"));
}

/** A leg of two stones, the lower one standing on its point. */
function drawLeg(figure: Figure, hip: Point, foot: Point, isSide: boolean): void {
	let knee: Point = [(hip[0] + foot[0]) / 2 + (isSide ? 1.4 : 0), (hip[1] + foot[1]) / 2 - 1];
	figure.draw(...shard(hip, [knee[0], knee[1] + 2], 2.8, "abc"));
	figure.draw(...shard([knee[0], knee[1] - 1], [foot[0], foot[1] + 1.4], 3.2, "def"));
}

/** The light in its chest, with rays as it gathers. */
function drawCore(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust } = moment;
	let size = choose(2.4, [isHurt || isTired, 1.6], [thrust < 0, 3.6], [thrust > 0, 2.8]);
	let diamond = (half: number, key: string): Shape =>
		flat(
			[
				[x, y - half * 1.3],
				[x + half, y],
				[x, y + half * 1.3],
				[x - half, y],
			],
			key,
		);
	figure.mark(diamond(size + 1.6, "y"), diamond(size, "w"));
	if (thrust >= 0 || isHurt || moment.view === "side") return;
	for (let [dx, dy] of [
		[-7, 0],
		[7, 0],
		[0, -8],
		[0, 8],
	] as const)
		figure.mark(
			limb(
				[
					[x, y],
					[x + dx, y + dy],
				],
				1,
				0.4,
				"y",
			),
		);
	figure.mark(diamond(size, "w"));
}

/** The chest: a stone cut like a kite, over the small one of its waist. */
function drawChest(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let half = isSide ? 6.4 : 9.4;
	figure.draw(...shard([x, y + 8], [x, y + 17], 4.2, "abc"));
	figure.draw(
		flat(
			[
				[x - half, y - 4],
				[x - half * 0.4, y - 8],
				[x + half * 0.4, y - 8],
				[x + half, y - 4],
				[x + half * 0.5, y + 6],
				[x, y + 11],
				[x - half * 0.5, y + 6],
			],
			"b",
		),
		flat(
			[
				[x - half, y - 4],
				[x - half * 0.4, y - 8],
				[x + half * 0.4, y - 8],
				[x - half * 0.2, y - 2],
			],
			"p",
		),
		flat(
			[
				[x - half, y - 4],
				[x - half * 0.2, y - 2],
				[x, y + 11],
				[x - half * 0.5, y + 6],
			],
			"a",
		),
		flat(
			[
				[x + half, y - 4],
				[x + half * 0.5, y + 6],
				[x, y + 11],
				[x + half * 0.3, y - 1],
			],
			"c",
		),
	);
	if (moment.view !== "up") {
		drawCore(figure, [x + (isSide ? 2.4 : 0), y - 0.6], moment);
		return;
	}
	let spine = isLit(moment) ? "w" : "d";
	figure.draw(
		...[-4, 1.4, 6].flatMap((down) => shard([x, y + down + 2], [x, y + down - 4], 2, `${spine}ef`)),
	);
}

/** The head: a stone with six sides, a point that rises from it and a band where its eyes shine. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, view } = moment;
	let front = view === "side" ? 1.4 : 0;
	figure.draw(...shard([x - front * 2, y - 3], [x - front * 4, y - 11], 2.4, "def"));
	figure.draw(
		flat(
			[
				[x - 5.6, y - 3],
				[x, y - 6],
				[x + 5.6, y - 3],
				[x + 5 + front, y + 3],
				[x + front, y + 7],
				[x - 5, y + 3],
			],
			"b",
		),
		flat(
			[
				[x - 5.6, y - 3],
				[x, y - 6],
				[x + 5.6, y - 3],
				[x, y - 1],
			],
			"p",
		),
		flat(
			[
				[x + 5.6, y - 3],
				[x + 5 + front, y + 3],
				[x + front, y + 7],
				[x + 2, y],
			],
			"c",
		),
	);
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x, y - 1],
					[x, y + 6],
				],
				0.6,
				0.6,
				"a",
			),
		);
		return;
	}
	drawEyes(figure, [x + front, y - 0.6], moment, ["oo..", "oxoo", ".oxx"], 0.8);
	if (isHurt || isTired) return;
	figure.mark(pixels(["cc"], Math.round(x - 1 + front * 1.6), Math.round(y + 4)));
}

/** What is left of it: a heap of stones around the head, whose light has gone out. */
function drawPieces(moment: Moment): Figure {
	let figure = new Figure(58, 56);
	let way = moment.view === "up" ? -1 : 1;
	let piece = (at: number, down: number, to: Point, wide: number, tones: string): void => {
		figure.draw(
			...shard(
				[29 + at * way, 50 + down],
				[29 + (at + to[0]) * way, 50 + down + to[1]],
				wide,
				tones,
			),
		);
	};
	piece(-6, -2, [-5, -11], 3.2, "def");
	piece(7, -2, [6, -9], 3, "def");
	piece(0, -1, [1, -14], 4, "abc");
	piece(-9, 0, [-11, -3], 3, "pab");
	piece(10, 0, [11, -2], 3, "abc");
	let head: Point = [29 - way * 2, 45];
	figure.head([head[0], 50], () => drawHead(figure, head, moment));
	piece(5, 1, [9, -4], 2.4, "pab");
	piece(-8, 1.6, [-6, -4], 2, "def");
	return figure;
}

/** Draws it in a moment. */
function drawCrystalGolem(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	if (pose === "fall" && frame === 1) return drawPieces(moment);
	let figure = new Figure(58, 56);
	let isSide = view === "side";
	let lean = isSide ? choose(thrust * 3, [isHurt, -3]) : 0;
	let [x, y] = [29 + lean, 27 + sink + (thrust > 0 && view === "down" ? 2 : 0)];
	let isAway = view === "up" && thrust > 0;
	let shoulderAt = (side: number): Point => [x + side * (isSide ? 1.6 : 9), y - 4];
	let drawSide = (side: number): void => {
		let from = shoulderAt(side);
		drawArm(figure, from, side, moment);
		drawCluster(figure, [from[0], from[1] - 0.6], isSide ? -0.7 : side, moment);
	};
	if (isAway) for (let side of [-1, 1]) drawSide(side);
	if (isSide) drawSide(-1);
	for (let side of [-1, 1]) {
		let stride = step * side;
		drawLeg(
			figure,
			[x + side * (isSide ? 1.4 : 4), y + 9],
			[29 + (isSide ? side * 2 + stride * 5 : side * 6), 50 - Math.max(0, stride) * 2],
			isSide,
		);
	}
	drawChest(figure, [x, y], moment);
	if (!isSide && !isAway) for (let side of [-1, 1]) drawSide(side);
	let head: Point = [x + (isSide ? 2.4 : 0), y - 14 + (isTired ? 3 : 0)];
	figure.head([head[0], head[1] + 6], () => drawHead(figure, head, moment));
	if (isSide) drawSide(1);
	return figure;
}

/** The Crystal Golem. */
export const CRYSTAL_GOLEM: StyleCreature = {
	head: 46,
	drawing: {
		width: 58,
		height: 56,
		feet: [29, 50],
		shadow: 1.3,
		rest: null,
		draw: drawCrystalGolem,
		palettes: coatsOf(
			{
				a: "#e0a0f4",
				b: "#a460d8",
				c: "#5c3498",
				d: "#a0fff0",
				e: "#40c8c0",
				f: "#1c7888",
				p: "#ffc4e4",
				y: "#ff88c8",
				x: "#fff8a0",
			},
			{
				strong: { p: "#d0dcf8" },
				rare: { p: "#ffffff" },
				"rare-strong": { p: "#ffffff" },
			},
		),
	},
};
