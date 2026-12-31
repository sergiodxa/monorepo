/**
 * The spider of the buried forest. Part of the creatures of the forest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Tones } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

/** The measures of eight legs around a body. */
interface Legs {
	/** The middle of the body, and the line of its feet. */
	at: Point;
	feet: number;
	/** How far they reach to each side, and how high their knees are. */
	reach: number;
	knee: number;
	width: number;
	tones: Tones;
}

/** Draws the four legs on one side of a spider; the first pair is raised in a signal and struck out after. */
export function drawSpiderLegs(figure: Figure, legs: Legs, moment: Moment, side: number): void {
	let { at, feet, knee, reach: spread, tones, width } = legs;
	let { isHurt, step, thrust, view } = moment;
	let isSide = view === "side";
	for (let pair of [3, 2, 1, 0]) {
		let isFirst = pair === (view === "down" ? 3 : 0);
		let gait = (pair % 2 === 0 ? step : -step) * side;
		let lifted = Math.max(0, gait) * 2;
		let x: number;
		let y: number;
		if (isSide) {
			x = at[0] + (1.5 - pair) * spread * 0.62 + gait * 1.5 + (pair < 2 ? 2 : -2);
			y = feet - lifted - (side < 0 ? 2 : 0);
		} else {
			x = at[0] + side * spread * [0.8, 1.12, 1.12, 0.72][pair]!;
			y = feet - (3 - pair) * spread * 0.36 - lifted + gait;
		}
		let bend: Point = [
			isSide
				? (at[0] + x) / 2 + (x - at[0]) * 0.2
				: at[0] + side * spread * [0.6, 0.72, 0.8, 0.72][pair]!,
			(isSide ? at[1] : at[1] + (pair - 1.5) * 3) - knee,
		];
		let foot: Point = [x, y];
		if (isFirst && thrust < 0) {
			let up = -thrust;
			bend = [bend[0] + (isSide ? 3 * up : 0), bend[1] - 3 * up];
			foot = [x + (isSide ? 4 * up : side * -1), y + (bend[1] - 5 - y) * up];
		}
		if (isFirst && thrust > 0) {
			foot = isSide
				? [x + 4 * thrust, y]
				: [at[0] + side * spread * 0.35, y + (view === "up" ? -7 : 4) * thrust];
		}
		if (isHurt) foot = [foot[0] + (isSide ? 0 : -side * 2), foot[1]];
		figure.draw(
			limb([[at[0] + (isSide ? 0 : side * 2), at[1]], bend, foot], width, width * 0.75, tones),
		);
	}
}

/** The spider: a marked abdomen, a small head full of eyes, and high knees. */
function drawSpider(moment: Moment): Figure {
	let { isHurt, sink, thrust, view } = moment;
	let figure = new Figure(44, 34);
	let lunge = Math.max(0, thrust) * 3;
	let legs = { feet: 29, reach: 16, knee: 5, width: 1.25, tones: "bc" };
	let mark = (x: number, y: number): void => {
		figure.mark(
			flat(
				[
					[x - 3, y - 3],
					[x + 3, y - 3],
					[x, y],
				],
				"e",
			),
			flat(
				[
					[x, y - 0.5],
					[x + 3, y + 3],
					[x - 3, y + 3],
				],
				"e",
			),
			pixels(["d"], x - 2, y - 3),
		);
	};
	if (view === "side") {
		let x = 21 + lunge - (isHurt ? 2 : 0);
		drawSpiderLegs(figure, { ...legs, at: [x + 2, 20 + sink] }, moment, -1);
		figure.draw(ball(x - 6, 15 + sink, 9, 7.4, "abc"));
		mark(Math.round(x - 7), 15 + sink);
		drawSpiderLegs(figure, { ...legs, at: [x, 21 + sink] }, moment, 1);
		figure.head([x + 3, 21 + sink], () => {
			figure.draw(ball(x + 7, 19 + sink, 5.4, 4.8, "abc"));
			figure.draw(
				limb(
					[
						[x + 11, 21 + sink],
						[x + 12, 24.5 + sink],
					],
					1,
					0.6,
					"w",
				),
			);
			if (isHurt) figure.mark(pixels(["o.o", ".o.", "o.o"], x + 7, 17 + sink));
			else figure.mark(pixels(["ox.o", "xx.x", "...."], x + 7, 17 + sink));
		});
		return figure;
	}
	let isUp = view === "up";
	let head: Point = [22, isUp ? 11 + sink - lunge : 22 + sink + lunge * 0.7];
	let belly: Point = [22, isUp ? 19 + sink - lunge : 13 + sink];
	for (let side of [-1, 1]) {
		drawSpiderLegs(figure, { ...legs, at: [22, 18 + sink] }, moment, side);
	}
	let drawFace = (): void => {
		figure.draw(ball(head[0], head[1], 5.6, 4.8, "abc"));
		if (isUp) return;
		figure.draw(
			limb(
				[
					[head[0] - 2, head[1] + 4],
					[head[0] - 1.5, head[1] + 6.5],
				],
				1,
				0.7,
				"w",
			),
			limb(
				[
					[head[0] + 2, head[1] + 4],
					[head[0] + 1.5, head[1] + 6.5],
				],
				1,
				0.7,
				"w",
			),
		);
		if (isHurt) drawEyes(figure, [head[0], head[1] - 2], moment, [], 1);
		else {
			figure.mark(
				pixels(["x.x..x.x", ".xx..xx.", ".xx..xx."], head[0] - 4, Math.round(head[1] - 2)),
			);
		}
	};
	let neck: Point = [22, head[1] + (isUp ? 5 : -3)];
	if (isUp) figure.head(neck, drawFace);
	figure.draw(ball(belly[0], belly[1], 9, 8.4, "abc"));
	mark(22, Math.round(belly[1]));
	if (!isUp) figure.head(neck, drawFace);
	return figure;
}

/** The spider of the buried forest. */
export const spider: CreatureDrawing = {
	width: 44,
	height: 34,
	feet: [22, 30],
	shadow: 1.3,
	rest: "back",
	draw: drawSpider,
	palettes: coatsOf({
		a: "#a87cb8",
		b: "#6c4480",
		c: "#40284c",
		d: "#ffd0a0",
		e: "#f06848",
		f: "#983028",
		x: "#ff5040",
	}),
};
