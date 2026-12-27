/**
 * The Ice Giant: a mountain with fists. Shoulders of broken ice twice as wide as a person, a head sunk between them,
 * and a beard of icicles; it lifts both arms and a foot before it lets them down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The size of its drawing and the place of its feet. */
const FRAME = { width: 92, height: 82 } as const;
const FEET: Point = [46, 74];

/** A rock of ice with flat faces, lit from the upper left. */
function drawRock(figure: Figure, [x, y]: Point, wide: number, tall: number): void {
	figure.draw(
		flat(
			[
				[x - wide, y + tall * 0.4],
				[x - wide * 0.8, y - tall * 0.6],
				[x - wide * 0.1, y - tall],
				[x + wide * 0.8, y - tall * 0.5],
				[x + wide, y + tall * 0.5],
				[x + wide * 0.3, y + tall],
				[x - wide * 0.5, y + tall * 0.9],
			],
			"b",
		),
		flat(
			[
				[x - wide * 0.8, y - tall * 0.6],
				[x - wide * 0.1, y - tall],
				[x + wide * 0.5, y - tall * 0.65],
				[x - wide * 0.1, y - tall * 0.2],
			],
			"a",
		),
		flat(
			[
				[x + wide * 0.8, y - tall * 0.5],
				[x + wide, y + tall * 0.5],
				[x + wide * 0.3, y + tall],
				[x + wide * 0.2, y],
			],
			"c",
		),
	);
}

/** The spikes on its back and its shoulders, which are gone once its shell has broken. */
function drawSpikes(
	figure: Figure,
	places: ReadonlyArray<readonly [number, number, number, number]>,
): void {
	for (let [x, y, lean, tall] of places)
		figure.draw(
			flat(
				[
					[x - 3.6, y],
					[x + lean, y - tall],
					[x + 3.6, y],
				],
				"i",
			),
			flat(
				[
					[x + 0.4, y],
					[x + lean, y - tall],
					[x + 3.6, y],
				],
				"j",
			),
		);
}

/** The head: a heavy brow, two cold eyes and a beard of icicles. */
function drawHead(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust, view }: Moment): void {
	for (let [index, tall] of [7, 10, 7].entries())
		drawSpikes(figure, [[x + (index - 1) * 5, y - 4, (index - 1) * 2, tall]]);
	figure.draw(ball(x, y, 8, 7.4, "abc"));
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x - 3, y - 3],
					[x + 1, y + 1],
					[x - 1, y + 5],
				],
				0.7,
				0.6,
				"c",
			),
		);
		return;
	}
	let way = view === "side" ? 3 : 0;
	for (let [index, tall] of [6, 9, 11, 9, 6].entries()) {
		let at = x + way + (index - 2) * 3;
		figure.draw(
			flat(
				[
					[at - 1.9, y + 3],
					[at + 1.9, y + 3],
					[at + 0.3, y + 3 + tall],
				],
				index < 3 ? "i" : "j",
			),
		);
	}
	figure.draw(
		limb(
			[
				[x - 6.4 + way, y - 1.6],
				[x + way, y - 0.4],
				[x + 6.4 + way * 0.7, y - 1.6],
			],
			1.7,
			1.7,
			"ab",
		),
	);
	let lit = isHurt || isTired ? "k" : "x";
	let eye = ["kkk", `k${lit}${lit}`];
	let top = Math.round(y + 0.6);
	if (view === "side") figure.mark(pixels(eye, Math.round(x + 3), top));
	else
		figure.mark(
			pixels(eye, Math.round(x - 5), top),
			pixels(["kkk", `${lit}${lit}k`], Math.round(x + 2), top),
		);
	if (thrust !== 0) figure.mark(ball(x + way, y + 5, 2.6, 1.6, "k"));
}

