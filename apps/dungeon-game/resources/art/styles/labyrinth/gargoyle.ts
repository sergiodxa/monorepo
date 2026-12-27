/**
 * The Gargoyle: grey stone hunched over its claws, with ears like a bat's, a beak of a jaw and wings that fold behind
 * it. The statue it pretends to be is the same drawing, so only its eyes tell them apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf, momentOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels } from "../../creatures/figure";

/** A wing from its shoulder: the bone, and the skin of stone in points below it. */
function drawWing(figure: Figure, [x, y]: Point, side: number, open: number): void {
	let wrist: Point = [x + side * (4 + open * 8), y - 11 - open * 2];
	let tips: Point[] = [
		[x + side * (7 + open * 13), y - 5 + open * 1],
		[x + side * (8 + open * 7), y + 4 + open * 1],
		[x + side * (5 + open * 2), y + 8],
	];
	let notch = (one: Point, other: Point): Point => [
		(one[0] + other[0]) / 2 - side * 2,
		(one[1] + other[1]) / 2 - 2,
	];
	figure.draw(
		flat(
			[
				[x, y],
				wrist,
				tips[0]!,
				notch(tips[0]!, tips[1]!),
				tips[1]!,
				notch(tips[1]!, tips[2]!),
				tips[2]!,
			],
			side < 0 ? "e" : "f",
		),
	);
	figure.draw(limb([[x, y], wrist, tips[0]!], 1.2, 0.7, "abc"));
	figure.mark(limb([wrist, tips[1]!], 0.6, 0.5, "c"));
}

