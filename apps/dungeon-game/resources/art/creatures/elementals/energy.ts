/**
 * The being of energy: a light with a hood and no feet, two hands that float away from it and a band of sparks that
 * turns around its body. It brings its hands together before each shot, and opens them as it leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { coatsOf } from "../creature";
import { ball, curve, Figure, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

/** The sparks of the band and how far they turn from the body. */
const BAND = { count: 6, wide: 17, high: 5.4 } as const;

/** Where a hand floats from the chest: beside it, together in front as it gathers, or ahead as it shoots. */
function palmOf({ isHurt, step, thrust, view }: Moment, side: number): Point {
	let isSide = view === "side";
	if (thrust < 0 && !isHurt) return isSide ? [9, side * 4 + 1] : [side * 5, view === "up" ? -3 : 5];
	if (thrust > 0) return isSide ? [16, side * 5] : [side * 10, view === "up" ? -9 : 10];
	return isSide ? [side * 9 + step * 2, 5 - step * side] : [side * 14, 4 - step * side * 1.5];
}

/** Draws the sparks of the band on one side of the body. */
function drawBand(figure: Figure, [x, y]: Point, spin: number, isFront: boolean): void {
	for (let index = 0; index < BAND.count; index++) {
		let angle = (index / BAND.count + spin) * Math.PI * 2;
		if (Math.sin(angle) >= 0 !== isFront) continue;
		let at: Point = [x + Math.cos(angle) * BAND.wide, y + Math.sin(angle) * BAND.high];
		if (index % 2 === 0) figure.draw(ball(...at, 1.7, 1.7, "ge"));
		else figure.mark(ball(...at, 1.1, 1.1, isFront ? "g" : "e"));
	}
}

/**
 * Draws the cloak of light that hangs from its shoulders and ends in three tails, which is what tells its back: the
 * tails trail to a side as it moves, and part as it shoots.
 */
function drawCloak(figure: Figure, [x, y]: Point, floor: number, { step, thrust }: Moment): void {
	let sway = step * 2.5;
	let open = 9 + Math.max(0, thrust) * 2;
	figure.draw(
		flat(
			[
				[x - 7, y - 4],
				[x + 7, y - 4],
				[x + open - 0.5, floor - 11],
				[x + open + sway, floor - 4],
				[x + 3.6 + sway * 0.5, floor - 6],
				[x + sway, floor - 2],
				[x - 3.6 + sway * 0.5, floor - 6],
				[x - open + sway, floor - 4],
				[x - open + 0.5, floor - 11],
			],
			"b",
		),
		ball(x - 6.6, y - 2.6, 3.6, 3.4, "abc"),
		ball(x + 6.6, y - 2.6, 3.6, 3.4, "abc"),
	);
	for (let side of [-1, 1]) {
		let fold: Point[] = [
			[x + side * 3, y + 2],
			[x + side * 3.5, floor - 14],
			[x + side * 3.6 + sway * 0.5, floor - 9],
		];
		figure.mark(limb(curve(fold), 0.9, 0.5, "c"));
		figure.mark(ball(x + side * open + sway, floor - 6, 1, 1.4, "g"));
	}
	figure.mark(
		limb(
			[
				[x, y + 5],
				[x + sway * 0.8, floor - 4],
			],
			1.3,
			0.5,
			"a",
		),
	);
}

/** Draws the hood from behind: its point, its seam and the hem that rests on the shoulders. */
function drawHoodBack(figure: Figure, [x, y]: Point, sway: number): void {
	let seam: Point[] = [
		[x + sway * 0.7, y - 8],
		[x, y - 4],
		[x, y + 1],
	];
	figure.draw(
		flat(
			[
				[x - 5.6, y - 1.6],
				[x - 3 + sway / 2, y - 7],
				[x + sway, y - 12],
				[x + 3 + sway / 2, y - 7],
				[x + 5.6, y - 1.6],
			],
			"b",
		),
		ball(x, y, 6.8, 6.2, "abc"),
		flat(
			[
				[x - 5, y + 2],
				[x + 5, y + 2],
				[x + 6.4, y + 7],
				[x, y + 10],
				[x - 6.4, y + 7],
			],
			"b",
		),
	);
	figure.mark(limb(seam, 0.8, 0.6, "c"), ball(x, y + 8, 1.2, 1.2, "g"));
}

