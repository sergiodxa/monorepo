/**
 * The Ghost Knight: an old guard who still keeps his post. An open helmet with a tall plume over white hair and a
 * white moustache, a breastplate, and a torn cape where his legs were. He salutes with his sword before he uses it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import {
	ball,
	choose,
	Figure,
	flat,
	limb,
	pixels,
	reach,
	rod,
	shaped,
} from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** Where a hand is from its shoulder, outwards and down, and the angle of what it holds. */
interface Grip {
	at: Point;
	angle: number;
}

/** The hand with the sword: at rest its point is on the floor, and a salute comes before the blow. */
function swordGrip({ isHurt, isTired, step, thrust, view }: Moment): Grip {
	let isSide = view === "side";
	if (isHurt) return { at: isSide ? [2, 4] : [8, 2], angle: isSide ? 20 : 60 };
	if (isTired) return { at: isSide ? [8, 6] : [5, 8], angle: isSide ? 150 : 150 };
	if (thrust < -0.8) return { at: isSide ? [-4, -9] : [2, -11], angle: isSide ? -20 : 14 };
	if (thrust < 0) return { at: isSide ? [8, -1] : [-5, 1], angle: 0 };
	if (thrust === 0)
		return { at: isSide ? [8 - step, 3] : [7, 4 - step], angle: isSide ? 176 : 172 };
	let isLanded = thrust === 1;
	if (isSide) return isLanded ? { at: [10, 3], angle: 98 } : { at: [8, -4], angle: 44 };
	if (view === "up") return isLanded ? { at: [4, -12], angle: -46 } : { at: [8, -4], angle: 50 };
	return isLanded ? { at: [-3, 7], angle: 208 } : { at: [8, 2], angle: 104 };
}

/** The other hand, closed over his heart at rest and out for balance as he cuts. */
function restAt({ isHurt, isTired, step, thrust, view }: Moment): Point {
	let isSide = view === "side";
	return choose<Point>(
		isSide ? [3 + step, 7] : [3, 8 + step],
		[isHurt, isSide ? [-2, 5] : [7, 3]],
		[isTired, isSide ? [4, 9] : [2, 9]],
		[thrust < 0, isSide ? [4, 6] : [-1, 5]],
		[thrust > 0, isSide ? [-6, 4] : [8, 3]],
	);
}

/** The sword: a long blade with a line down its middle, and a guard whose ends turn up. */
function drawBlade(figure: Figure, hand: Point, angle: number): void {
	let at = (along: number, across: number): Point =>
		reach(reach(hand, angle, along), angle + 90, across);
	figure.draw(
		flat([at(2, -1.5), at(18, -1.3), at(21.4, 0), at(18, 1.3), at(2, 1.5)], "n"),
		flat([at(2, 0.2), at(21.4, 0), at(18, 1.3), at(2, 1.5)], "m"),
	);
	figure.draw(
		rod(hand, angle, -2.4, 1.4, 0.9, "k"),
		limb([at(3.4, -4), at(2, -2), at(2, 2), at(3.4, 4)], 0.9, 0.9, "yY"),
		ball(...at(-3.4, 0), 1.3, 1.3, "y"),
	);
}

/** An arm in armor: a sleeve, a plate on the forearm and a glove. */
function drawArm(figure: Figure, from: Point, hand: Point, [bendX, bendY]: Point): void {
	let elbow: Point = [(from[0] + hand[0]) / 2 + bendX, (from[1] + hand[1]) / 2 + bendY];
	let low: Point = [elbow[0] + (hand[0] - elbow[0]) * 0.5, elbow[1] + (hand[1] - elbow[1]) * 0.5];
	figure.draw(
		shaped([from, elbow], [2.3, 1.5], "gG"),
		shaped([elbow, low, hand], [1.6, 2.4, 1.6], "abc"),
		ball(hand[0], hand[1], 2.1, 2, "ab"),
	);
}

/** Where the cape ends, in long rags that thin out over the floor. */
function ragsOf(x: number, y: number, { frame, step, view }: Moment): Point[] {
	let wave = (frame % 2 === 0 ? 1.2 : -1.2) + step;
	let drift = view === "side" ? -7 : 0;
	return [
		[7, 10],
		[8.4, 15],
		[4, 13.4],
		[4.6, 19],
		[1, 15.6],
		[-1.4, 22.6],
		[-3.6, 14],
		[-8, 17],
	].map(([across, down], index): Point => [
		x + across! + drift * (down! / 18) + (index % 2 === 0 ? 0 : wave),
		y + down!,
	]);
}

