/**
 * The Castaway: a sailor the sea never gave back. Wet hair over one eye, a knitted cap, weeds on a shoulder and water
 * that never stops falling from his hem; the ship's lantern he carries says where he comes out, and he sweeps a broken oar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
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

/** The hand with the oar. Angles go to the right of the picture, so the front view turns them around. */
function oarGrip({ isHurt, isTired, step, thrust, view }: Moment): Grip {
	let isSide = view === "side";
	if (isHurt) return { at: isSide ? [1, 4] : [7, 3], angle: isSide ? -20 : 50 };
	if (isTired) return { at: isSide ? [5, 8] : [5, 8], angle: isSide ? 100 : 105 };
	if (thrust < 0) {
		let away = -thrust;
		return isSide
			? { at: [-1 - away * 3, -3 - away * 5], angle: -20 - away * 12 }
			: { at: [4 + away, -3 - away * 5], angle: 10 + away * 35 };
	}
	if (thrust === 0) return { at: isSide ? [6 - step, 5] : [5, 5 - step], angle: isSide ? 30 : 18 };
	let isLanded = thrust === 1;
	if (isSide) return isLanded ? { at: [9, 3], angle: 96 } : { at: [8, -3], angle: 40 };
	if (view === "up") return isLanded ? { at: [3, -11], angle: -48 } : { at: [7, -3], angle: 48 };
	return isLanded ? { at: [-2, 7], angle: 206 } : { at: [7, 2], angle: 100 };
}

/** The hand with the lantern, held out before him while he looks for somebody. */
function lanternAt({ isHurt, isTired, step, thrust, view }: Moment): Point {
	let isSide = view === "side";
	return choose<Point>(
		isSide ? [9 + step, 2] : [8, 1 + step],
		[isHurt, isSide ? [4, 3] : [9, -2]],
		[isTired, isSide ? [6, 7] : [5, 7]],
		[thrust < 0, isSide ? [10, -1] : [9, -1]],
		[thrust > 0, isSide ? [-5, 3] : [9, 3]],
	);
}

/** The oar from the hand: a splintered end behind it, and a long blade with a piece gone. */
function drawOar(figure: Figure, hand: Point, angle: number): void {
	let at = (along: number, across: number): Point =>
		reach(reach(hand, angle, along), angle + 90, across);
	figure.draw(
		rod(hand, angle, -6, 9, 1.1, "kK"),
		flat([at(-6, -1.2), at(-10, -0.8), at(-7.6, 0), at(-9, 1.2), at(-6, 1.2)], "k"),
	);
	figure.draw(
		flat(
			[
				at(7, -1),
				at(10.6, -2.6),
				at(18, -2.6),
				at(20.6, -1.4),
				at(19, 0.2),
				at(20, 1.6),
				at(18, 2.6),
				at(10.6, 2.6),
				at(7, 1),
			],
			"k",
		),
		flat([at(7, 0.4), at(19, 0.8), at(18, 2.6), at(10.6, 2.6), at(7, 1)], "K"),
	);
	figure.mark(rod(at(16.4, 0), angle + 90, -2, 2, 0.8, "g"));
}

/** The lantern of a ship: a ring, a cap and a light behind bars, with some of its light around it. */
function drawLantern(figure: Figure, [x, y]: Point, { frame, isHurt }: Moment): void {
	let swing = (frame % 2) * 0.8;
	let top = y + 3;
	figure.mark(
		limb(
			[
				[x, y],
				[x + swing, top],
			],
			0.7,
			0.7,
			"K",
		),
	);
	figure.draw(
		flat(
			[
				[x - 3 + swing, top + 2],
				[x + swing, top - 1],
				[x + 3 + swing, top + 2],
			],
			"m",
		),
		ball(x + swing, top + 4.4, 3.4, 3.4, "yY"),
		limb(
			[
				[x - 2.6 + swing, top + 8],
				[x + 2.6 + swing, top + 8],
			],
			1,
			1,
			"m",
		),
	);
	figure.mark(
		ball(x + swing - 0.4, top + 4, isHurt ? 1 : 1.9, isHurt ? 1 : 2, "w"),
		limb(
			[
				[x + 2.4 + swing, top + 2],
				[x + 2.4 + swing, top + 7],
			],
			0.5,
			0.5,
			"m",
		),
	);
}

/** An arm in a wet sleeve that hangs from the elbow, with a pale hand. */
function drawArm(figure: Figure, from: Point, hand: Point, bend: Point): void {
	let elbow: Point = [(from[0] + hand[0]) / 2 + bend[0], (from[1] + hand[1]) / 2 + bend[1]];
	let cuff: Point = [elbow[0] + (hand[0] - elbow[0]) * 0.7, elbow[1] + (hand[1] - elbow[1]) * 0.7];
	figure.draw(
		shaped([cuff, hand], [1.3, 1.1], "ab"),
		ball(hand[0], hand[1], 1.9, 1.8, "ab"),
		shaped([from, elbow, cuff], [2.5, 1.7, 2.3], "gGH"),
	);
}