/** Draws it in a moment. */
function drawGiant(moment: Moment): Figure {
	let { isBare, isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let isRaised = thrust < 0 && !isHurt;
	let push = isSide ? thrust * 3 : 0;
	let [x, y] = [46 + push, 46 + sink + (thrust > 0 ? 3 : 0)];
	for (let side of [-1, 1]) {
		let stride = Math.max(0, step * side) * 2.5;
		let lifted = isRaised && side === 1 ? 7 : stride;
		let foot: Point = [46 + side * (isSide ? 5 + step * 3 : 10), 70 - lifted];
		figure.draw(limb([[x + side * (isSide ? 3 : 8), y + 10], foot], 6, 5.4, "abc"));
		figure.draw(ball(foot[0] + (isSide ? 2 : 0), foot[1] + 1, 7.4, 3.8, "abc"));
	}
	let drawArm = (side: number): void => {
		let shoulder: Point = [x + side * (isSide ? 3 : 19), y - 9];
		let hand = choose<Point>(
			[shoulder[0] + side * 4 + (isSide ? 5 : 0), y + 14 + step * side],
			[isRaised, [shoulder[0] - side * 3 + (isSide ? side * 9 + 11 : 0), y - 30 + thrust]],
			[
				thrust > 0,
				[shoulder[0] - side * (isSide ? 0 : 6) + (isSide ? 17 : 0), view === "up" ? y + 6 : y + 20],
			],
			[isHurt, [shoulder[0] + side * 9 + (isSide ? 3 : 0), y + 6]],
			[isTired, [shoulder[0] + side * 2 + (isSide ? 6 : 0), y + 19]],
		);
		let elbow: Point = [
			(shoulder[0] + hand[0]) / 2 + (isSide ? -3 : side * 4),
			(shoulder[1] + hand[1]) / 2,
		];
		figure.draw(limb([shoulder, elbow, hand], 5, 4.4, "abc"));
		drawRock(figure, hand, 7.4, 6.6);
	};
	/** The square block it holds over its head, for the floor or for whoever keeps away. */
	let lift = (): void => {
		if (!isRaised) return;
		let [at, top, half] = [x + (isSide ? 11 : 0), y - 46, isSide ? 14 : 18];
		figure.draw(
			flat(
				[
					[at - half, top + 5],
					[at + half, top + 5],
					[at + half, top + 17],
					[at - half, top + 17],
				],
				"j",
			),
			flat(
				[
					[at - half + 4, top],
					[at + half + 2, top],
					[at + half, top + 5],
					[at - half, top + 5],
				],
				"i",
			),
			flat(
				[
					[at + half - 6, top + 5],
					[at + half, top + 5],
					[at + half, top + 17],
					[at + half - 6, top + 17],
				],
				"b",
			),
		);
		figure.mark(
			limb(
				[
					[at - 7, top + 8],
					[at - 2, top + 11],
					[at - 5, top + 15],
				],
				0.7,
				0.6,
				"b",
			),
		);
	};
	let sides = isSide ? [1] : [-1, 1];
	if (isSide) drawArm(-1);
	if (view === "up" && !isBare) for (let side of sides) if (thrust > 0) drawArm(side);
	figure.draw(
		flat(
			[
				[x - (isSide ? 13 : 20), y - 10],
				[x - 8, y - 18],
				[x + 8, y - 18],
				[x + (isSide ? 13 : 20), y - 10],
				[x + (isSide ? 11 : 15), y + 6],
				[x + 9, y + 15],
				[x - 9, y + 15],
				[x - (isSide ? 11 : 15), y + 6],
			],
			"b",
		),
		flat(
			[
				[x - (isSide ? 13 : 20), y - 10],
				[x - 8, y - 18],
				[x + 5, y - 18],
				[x - 4, y - 6],
				[x - 13, y - 2],
			],
			"a",
		),
		flat(
			[
				[x + (isSide ? 13 : 20), y - 10],
				[x + (isSide ? 11 : 15), y + 6],
				[x + 9, y + 15],
				[x + 2, y + 15],
				[x + 9, y - 2],
			],
			"c",
		),
	);
	figure.mark(
		limb(
			[
				[x - 4, y - 5],
				[x - 1, y + 2],
				[x - 6, y + 9],
			],
			0.8,
			0.6,
			"j",
		),
		limb(
			[
				[x - 1, y + 2],
				[x + 5, y + 6],
			],
			0.7,
			0.6,
			"j",
		),
	);
	figure.draw(
		flat(
			[
				[x - 11, y + 9],
				[x + 11, y + 9],
				[x + 9, y + 17],
				[x + 3, y + 14],
				[x - 2, y + 18],
				[x - 9, y + 15],
			],
			"e",
		),
	);
	figure.mark(
		limb(
			[
				[x - 10, y + 10],
				[x + 10, y + 10],
			],
			1,
			1,
			"d",
		),
	);
	for (let side of isSide ? [0] : [-1, 1]) {
		let at: Point = [x + side * 18, y - 13];
		if (!isBare)
			drawSpikes(figure, [
				[at[0] - side * 2, at[1] - 4, side * 3 - (isSide ? 6 : 0), 12],
				[at[0] + side * 5 + (isSide ? 5 : 0), at[1] - 1, side * 6, 9],
			]);
		drawRock(figure, at, isSide ? 10 : 9, 8);
	}
	let head: Point = [x + (isSide ? 6 + (isHurt ? -3 : 0) : 0), y - 17 + (isTired ? 3 : 0)];
	figure.head([head[0], head[1] + 7], () => drawHead(figure, head, moment));
	if (isSide) drawArm(1);
	else if (view !== "up" || thrust <= 0 || isBare) for (let side of sides) drawArm(side);
	lift();
	return figure;
}

/** The Ice Giant. */
export const ICE_GIANT: StyleCreature = {
	head: 62,
	thrown: { "giant-block": "lair/block" },
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2.4,
		rest: "flat",
		draw: drawGiant,
		palettes: coatsOf({
			a: "#d8f4fc",
			b: "#88b8dc",
			c: "#4c74a8",
			d: "#c8a878",
			e: "#7c5c54",
			i: "#f8ffff",
			j: "#a8e4f4",
			k: "#1c2848",
			x: "#fff088",
		}),
	},
};