/** The cape: it comes from his shoulders, closes under his belt and is all there is of him below. */
function drawCape(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	let isSide = view === "side";
	let rags = ragsOf(x, y, moment);
	let [left, right] = isSide ? [-7, 3.6] : [-8, 8];
	let top = view === "up" ? -6 : 0;
	figure.draw(
		flat(
			[
				[x + left * 0.7, y + top],
				[x + right * 0.7, y + top],
				[x + right, y + 6],
				...rags,
				[x + left, y + 6],
			],
			"e",
		),
		flat(
			[
				[x + right * 0.1, y + top],
				[x + right * 0.7, y + top],
				[x + right, y + 6],
				...rags.slice(0, 4),
			],
			"f",
		),
	);
	figure.mark(
		limb([[x + left * 0.5, y + top + 2], [x + left * 0.7, y + 8], rags[5]!], 1, 0.6, "d"),
		limb([[x + right * 0.3, y + top + 4], rags[3]!], 0.6, 0.6, "f"),
	);
	if (view === "up")
		figure.mark(
			pixels(["y.y.y", "yyyyy", ".yfy.", ".yyy.", "yyyyy"], Math.round(x - 2.5), Math.round(y - 1)),
			pixels(["ff", "f."], Math.round(x - 6), Math.round(y + 9)),
		);
}

/** The breastplate over his chest, with its ridge and the belt under it. */
function drawPlate(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let isSide = view === "side";
	let half = isSide ? 5 : 6.6;
	figure.draw(ball(x, y - 0.6, half, 6.2, "abc"));
	if (view === "up") return;
	let ridge = x + (isSide ? 2.4 : 0);
	figure.mark(
		limb(
			[
				[ridge, y - 5],
				[ridge + (isSide ? 0.6 : 0), y + 2],
			],
			0.6,
			0.6,
			"c",
		),
		limb(
			[
				[ridge - 1, y - 4],
				[ridge - 1, y],
			],
			0.5,
			0.5,
			"g",
		),
		limb(
			[
				[x - half + 1, y + 3.6],
				[x + half - 1, y + 3.6],
			],
			1.1,
			1.1,
			"f",
		),
		pixels(["yy", "yy"], Math.round(ridge - 1), Math.round(y + 3)),
	);
}

/** A plate over a shoulder. */
function drawPauldron(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y + 1.6, 3.4, 2.6, "bc"), ball(x, y, 3.8, 3, "abc"));
}

/** The plume: feathers that stand on the helmet and fall behind it. */
function drawPlume(figure: Figure, [x, y]: Point, { frame, step, view }: Moment): void {
	let sway = (frame % 2) * 0.9 + step * 0.6;
	let isSide = view === "side";
	let [out, fall] = isSide ? [-9, 3] : [0, -4];
	if (!isSide) {
		let side = view === "down" ? 1 : -1;
		figure.draw(
			shaped(
				[
					[x, y - 5],
					[x + side * 0.6, y - 11],
					[x + side * (4.4 + sway), y - 13],
					[x + side * (7 + sway), y - 9],
				],
				[1.6, 2.8, 2.8, 0.9],
				"def",
			),
		);
		return;
	}
	figure.draw(
		shaped(
			[
				[x + 1, y - 5.6],
				[x - 1, y - 10.4],
				[x - 6, y - 11],
				[x + out - sway, y - 5],
				[x + out - 1 - sway, y + fall],
			],
			[1.6, 2.8, 3, 2.6, 0.8],
			"def",
		),
	);
}

