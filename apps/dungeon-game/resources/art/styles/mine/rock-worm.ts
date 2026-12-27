/**
 * The Rock Worm: rings of plates and splinters over a body that glows like embers, and jaws that open as a star
 * around a throat full of teeth. It is seen only from the hole it came out of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, reach } from "../../creatures/figure";

/** The hole it comes out of, with the slabs it lifted around it. */
function drawHole(figure: Figure, [x, y]: Point): void {
	for (let [across, down, lean] of [
		[-13, -1, -3],
		[-6, -5, -2],
		[7, -5, 2],
		[13, -1, 3],
	] as const)
		figure.draw(
			flat(
				[
					[x + across - 4, y + down + 2],
					[x + across + lean - 2, y + down - 4],
					[x + across + lean + 3, y + down - 3],
					[x + across + 4, y + down + 2],
				],
				"h",
			),
		);
	figure.mark(ball(x, y, 13, 4.6, "H"), ball(x, y, 11, 3.6, "o"));
}

/** The stones before its foot, which hide where it ends. */
function drawRim(figure: Figure, [x, y]: Point): void {
	for (let [across, size] of [
		[-10, 2.6],
		[-4.6, 2.2],
		[0.6, 2.8],
		[6, 2.2],
		[10.6, 2.6],
	] as const)
		figure.draw(ball(x + across, y + 3.4 - Math.abs(across) * 0.12, size, size * 0.8, "hH"));
}

/** A splinter of stone from its root to its tip, with its far half in shade. */
function drawShard(figure: Figure, root: Point, angle: number, long: number, wide: number): void {
	let [left, right] = [reach(root, angle - 90, wide), reach(root, angle + 90, wide)];
	let tip = reach(root, angle, long);
	figure.draw(flat([left, tip, right], "b"), flat([left, tip, root], "a"));
}

/** The side its body bends to, in degrees from the top, where a piece of it starts. */
function angleOf([x, y]: Point, [toX, toY]: Point): number {
	return (Math.atan2(toY - y, toX - x) * 180) / Math.PI + 90;
}

/** A ring of its body: the soft flesh, the plate over its back, and the shards over the floor on its sides. */
function drawRing(figure: Figure, at: Point, angle: number, wide: number, { view }: Moment): void {
	let left = reach(at, angle - 90, wide);
	let right = reach(at, angle + 90, wide);
	let long = wide * 0.75 + 4.5;
	let isClear = ([, y]: Point): boolean => y < 42;
	if (isClear(reach(left, angle - 62, long)))
		drawShard(figure, reach(left, angle + 90, 1.5), angle - 62, long, 2.8);
	if (view !== "side" && isClear(reach(right, angle + 62, long)))
		drawShard(figure, reach(right, angle - 90, 1.5), angle + 62, long, 2.8);
	figure.draw(limb([reach(left, angle + 90, 2), reach(right, angle - 90, 2)], 3.4, 3.4, "def"));
	let end = view === "side" ? reach(at, angle + 90, wide * 0.1) : right;
	let [low, high] = [angle + 180, angle];
	if (view === "down") {
		for (let [side, root] of [
			[1, left],
			[-1, right],
		] as const)
			figure.draw(
				flat(
					[
						reach(root, low, 3.4),
						reach(root, high, 3),
						reach(reach(root, angle + 90 * side, wide * 0.7), low, 0.6),
					],
					side > 0 ? "b" : "c",
				),
			);
		return;
	}
	let middle: Point = [(left[0] + end[0]) / 2, (left[1] + end[1]) / 2];
	figure.draw(
		flat(
			[reach(left, low, 3), reach(left, high, 3), reach(middle, high, 5), reach(middle, low, 1)],
			"b",
		),
		flat(
			[reach(end, low, 3), reach(end, high, 3), reach(middle, high, 5), reach(middle, low, 1)],
			"c",
		),
	);
}

/** The jaws, that open like a star of splinters around its throat; from behind they hide it. */
function drawJaws(figure: Figure, at: Point, { isHurt, view }: Moment, open: number): void {
	let isSide = view === "side";
	let angles = isSide ? [-38, 12, 168, 122] : [-52, 52, 0, -128, 128];
	let long = 8.5 + open * 3;
	for (let angle of angles) {
		drawShard(figure, reach(at, angle, 3), angle, long, 3.4);
	}
	if (view === "up") {
		for (let [index, angle] of [-52, 52, 180].entries())
			figure.draw(
				flat(
					[reach(at, angle - 60, 4), reach(at, angle, 6), reach(at, angle + 60, 4), at],
					"abc"[index]!,
				),
			);
		return;
	}
	let throat: Point = isSide ? [at[0] + 3, at[1]] : at;
	let [wide, tall] = isSide ? [2.6 + open, 4 + open] : [4 + open, 4 + open];
	figure.draw(ball(...throat, wide + 1, tall + 1, "de"));
	figure.mark(ball(...throat, wide, tall, "o"));
	if (isHurt) return;
	figure.mark(
		...[0, 60, 120, 180, 240, 300].map((angle): Shape => {
			let [x, y] = reach([0, 0], angle, 1);
			let place = (share: number): Point => [
				throat[0] + x * wide * share,
				throat[1] + y * tall * share,
			];
			return limb([place(1), place(0.55)], 0.8, 0.2, "w");
		}),
	);
}

/** Draws it in a moment: it sways out of its hole, rears back, and falls forward with its jaws open. */
function drawWorm(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(56, 52);
	let foot: Point = [28, 43];
	drawHole(figure, foot);
	let isDown = pose === "fall" && frame === 1;
	let gather = Math.max(0, -thrust);
	let lunge = Math.max(0, thrust);
	let isSide = view === "side";
	let sway = 4 + step * 2 + (frame % 2);
	let tall = choose(24 - sink + gather * 3 - lunge * 6, [isDown, 7], [isTired, 14 - sink]);
	let lean = choose(sway, [isDown, 15], [isTired, 11], [isSide, 6 - gather * 9 + lunge * 7]);
	let down = view === "up" ? -lunge * 2 : lunge * 5;
	let head: Point = [foot[0] + lean, foot[1] - tall + down];
	let middle: Point = [foot[0] - 5 - lean * 0.2, foot[1] - Math.max(8, tall * 0.55)];
	let spine = curve([[foot[0], foot[1] - 1], middle, head]);
	figure.draw(limb(spine, 7, 4, "def"));
	let rings = [6, 4, 2, 0].map((index) => ({ index, at: spine[index]! }));
	for (let { at, index } of rings)
		drawRing(figure, at, angleOf(at, spine[index + 1]!), 8.4 - index * 0.55, moment);
	drawRim(figure, foot);
	figure.head(middle, () =>
		drawJaws(figure, head, moment, isHurt ? 0 : 0.3 + gather * 0.6 + lunge * 0.7),
	);
	return figure;
}

/** The Rock Worm. */
export const ROCK_WORM: StyleCreature = {
	head: 34,
	drawing: {
		width: 56,
		height: 52,
		feet: [28, 44],
		shadow: 0,
		rest: null,
		draw: drawWorm,
		palettes: coatsOf({
			a: "#d8b89c",
			b: "#987460",
			c: "#5c4444",
			d: "#ffd07c",
			e: "#c87c38",
			f: "#743c30",
			h: "#a88870",
			H: "#5c4844",
		}),
	},
};