/** Where his body ends: a hem of rags that the water pulls down, lower in the middle. */
function hemOf(x: number, y: number, { frame, step, view }: Moment): Point[] {
	let wave = (frame % 2 === 0 ? 1 : -1) + step;
	let drift = view === "side" ? -5 : 0;
	return [
		[8.6, 12],
		[6, 16],
		[3.6, 12.4],
		[0.6, 18.6],
		[-2, 13],
		[-5, 16.6],
		[-8.6, 11],
	].map(([across, down], index): Point => [
		x + across! + drift * (down! / 14),
		y + down! + (index % 2 === 0 ? wave * 0.5 : -wave * 0.7),
	]);
}

/** The shirt with its stripes, and below it a body that turns into falling water. */
function drawBody(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let half = isSide ? 4.6 : 5.8;
	let hem = hemOf(x, y, moment);
	figure.draw(
		flat([[x - half, y + 3], [x + half, y + 3], ...hem], "b"),
		flat([[x + half * 0.2, y + 3], [x + half, y + 3], ...hem.slice(0, 4)], "c"),
	);
	figure.mark(
		limb(
			[
				[x - half * 0.6, y + 6],
				[x - half * 0.7 - (isSide ? 2.6 : 0), y + 12],
			],
			0.9,
			0.6,
			"a",
		),
	);
	let shirt = ball(x, y, half, 6, "gGH");
	figure.draw(
		flat(
			[
				[x - half + 0.6, y - 1],
				[x + half - 0.6, y - 1],
				[x + half + 0.6, y + 6],
				[x + 1, y + 7.4],
				[x - half - 0.6, y + 6],
			],
			"G",
		),
		shirt,
	);
	let isStriped = (down: number): boolean => Math.floor(down - y + 30) % 4 < 2 && down < y + 6;
	let stripes: Shape = (across, down) => {
		return isStriped(down) && shirt(across, down) !== null ? "e" : null;
	};
	figure.mark(Object.assign(stripes, { box: shirt.box }));
}

/** The drops that leave his hem, which fall farther in every other frame. */
function drawDrops(figure: Figure, x: number, y: number, { frame, view }: Moment): void {
	let drift = view === "side" ? -5 : 0;
	for (let [index, across] of [-5, 0.6, 6].entries()) {
		let fall = ((frame + index) % 2) * 2.6;
		let [at, top] = [x + across + drift, y + 18 + fall];
		figure.mark(ball(at, top, 1.4, 1.6, "ub"), ball(at + 0.2, top - 1.6, 0.6, 0.8, "u"));
	}
}

/** The weeds the sea left over one of his shoulders. */
function drawWeeds(figure: Figure, [x, y]: Point, way: number): void {
	let strands = [
		[3, 7],
		[0.4, 10],
		[-2.4, 6],
	].map(([out, down]) =>
		limb(
			[
				[x + way * out! * 0.4, y - 1],
				[x + way * (out! + 0.8), y + down! * 0.5],
				[x + way * (out! - 0.2), y + down!],
			],
			1.3,
			0.8,
			"vV",
		),
	);
	figure.draw(...strands, ball(x, y - 0.6, 3, 1.6, "vV"));
}

/** The hair, long and flat with water. From the front it covers one eye. */
function drawHair(figure: Figure, [x, y]: Point, { frame, view }: Moment): void {
	let drip = (frame % 2) * 0.8;
	let lock = (places: ReadonlyArray<Point>, wide: number): Shape => limb(places, wide, 0.8, "hil");
	let from = (across: number, down: number): Point => [x + across, y + down];
	if (view === "up") {
		figure.draw(
			ball(x, y + 0.6, 6.4, 6, "hil"),
			...[-4.4, -1.4, 1.6, 4.6].map((at, index) =>
				lock(
					[
						from(at, 1),
						from(at * 1.1, 7),
						from(at * 1.2 + (index % 2 === 0 ? drip : -drip), 12 + (index % 2) * 2),
					],
					2.4,
				),
			),
		);
		return;
	}
	if (view === "side") {
		figure.draw(
			lock([from(-3, -2), from(-6, 4), from(-6.4 - drip, 12)], 3.2),
			lock([from(-2.4, -2), from(-3.6, 4), from(-3.6 - drip, 10)], 2.4),
		);
		return;
	}
	figure.draw(
		lock([from(-6, -2), from(-6.8, 4), from(-6.2 - drip, 10)], 1.6),
		lock([from(5, -2), from(6.4, 5), from(6 + drip, 13)], 2.4),
		lock([from(3.4, -5), from(3.6, 1), from(4.4 + drip * 0.5, 8)], 3.2),
	);
}

