/**
 * The Cinder Ghost: somebody a fire took, bent under a long hooded shawl of ash whose hem still glows and flies off in
 * sparks. It keeps one small flame between its hands, and looks more sorry than angry when it lets it go.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** A flame from its foot, which leans one way and the other. */
function drawFlame(figure: Figure, [x, y]: Point, size: number, lean: number): void {
	let tongue = (share: number, key: string): Shape =>
		shaped(
			[
				[x, y - size * 0.5],
				[x - lean * 0.4, y - size * 1.4 * share],
				[x + lean, y - size * 2.8 * share],
			],
			[size * share, size * 0.7 * share, 0.3],
			key,
		);
	figure.draw(tongue(1, "r"));
	figure.mark(tongue(0.7, "y"), ball(x, y - size * 0.4, size * 0.42, size * 0.5, "w"));
}

/** Where each hand is from the middle of the chest: across to its side, and down. */
function handsOf({ isHurt, isTired, thrust, view }: Moment): Point {
	let isSide = view === "side";
	if (isHurt) return isSide ? [6, 4] : [9, 3];
	if (isTired) return isSide ? [7, 9] : [3.4, 9];
	if (thrust < 0) return isSide ? [7 + thrust * 6, 1 + thrust * 16] : [4, 1 + thrust * 16];
	if (thrust === 0) return isSide ? [9, 3] : [2.8, 4];
	let isLanded = thrust === 1;
	if (isSide) return isLanded ? [15, -1] : [12, -4];
	if (view === "up") return isLanded ? [14, -6] : [9, -9];
	return isLanded ? [14, 1] : [9, 2];
}

/** Where the hem of the shawl ends, in points that the air under it lifts. */
function hemOf(x: number, floor: number, { frame, step, view }: Moment): Point[] {
	let wave = (frame % 2 === 0 ? 1 : -1) + step;
	let drift = view === "side" ? -4 : 0;
	return [
		[12, -2],
		[8.6, -6],
		[5, 0.6],
		[1.6, -4.6],
		[-2, 1.4],
		[-5, -4.6],
		[-9, 0.4],
		[-12, -3],
	].map(([across, down], index): Point => [
		x + across! * (view === "side" ? 0.86 : 1) + drift + wave * 0.5,
		floor + down! + (index % 2 === 0 ? wave * 0.6 : -wave * 0.6),
	]);
}

/** The line of coals along the hem, brighter at its points, and the flakes that leave it. */
function drawEmbers(figure: Figure, hem: ReadonlyArray<Point>, { frame, view }: Moment): void {
	let inner = hem.map(([x, y]): Point => [x, y - 0.4]);
	figure.mark(
		limb(inner, 1.6, 1.6, "R"),
		limb(inner, 0.9, 0.9, "r"),
		...inner.filter((_, index) => index % 2 === 0).map(([x, y]) => ball(x, y - 0.4, 1.3, 1.3, "y")),
	);
	let away = view === "side" ? -3 : 0;
	for (let [index, [x, y]] of hem.entries()) {
		if (index % 3 === 1) continue;
		let side = index < 4 ? 1 : -1;
		let rise = ((frame + index) % 2) * 3;
		let at: Point = [x + (view === "side" ? away : side * 3), y - 5 - rise - index * 0.7];
		if (index === 0 || index >= 6 || (view === "side" && index > 4))
			figure.mark(
				ball(
					Math.round(at[0]) + 0.5,
					Math.round(at[1]) + 0.5,
					0.6,
					0.6,
					index % 2 === 0 ? "r" : "y",
				),
			);
	}
}

/** The shawl: narrow at the neck, bent forward from the side, with folds that go down to the hem. */
function drawShawl(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	let isSide = view === "side";
	let hem = hemOf(x, 44, moment);
	let [back, front] = isSide ? [-8, 6] : [-9, 9];
	let outline: Point[] = [
		[x + front * 0.5, y - 6],
		[x + back * 0.5 - (isSide ? 1 : 0), y - 6],
		[x + back, y - (isSide ? 1.6 : 0)],
		[x + back * 1.16, y + 8],
		...[...hem].reverse(),
		[x + front * 1.1, y + 8],
		[x + front, y],
	];
	figure.draw(
		flat(outline, "b"),
		flat(
			[
				[x + back * 0.5 - (isSide ? 1 : 0), y - 6],
				[x + back, y - (isSide ? 1.6 : 0)],
				[x + back * 1.16, y + 8],
				hem[7]!,
				hem[6]!,
				[x + back * 0.7, y + 6],
				[x + back * 0.3, y - 3],
			],
			"a",
		),
		flat(
			[[x + front * 0.4, y - 2], [x + front, y], [x + front * 1.1, y + 8], ...hem.slice(0, 4)],
			"c",
		),
	);
	figure.mark(
		limb([[x - 2, y + 3], [x - 3.4, y + 9], hem[5]!], 0.6, 0.6, "c"),
		limb(
			[
				[x + back * 0.5, y + 6],
				[x + back * 0.8, y + 12],
			],
			0.6,
			0.6,
			"b",
		),
	);
	if (view === "up")
		figure.mark(
			limb(
				curve([
					[x - 7, y + 1],
					[x, y + 5],
					[x + 7, y + 1],
				]),
				0.7,
				0.7,
				"c",
			),
			limb(
				[
					[x + 2, y + 5],
					[x + 3.4, y + 12],
				],
				0.6,
				0.6,
				"c",
			),
			pixels(["r....", "....y", ".R..."], Math.round(x - 4), Math.round(y + 8)),
		);
	drawEmbers(figure, hem, moment);
}

