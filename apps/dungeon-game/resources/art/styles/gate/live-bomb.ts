/**
 * The Live Bomb: a ball of cast iron with a riveted seam, two claws for feet and a bad temper. Its fuse burns down
 * as the iron begins to glow, and it swells until its seams let the light out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The size of its picture, the middle of it, and where it stands. */
const SIZE = { width: 36, height: 36 } as const;
const MIDDLE = 18;
const FEET = 32;

/** Its feet: two claws of iron on short legs. */
function drawFeet(figure: Figure, { step, thrust, view }: Moment): void {
	let isSide = view === "side";
	let apart = (isSide ? 2.6 : 4.2) + Math.max(0, thrust) * 1.4;
	for (let side of [-1, 1]) {
		let x = MIDDLE + side * apart + (isSide ? step * side * 1.6 + 1 : 0);
		let y = FEET - (side === step ? 1.8 : 0);
		let leg: Point[] = [
			[x, y - 5],
			[x, y - 1.4],
		];
		figure.draw(limb(leg, 1.4, 1.4, "G"), ball(x, y - 1, 2.8, 1.6, "gG"));
	}
}

/** The spark at the end of its fuse. */
function drawSpark(figure: Figure, tip: Point, frame: number): void {
	let size = 2 + (frame % 2) * 0.8;
	figure.mark(
		ball(...tip, size + 0.8, size + 0.8, "z"),
		ball(...tip, size - 0.4, size - 0.4, "y"),
		ball(...tip, 0.9, 0.9, "w"),
	);
}

/** The fuse on its cap, limp or alight, shorter as it burns. */
function drawFuse(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, isHurt, isTired, thrust, view } = moment;
	let side = view === "up" ? -1 : 1;
	let short = choose(0, [thrust > 0, 3], [thrust < 0 && !isHurt, 1.4]);
	let tip: Point = isTired
		? [x + side * 6, y + 1]
		: [x + side * (5.4 - short), y - 5 + short * 0.7 - (frame % 2) * 0.6];
	figure.draw(limb(curve([[x, y], [x + side * 1.6, y - 4 + short * 0.6], tip]), 1.2, 1, "de"));
	figure.draw(
		flat(
			[
				[x - 3, y + 2.4],
				[x - 2.6, y - 1],
				[x + 2.6, y - 1],
				[x + 3, y + 2.4],
			],
			"g",
		),
	);
	figure.mark(pixels(["GGGGG"], x - 2.5, y + 1));
	if (short > 0) drawSpark(figure, tip, frame);
}

/** The seam between its two halves with the rivets on it, which the heat turns into cracks of light. */
function drawSeam(figure: Figure, [x, y]: Point, size: number, view: Moment["view"], heat: number) {
	let key = heat > 0 ? "z" : "g";
	let wide = 0.8 + heat * 0.2;
	let line: Point[] =
		view === "side"
			? [
					[x - size * 0.5, y - size * 0.76],
					[x - size * 0.7, y],
					[x - size * 0.5, y + size * 0.76],
				]
			: [
					[x - size * 0.94, y + size * 0.3],
					[x, y + size * 0.62],
					[x + size * 0.94, y + size * 0.3],
				];
	figure.mark(limb(curve(line), wide, wide, key));
	let post: Point[] = [
		[x, y - size * 0.7],
		[x, y + size * 0.6],
	];
	if (view === "up") figure.mark(limb(post, wide, wide, key));
	if (heat === 0) for (let place of line) figure.mark(ball(...place, 1, 1, "G"));
}

/** Its two cross eyes and the mouth it grits its teeth in. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	if (view === "up") return;
	let face = choose(
		["xo....ox", "xxo..oxx", "xxx..xxx", "........", "..xxxx.."],
		[isHurt, ["x.x..x.x", ".x....x.", "x.x..x.x", "........", "...xx..."]],
		[isTired, ["........", "xxx..xxx", "........", "........", "...xx..."]],
		[thrust > 0, ["ww....ww", "wow..wow", "www..www", "........", ".wowowo."]],
		[thrust < 0, ["xo....ox", "xxo..oxx", "xxx..xxx", "........", ".wowowo."]],
	);
	let left = Math.round(x + (view === "side" ? 2.6 : 0)) - 4;
	figure.mark(pixels(face, left, Math.round(y - 3)));
}

/** The ball of iron, and the heat that spreads through it. */
function drawShell(figure: Figure, [x, y]: Point, size: number, { isTired, thrust }: Moment): void {
	let heat = Math.max(0, -thrust);
	let burst = Math.max(0, thrust);
	figure.draw(ball(x, y, size, size * (isTired ? 0.92 : 1), "abc"));
	if (heat > 0.5)
		figure.mark(
			ball(x, y + 2, size * heat * 0.9, size * 0.72 * heat, "R"),
			ball(x, y + 3, size * 0.7 * heat, size * 0.46 * heat, "r"),
		);
	if (burst > 0)
		figure.mark(
			ball(x, y, size, size, "rR"),
			ball(x, y, size * 0.72 * burst, size * 0.72 * burst, "z"),
		);
	figure.mark(ball(x - size * 0.45, y - size * 0.55, 1.6, 1.1, "w"));
}

/** Draws it in a moment: it squats and glows while the fuse burns, and swells to twice its size to burst. */
function drawBomb(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(SIZE.width, SIZE.height);
	let size = 7.6 + Math.max(thrust * 3.4, isHurt ? 0 : -thrust * 0.8);
	let y = FEET - 3 - size + sink * 0.6 + (isTired ? 1 : 0);
	let x = MIDDLE + step * 0.8 + (isHurt ? -2 : 0);
	drawFeet(figure, moment);
	figure.head([x, FEET - 4], () => {
		drawFuse(figure, [x, y - size - 0.4], moment);
		drawShell(figure, [x, y], size, moment);
		drawSeam(figure, [x, y], size, view, isHurt ? 0 : Math.abs(thrust));
		drawFace(figure, [x, y], moment);
	});
	return figure;
}

/** The Live Bomb. */
export const LIVE_BOMB: StyleCreature = {
	head: 23,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FEET],
		shadow: 0.7,
		rest: "back",
		draw: drawBomb,
		palettes: coatsOf({
			a: "#7c7890",
			b: "#403c50",
			c: "#282434",
			d: "#e8d0a0",
			e: "#a07c58",
			f: "#604438",
			g: "#b48c68",
			G: "#6c4c44",
			r: "#f07030",
			R: "#a83030",
			y: "#fff0a0",
			z: "#ffb038",
			x: "#ffd848",
		}),
	},
};