/** His face: kind heavy brows, a thick moustache and the white hair that comes out of the helmet. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let front = isSide ? 1.6 : 0;
	figure.draw(ball(x + front * 0.4, y + 1, 5.6, 5.6, "sS"));
	drawEyes(figure, [x + front, y - 1.4], moment, ["ggg", ".oo", ".xo"], 0.8);
	figure.draw(
		...(isSide ? [1.6] : [-1, 1]).map((side) =>
			limb(
				isSide
					? [
							[x + 5.4, y + 3.4],
							[x + 1.8, y + 6],
						]
					: [
							[x, y + 4],
							[x + side * 3.6, y + 6],
						],
				1.4,
				0.9,
				"gG",
			),
		),
	);
}

/** The helmet, open over his face, with a plate that comes down over each cheek and hair under its back edge. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	let isSide = view === "side";
	drawPlume(figure, [x, y], moment);
	for (let side of isSide ? [-0.7] : [-1, 1])
		figure.draw(
			shaped(
				[
					[x + side * 5, y + 1],
					[x + side * 6, y + 6],
					[x + side * 5.4, y + 8.4],
				],
				[2, 2, 0.9],
				"gG",
			),
		);
	if (view === "up") {
		figure.draw(ball(x, y + 3.4, 5.6, 4.6, "gG"));
		figure.draw(ball(x, y - 0.6, 6.8, 6.4, "abc"));
		figure.mark(
			limb(
				[
					[x, y - 6],
					[x, y + 4],
				],
				0.7,
				0.7,
				"y",
			),
			limb(
				[
					[x - 6, y + 3],
					[x, y + 4.4],
					[x + 6, y + 3],
				],
				0.7,
				0.7,
				"c",
			),
		);
		return;
	}
	drawFace(figure, [x, y], moment);
	figure.draw(
		ball(x, y - 4.4, 6.8, 4.4, "abc"),
		limb(
			[
				[x - 6.4, y - 2.6],
				[x, y - 3.6],
				[x + 6.4 + (isSide ? 1 : 0), y - 2.6],
			],
			1.1,
			1.1,
			"yY",
		),
	);
	for (let side of isSide ? [-0.5] : [-1, 1])
		figure.draw(
			shaped(
				[
					[x + side * 5.8, y - 1],
					[x + side * 5.4, y + 3.4],
				],
				[1.2, 0.9],
				"bc",
			),
		);
	figure.mark(
		limb(
			[
				[x + (isSide ? 1 : 0), y - 8.2],
				[x + (isSide ? 3 : 0), y - 4.4],
			],
			0.6,
			0.6,
			"y",
		),
	);
}

/** Draws him in a moment. */
function drawGhostKnight(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(66, 62);
	let isSide = view === "side";
	let lean = isSide ? choose(1 + thrust * 2.4, [isHurt, -2]) : 0;
	let [x, y] = [33 + lean, 32 + sink * 0.8];
	let way = view === "down" ? -1 : 1;
	let isAway = view === "up" && thrust !== 0 && thrust > -0.8;
	let shoulderAt = (side: number): Point => [x + (isSide ? side : side * 6.4), y - 4];
	let drawSwordArm = (): void => {
		let from = shoulderAt(isSide ? 0.6 : way);
		let { angle, at } = swordGrip(moment);
		let hand: Point = [from[0] + at[0] * way, from[1] + at[1]];
		drawBlade(figure, hand, angle * way);
		drawArm(figure, from, hand, [isSide ? -1.4 : way * 2, 1]);
		drawPauldron(figure, from);
	};
	let drawOther = (): void => {
		let from = shoulderAt(isSide ? -1.6 : -way);
		let [across, down] = restAt(moment);
		drawArm(
			figure,
			from,
			[from[0] + across * (isSide ? 1 : -way), from[1] + down],
			[isSide ? -1 : -way * 1.8, 0],
		);
		drawPauldron(figure, from);
	};
	if (isAway) drawSwordArm();
	if (isSide) drawOther();
	if (view !== "up") drawCape(figure, [x, y], moment);
	drawPlate(figure, [x, y], moment);
	if (!isSide) drawOther();
	if (view === "up") drawCape(figure, [x, y], moment);
	let head: Point = [x + (isSide ? 1 : 0), y - 12.4 + (isTired ? 2 : 0)];
	figure.head([head[0], head[1] + 6], () => drawHead(figure, head, moment));
	if (!isAway) drawSwordArm();
	return figure;
}

/** The Ghost Knight. */
export const GHOST_KNIGHT: StyleCreature = {
	head: 47,
	drawing: {
		width: 66,
		height: 62,
		feet: [33, 54],
		shadow: 0.9,
		rest: "flat",
		draw: drawGhostKnight,
		palettes: coatsOf({
			a: "#e4e4ff",
			b: "#a0a4e0",
			c: "#6060a8",
			d: "#b488e8",
			e: "#7850b8",
			f: "#482c80",
			g: "#ffffff",
			G: "#c0c4e8",
			s: "#dce8f8",
			S: "#a4b4dc",
			n: "#f8ffff",
			m: "#94b8e8",
			y: "#ffe8a0",
			Y: "#b89868",
			k: "#584878",
			x: "#58c8ff",
		}),
	},
};