/** An arm under the shawl, whose edge hangs from it in a point, and a pale hand. */
function drawArm(figure: Figure, from: Point, hand: Point, way: number): void {
	let elbow: Point = [(from[0] + hand[0]) / 2 + way * 1.4, (from[1] + hand[1]) / 2 + 1.6];
	let cuff: Point = [
		elbow[0] + (hand[0] - elbow[0]) * 0.72,
		elbow[1] + (hand[1] - elbow[1]) * 0.72,
	];
	figure.draw(
		shaped([cuff, hand], [1.2, 1], "sS"),
		ball(hand[0], hand[1], 1.9, 1.8, "sS"),
		flat([elbow, [cuff[0], cuff[1] - 1], [cuff[0] - way * 0.4, cuff[1] + 5.4]], "c"),
		shaped([from, elbow, cuff], [3, 2, 2.6], "abc"),
	);
}

/** The hood with its point fallen back, and inside its dark a thin face with a brow that asks for pardon. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, thrust, view } = moment;
	let isSide = view === "side";
	let sway = frame % 2;
	let tip: Point = view === "down" ? [x + 6, y - 9 + sway] : [x - (isSide ? 11 : 6), y - 7 + sway];
	figure.draw(
		shaped([[x, y - 3], [(x + tip[0]) / 2, y - 7], tip], [6, 3.6, 0.8], "abc"),
		ball(x, y, 8, 7.8, "abc"),
	);
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x - 1, y - 6],
					[x + 1, y],
					[x, y + 6],
				],
				0.7,
				0.6,
				"c",
			),
			limb(
				[
					[x - 5, y + 1],
					[x - 4, y + 6],
				],
				0.6,
				0.6,
				"c",
			),
		);
		return;
	}
	let front = isSide ? 3 : 0;
	figure.mark(ball(x + front, y + 1.4, isSide ? 4.8 : 6, 6, "k"));
	figure.mark(ball(x + front + (isSide ? 0.6 : 0), y + 2, isSide ? 3.8 : 4.8, 4.8, "sS"));
	drawEyes(figure, [x + front - (isSide ? 1 : 0), y - 0.6], moment, ["..o", ".oo", ".xx"], 0.8);
	let lock = isSide ? 1 : -1;
	figure.mark(
		flat(
			[
				[x + front - lock * 5, y - 0.6],
				[x + front - lock * 4, y - 4.6],
				[x + front + lock * 4.6, y - 3.6],
				[x + front - lock * 0.6, y - 2.2],
			],
			"h",
		),
	);
	let mouth = thrust === 0 ? [".oo.", "o..o"] : ["oo", "oo"];
	figure.mark(
		pixels(mouth, Math.round(x - mouth[0]!.length / 2 + front * 1.2), Math.round(y + 4.2)),
	);
}

/** What burns between its hands: small as it waits, tall over its head, and gone once it has let it go. */
function drawHeld(figure: Figure, at: Point, { frame, isHurt, isTired, thrust }: Moment): void {
	let lean = frame % 2 === 0 ? 1.2 : -1.2;
	if (thrust === 1 || isHurt) return;
	let size = choose(2.8, [isTired, 1.5], [thrust < 0, 2.8 - thrust * 1.8], [thrust > 0, 4]);
	drawFlame(figure, at, size, lean);
}

/** Draws it in a moment. */
function drawCinderGhost(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(58, 54);
	let isSide = view === "side";
	let lean = isSide ? choose(thrust * 2, [isHurt, -2]) : 0;
	let [x, y] = [28 + lean, 26 + sink * 0.8];
	let [across, down] = handsOf(moment);
	let handAt = (side: number): Point => {
		return isSide ? [x + across + side, y + down + side * 0.8] : [x + side * across, y + down];
	};
	let isRaised = thrust < 0 && !isHurt;
	let isAway = view === "up" && !isRaised;
	let flame: Point = [
		isSide ? x + across + 1.4 + (thrust > 0 ? 3 : 0) : x,
		y + down - (isRaised ? 1.6 : 0.6) + (view === "down" && thrust > 0 ? 4 : 0),
	];
	let bendOf = (side: number): number => choose(side, [isSide && isRaised, -3], [isSide, -0.6]);
	let arm = (side: number): void => {
		drawArm(figure, [x + (isSide ? side * 1.4 : side * 6.4), y - 1], handAt(side), bendOf(side));
	};
	if (isAway) {
		drawHeld(figure, [flame[0], flame[1] - (thrust > 0 ? 6 : 0)], moment);
		for (let side of [-1, 1]) arm(side);
	}
	if (isSide) arm(-1);
	drawShawl(figure, [x, y], moment);
	let head: Point = [x + (isSide ? 4 : 0), y - 8.4 + (isTired ? 2.4 : 0)];
	figure.head([head[0], head[1] + 6], () => drawHead(figure, head, moment));
	if (isAway) return figure;
	if (!isSide) for (let side of [-1, 1]) arm(side);
	drawHeld(figure, flame, moment);
	if (isSide) arm(1);
	return figure;
}

/** The Cinder Ghost. */
export const CINDER_GHOST: StyleCreature = {
	head: 36,
	drawing: {
		width: 58,
		height: 54,
		feet: [28, 47],
		shadow: 0.9,
		rest: "flat",
		draw: drawCinderGhost,
		palettes: coatsOf({
			a: "#c0b4b8",
			b: "#807480",
			c: "#4c4454",
			k: "#241c2c",
			s: "#f8e4d4",
			S: "#d0a8a8",
			h: "#746078",
			y: "#ffd860",
			r: "#f88030",
			R: "#b83c28",
			w: "#fffce0",
			x: "#ff7828",
		}),
	},
};