/** Draws the being of energy in a moment. */
function drawSpirit(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(52, 52);
	let [x, floor] = [26, 48];
	if (pose === "fall" && frame === 1) {
		figure.draw(ball(x, floor - 3, 6, 2.4, "ab"));
		figure.mark(pixels([".w.", "wgw", ".w."], x - 1, floor - 9));
		drawBand(figure, [x, floor - 4], 0.1, true);
		return figure;
	}
	let isSide = view === "side";
	let bob = (frame % 2 === 0 ? 0 : -1) + (isTired ? 3 : 0);
	let lean = isSide ? 1 + thrust * 2.4 - (isHurt ? 4 : 0) : 0;
	let drift = isSide ? -3 - Math.abs(step) * 3 - Math.max(0, thrust) * 3 : step * 2;
	let spin = frame * 0.08 + (thrust < 0 ? 0.06 : 0) + (pose === "walk" ? 0.04 : 0);
	let chest: Point = [x + lean, 29 + sink * 0.6 + bob];

	drawBand(figure, [chest[0], chest[1] + 3], spin, false);
	let hand = (side: number): void => {
		let [dx, dy] = palmOf(moment, side);
		let at: Point = [chest[0] + dx, chest[1] + dy];
		figure.draw(ball(...at, 3.1, 3.1, "wab"));
		figure.mark(ball(at[0] + 0.5, at[1] + 0.6, 1.2, 1.2, thrust === 0 ? "a" : "g"));
	};
	if (view === "up") for (let side of [-1, 1]) hand(side);
	if (isSide) hand(-1);

	let wide = isSide ? 6 : 7.6;
	figure.draw(
		limb(
			curve([
				[chest[0], chest[1] + 2],
				[x + lean * 0.4 + drift * 0.5, floor - 11],
				[x + drift * 1.4, floor - 3],
			]),
			wide * 0.86,
			0.8,
			"abc",
		),
		ball(chest[0], chest[1], wide, 6.4, "abc"),
	);
	figure.mark(
		limb(
			curve([
				[chest[0] - 1, chest[1] + 4],
				[x + drift * 0.4 - 1, floor - 11],
				[x + drift * 1.2, floor - 5],
			]),
			wide * 0.36,
			0.4,
			"w",
		),
	);
	if (view === "up") drawCloak(figure, chest, floor, moment);
	else {
		let heart: Point = [chest[0] + (isSide ? 2 : 0), chest[1] + 0.6];
		figure.mark(
			ball(...heart, 3, 3, "w"),
			ball(...heart, thrust < 0 ? 2.4 : 1.6, thrust < 0 ? 2.4 : 1.6, "g"),
		);
	}

	let head: Point = [chest[0] + (isSide ? 1.4 : 0), chest[1] - 11];
	figure.head([head[0], head[1] + 5], () => {
		let [hx, hy] = head;
		let sway = (frame % 2 === 0 ? 1 : -1) + step;
		if (view === "up") {
			drawHoodBack(figure, head, sway);
			return;
		}
		let tip: Point = isSide ? [hx - 11, hy - 6 + sway] : [hx + sway, hy - 13];
		figure.draw(
			flat(
				[
					[hx - 5.6, hy - 1.6],
					[(hx + tip[0]) / 2 - (isSide ? 0 : 3), (hy + tip[1]) / 2 - (isSide ? 3 : 0)],
					tip,
					[(hx + tip[0]) / 2 + (isSide ? 0 : 3), (hy + tip[1]) / 2 + (isSide ? 2 : 0)],
					[hx + (isSide ? -3 : 5.6), hy + (isSide ? 3 : -1.6)],
				],
				"b",
			),
			ball(hx, hy, 6.8, 6.2, "abc"),
		);
		let face: Point = [hx + (isSide ? 2 : 0), hy + 0.8];
		figure.mark(ball(...face, isSide ? 4.4 : 5, 4.2, "f"));
		drawEyes(figure, [face[0], face[1] - 0.6], moment, ["gg", "gg"], 1.2);
	});
	if (view === "down") for (let side of [-1, 1]) hand(side);
	if (isSide) hand(1);
	drawBand(figure, [chest[0], chest[1] + 3], spin, true);
	return figure;
}

/** The being of energy a spell calls. */
export const energySpirit: CreatureDrawing = {
	width: 52,
	height: 52,
	feet: [26, 48],
	shadow: 0.7,
	rest: null,
	draw: drawSpirit,
	palettes: coatsOf({
		o: "#2a1a6c",
		w: "#ffffff",
		a: "#e6daff",
		b: "#b094ff",
		c: "#6c4ce0",
		e: "#58b8f0",
		f: "#3c26a0",
		g: "#a8f4ff",
	}),
};