/** The knitted cap of a sailor: round, folded over his brow, with a ball of wool. */
function drawCap(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let back = view === "side" ? -1.6 : 0;
	figure.draw(
		ball(x + back * 1.6, y - 11.4, 2, 1.8, "de"),
		flat(
			[
				[x - 6 + back * 0.4, y - 4],
				[x - 5.4 + back, y - 8.4],
				[x - 2 + back, y - 10.8],
				[x + 2 + back, y - 10.8],
				[x + 5.4 + back * 0.4, y - 8.4],
				[x + 6, y - 4],
			],
			"e",
		),
		ball(x - 2 + back, y - 7.6, 2.6, 2.4, "d"),
	);
	figure.draw(
		limb(
			[
				[x - 5.8, y - 4.4],
				[x, y - 5],
				[x + 5.8, y - 4.4],
			],
			1.6,
			1.6,
			"de",
		),
	);
	figure.mark(pixels(["f.f.f.f.f.f"], Math.round(x - 5), Math.round(y - 5)));
}

/** His face: one eye, a brow that asks and a small mouth. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { thrust, view } = moment;
	let isSide = view === "side";
	if (view !== "up") {
		figure.draw(ball(x, y, 6.4, 6, "a"), ball(x + (isSide ? -3 : 3), y + 1, 4, 5, "b"));
		drawEyes(
			figure,
			[x + (isSide ? 2 : 0), y - 1],
			moment,
			isSide ? ["oo", "xo", "xo"] : ["oo", "ox", "ox"],
			isSide ? 1 : 0.8,
		);
		figure.mark(
			pixels(
				isSide ? ["HH.", "..H"] : [".HH", "H.."],
				Math.round(x - (isSide ? -2 : 4)),
				Math.round(y - 3),
			),
		);
		let mouth = thrust > 0 ? ["oo", "oo"] : [".oo.", "o..o"];
		figure.mark(pixels(mouth, Math.round(x - (isSide ? -2 : 2.4)), Math.round(y + 3)));
	}
	drawHair(figure, [x, y], moment);
	drawCap(figure, [x, y], moment);
}

/** Draws him in a moment. */
function drawCastaway(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(60, 56);
	let isSide = view === "side";
	let lean = isSide ? choose(1 + thrust * 2.4, [isHurt, -2]) : 0;
	let [x, y] = [30 + lean, 27 + sink * 0.8];
	let way = view === "down" ? -1 : 1;
	let isAway = view === "up" && thrust > 0;
	let shoulderAt = (side: number): Point => [x + (isSide ? side * 1.6 : side * 5), y - 3];
	let drawOarArm = (): void => {
		let from = shoulderAt(isSide ? 1 : way);
		let { angle, at } = oarGrip(moment);
		let hand: Point = [from[0] + at[0] * way, from[1] + at[1]];
		drawOar(figure, hand, angle * way);
		drawArm(figure, from, hand, [isSide ? -1.4 : way * 1.8, 1]);
	};
	let drawLanternArm = (): void => {
		let from = shoulderAt(isSide ? -1 : -way);
		let [across, down] = lanternAt(moment);
		let hand: Point = [from[0] + across * (isSide ? 1 : -way), from[1] + down];
		drawLantern(figure, hand, moment);
		drawArm(figure, from, hand, [0, 1.6]);
	};
	if (isAway) drawOarArm();
	if (isSide) drawLanternArm();
	drawDrops(figure, x, y, moment);
	drawBody(figure, [x, y], moment);
	if (!isSide) drawLanternArm();
	let head: Point = [x + (isSide ? 1 : 0), y - 10 + (isTired ? 2 : 0)];
	figure.head([head[0], head[1] + 6], () => drawHead(figure, head, moment));
	if (!isAway) drawOarArm();
	drawWeeds(figure, [x + (isSide ? -1 : -way * 5), y - 4], isSide ? -1 : -way);
	return figure;
}

/** The Castaway. */
export const CASTAWAY: StyleCreature = {
	head: 39,
	drawing: {
		width: 60,
		height: 56,
		feet: [30, 47],
		shadow: 0.8,
		rest: "flat",
		draw: drawCastaway,
		palettes: coatsOf({
			a: "#c8f8e8",
			b: "#78c8c0",
			c: "#40889c",
			d: "#5c90b8",
			e: "#345c8c",
			f: "#203c68",
			g: "#f0fcf8",
			G: "#b0dcd8",
			H: "#70a4b0",
			h: "#3c7c78",
			i: "#285c60",
			l: "#1c4450",
			v: "#78a850",
			V: "#3c6c40",
			u: "#d8ffff",
			k: "#b89468",
			K: "#705440",
			m: "#50486c",
			y: "#ffd868",
			Y: "#f09838",
			x: "#fff8b0",
		}),
	},
};