/** The head: brow, ears and jaw, with eyes that only one that is alive has. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment, isStatue: boolean): void {
	let { isHurt, thrust, view } = moment;
	let isSide = view === "side";
	for (let side of isSide ? [-0.7] : [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 2, y - 3],
					[x + side * 8.4, y - 9.4],
					[x + side * 6, y + 0.6],
				],
				side < 0 ? "a" : "b",
			),
		);
	figure.draw(ball(x, y, 6, 5.4, "abc"));
	for (let side of isSide ? [0.8] : [-0.5, 0.5])
		figure.draw(
			flat(
				[
					[x + side * 4 - 1.4, y - 4],
					[x + side * 6, y - 9],
					[x + side * 4 + 1.6, y - 3.6],
				],
				"d",
			),
		);
	if (view === "up") return;
	let way = isSide ? 3.4 : 0;
	let jaw = Math.max(0, thrust) * 1.6;
	figure.draw(ball(x + way, y + 3.4 + jaw * 0.5, 4.2, 2.8 + jaw * 0.6, "abc"));
	figure.mark(
		limb(
			[
				[x + way - 2.6, y + 3.8],
				[x + way + 2.6, y + 3.8],
			],
			0.6 + jaw * 0.7,
			0.6 + jaw * 0.7,
			"o",
		),
		...[-1.8, 1.8].map((across): Shape =>
			limb(
				[
					[x + way + across, y + 3.4],
					[x + way + across, y + 5.2],
				],
				0.6,
				0.3,
				"d",
			),
		),
	);
	let eye = isStatue ? ["ooo", ".c."] : ["ooo", "xx."];
	if (isHurt) eye = ["o.o", ".o."];
	let mirrored = eye.map((row) => Array.from(row).reverse().join(""));
	let top = Math.round(y - 2);
	if (!isSide) figure.mark(pixels(eye, x - 4, top));
	figure.mark(pixels(mirrored, Math.round(isSide ? x + 2 : x + 1), top));
}

/** Draws it in a moment, crouched on its claws; the wings open to go up and to strike. */
function drawBody(figure: Figure, moment: Moment, isStatue: boolean): void {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let isSide = view === "side";
	let [x, ground] = [34, 44];
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let open = choose(
		0.12 + Math.abs(step) * 0.14 + gather * 0.85 + strike * 0.45,
		[isHurt, 0.6],
		[isTired, 0],
	);
	let chest: Point = [x + (isSide ? strike * 3 - gather : 0), ground - 13 + sink + gather * 1.6];
	let drawWings = (): void => {
		for (let side of isSide ? [-1] : [-1, 1])
			drawWing(figure, [chest[0] + side * 3, chest[1] - 2], side, open);
	};
	if (view !== "up") drawWings();
	if (isSide)
		figure.draw(
			limb(
				[
					[x - 4, ground - 6],
					[x - 11, ground - 4],
					[x - 14, ground - 9],
				],
				1.4,
				0.7,
				"bc",
			),
		);
	for (let side of [-1, 1]) {
		let far = isSide ? side * 2.6 - 1 : side * 5.4;
		let lift = Math.max(0, step * side) * 2;
		figure.draw(
			ball(x + far, ground - 5.4 - lift, 4, 4.4, "abc"),
			ball(x + far + (isSide ? 2.4 : side * 0.8), ground - 0.8 - lift, 3.4, 1.7, "bc"),
		);
	}
	figure.draw(ball(chest[0], chest[1], isSide ? 6.2 : 7.4, 8, "abc"));
	if (view !== "up")
		figure.mark(
			limb(
				[
					[chest[0] - 3 + (isSide ? 3 : 0), chest[1] + 1],
					[chest[0] + 3, chest[1] + 1],
				],
				0.5,
				0.5,
				"c",
			),
			limb(
				[
					[chest[0] - 2 + (isSide ? 3 : 0), chest[1] + 4],
					[chest[0] + 2.4, chest[1] + 4],
				],
				0.5,
				0.5,
				"c",
			),
		);
	for (let side of isSide ? [0.4] : [-1, 1]) {
		let shoulder: Point = [chest[0] + side * 6.4, chest[1] - 3];
		let hand: Point = [
			shoulder[0] + (isSide ? 3 + strike * 7 - gather * 2 : side * (1.6 + gather * 3 - strike * 2)),
			ground - 3 - gather * 15 - strike * (view === "up" ? 14 : 4),
		];
		figure.draw(
			limb(
				[shoulder, [(shoulder[0] + hand[0]) / 2 + side * 2, (shoulder[1] + hand[1]) / 2], hand],
				2.4,
				1.9,
				"abc",
			),
		);
		for (let claw of [-1.6, 0, 1.6])
			figure.mark(
				limb(
					[
						[hand[0] + claw, hand[1] + 1],
						[hand[0] + claw * 1.2, hand[1] + 3.2],
					],
					0.6,
					0.3,
					"d",
				),
			);
	}
	if (view === "up") drawWings();
	let head: Point = [
		chest[0] + choose(0, [isSide && isHurt, 1], [isSide, 4]),
		chest[1] - choose(9.6, [isTired, 7]) + strike * 1.4,
	];
	figure.head([chest[0], chest[1] - 5], () => drawFace(figure, head, moment, isStatue));
	if (view === "up")
		figure.mark(
			limb(
				[
					[chest[0], chest[1] - 3],
					[chest[0], chest[1] + 6],
				],
				0.6,
				0.6,
				"c",
			),
		);
	if (!isStatue) return;
	figure.draw(
		flat(
			[
				[x - 13, ground],
				[x + 13, ground],
				[x + 13, ground + 5],
				[x - 13, ground + 5],
			],
			"e",
		),
		flat(
			[
				[x - 13, ground],
				[x + 13, ground],
				[x + 11.4, ground + 1.6],
				[x - 11.4, ground + 1.6],
			],
			"a",
		),
	);
	figure.mark(
		limb(
			[
				[x - 9, ground + 3.4],
				[x + 9, ground + 3.4],
			],
			0.6,
			0.6,
			"f",
		),
	);
}

/** The room it is drawn in. */
const FRAME = { width: 68, height: 54 } as const;

/** Draws it as the statue it waits as, over its plinth. */
export function drawStatue(): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	drawBody(figure, momentOf("idle", 0, "down"), true);
	return figure;
}

/** Its colors: stone that has had moss on it for a long time. */
export const STONE = {
	a: "#c4c0c4",
	b: "#888490",
	c: "#545064",
	d: "#eae4d8",
	e: "#787484",
	f: "#4c485c",
	x: "#ff5030",
	o: "#1d1626",
} as const;

/** The Gargoyle. */
export const GARGOYLE: StyleCreature = {
	head: 34,
	hint: "labyrinth/statue",
	drawing: {
		...FRAME,
		feet: [34, 44],
		shadow: 1.1,
		rest: "flat",
		draw: (moment) => {
			let figure = new Figure(FRAME.width, FRAME.height);
			drawBody(figure, moment, false);
			return figure;
		},
		palettes: coatsOf(STONE),
	},
};
