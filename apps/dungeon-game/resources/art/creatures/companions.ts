/**
 * The animals nature calls. All of them wear a garland of new leaves with a flower and have warm coats and
 * green eyes, so nobody takes one for the beasts of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import type { CreatureDrawing, Moment } from "./creature";
import type { Point } from "./figure";

import { drawWolf, WOLVES } from "./beast";
import { coatsOf } from "./creature";
import { ball, curve, Figure, flat, limb, pixels } from "./figure";

/** The colors of the garland and of the eyes, the same in every animal and every coat. */
const GROVE: Palette = { g: "#c4f468", G: "#6cc444", k: "#3c8438", y: "#fff0a0", x: "#7dff8c" };

/** The four coats of an animal, which keeps its garland in all of them. */
function coatOf(common: Palette): CreatureDrawing["palettes"] {
	let kept = { ...GROVE, ...common };
	return coatsOf(kept, { strong: kept, rare: kept, "rare-strong": kept });
}

/** A garland along a line, with a leaf to each side in turn and a flower on it. */
function drawGarland(figure: Figure, joints: ReadonlyArray<Point>, flower: Point): void {
	let line = curve(joints);
	figure.draw(limb(line, 1.5, 1.5, "Gk"));
	for (let [index, [x, y]] of line.entries()) {
		if (index % 2 === 1) continue;
		let side = index % 4 === 0 ? 1 : -1;
		figure.draw(ball(x + side * 1.1, y + 0.4, 1.9, 1.5, index % 3 === 0 ? "gG" : "gGk"));
	}
	figure.draw(ball(flower[0], flower[1], 1.6, 1.6, "y"));
}

/** Where the neck of the wolf is, which goes down and forward with it. */
function garlandOfWolf({ sink, thrust, view }: Moment): { joints: Point[]; flower: Point } {
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	if (view === "down") {
		let y = 24.5 + sink * 0.6 + crouch * 2.4 + leap * 3;
		return {
			joints: [
				[14.5, y - 3],
				[18, y + 1.4],
				[22, y + 2.6],
				[26, y + 1.4],
				[29.5, y - 3],
			],
			flower: [26.5, y + 1],
		};
	}
	if (view === "up") {
		let y = 15 + sink + crouch * 2 - leap * 2.6;
		return {
			joints: [
				[15, y - 1],
				[18.5, y + 1.6],
				[22, y + 2.2],
				[25.5, y + 1.6],
				[29, y - 1],
			],
			flower: [18, y + 1.2],
		};
	}
	let [x, y] = [25 + leap * 2 - crouch * 2.4, 17 + sink - leap * 2.6 + crouch * 2.6];
	return {
		joints: [
			[x - 2, y - 6.4],
			[x - 1, y - 2],
			[x + 1.4, y + 2.4],
			[x + 4.6, y + 5],
		],
		flower: [x + 0.4, y + 0.6],
	};
}

/** The wolf nature calls, of the build of the ones in the caves. */
export const groveWolf: CreatureDrawing = {
	...WOLVES,
	draw: (moment) => {
		let figure = drawWolf(moment, false);
		let { flower, joints } = garlandOfWolf(moment);
		drawGarland(figure, joints, flower);
		return figure;
	},
	palettes: coatOf({
		a: "#e0ac74",
		b: "#a87048",
		c: "#68402c",
		d: "#fff0d8",
		r: "#d85858",
	}),
};

/** Where the body of the hawk is: high in the air, and by the floor as it dives. */
function heightOf({ isHurt, isTired, pose, sink, thrust }: Moment): number {
	if (pose === "fall") return 29 + sink;
	let dives = Math.max(0, thrust) * 10;
	let climbs = Math.min(0, thrust) * 4;
	return 20 + sink * 1.5 + dives + climbs + (isHurt ? 5 : 0) + (isTired ? 3 : 0);
}

/** How far up its wings are, from -1 to 1: they beat in the air, and close behind it as it dives. */
function beatOf({ frame, isHurt, pose, thrust }: Moment): number {
	if (thrust > 0) return 1;
	if (pose === "signal") return frame === 0 ? 0.4 : 0.9;
	if (isHurt) return -0.5;
	if (pose === "walk") return [0.9, 0.1, -0.7, 0.1][frame] ?? 0;
	return frame === 0 ? 0.55 : -0.35;
}

/** A wing from its shoulder to a side: the arm, the dark feathers that end it, and the pale ones under it. */
function drawWing(
	figure: Figure,
	[x, y]: Point,
	{ side, up, wide }: { side: number; up: number; wide: number },
): void {
	let wrist: Point = [x + side * wide * 0.5, y - 3 - up * 6];
	let tip: Point = [x + side * wide, y - up * 9 + 1];
	let ends: Point[] = [0.96, 0.82, 0.66, 0.48, 0.3].map((share, index) => [
		x + side * wide * share,
		y - up * (9 - index * 2.2) + 3 + index * 1.1,
	]);
	let roots: Point[] = ends.map((_, index) => {
		let share = 1 - index / 4;
		return [x + (wrist[0] - x) * (0.3 + share * 0.7), y + (wrist[1] - y) * (0.3 + share * 0.7)];
	});
	figure.draw(
		flat([[x, y - 2], wrist, tip, ends[1]!, ends[3]!, [x + side * 1.5, y + 5]], "b"),
		...ends.map((end, index) => limb([roots[index]!, end], 2, 1.7, "b")),
		...ends.map(([left, top]) => ball(left, top + 0.4, 1.7, 1.5, "c")),
		limb(
			ends.map((end, index): Point => {
				let root = roots[index]!;
				return [root[0] + (end[0] - root[0]) * 0.55, root[1] + (end[1] - root[1]) * 0.55 + 0.6];
			}),
			0.8,
			0.8,
			"d",
		),
		limb([[x, y - 0.6], wrist, tip], 2.1, 1.2, "ab"),
	);
}

/** The head of the hawk from the side or the front: a pale face, a hooked beak and an eye of light. */
function drawHawkHead(figure: Figure, [x, y]: Point, { isHurt, isTired, view }: Moment): void {
	figure.head([x, y + 3], () => {
		figure.draw(ball(x, y, 4.8, 4.5, "abc"));
		if (view === "up") return;
		let eye = isHurt || isTired ? ["oo"] : ["ox", "ox"];
		if (view === "side") {
			figure.mark(ball(x + 1.6, y + 1.2, 3, 2.7, "D"));
			figure.draw(
				limb(
					[
						[x + 4, y],
						[x + 6.6, y + 0.8],
						[x + 6.4, y + 3],
					],
					1.5,
					0.6,
					"yY",
				),
			);
			figure.mark(pixels(eye, Math.round(x + 1), Math.round(y - 1)));
			return;
		}
		figure.mark(ball(x, y + 1.6, 3.8, 2.6, "D"));
		figure.draw(
			limb(
				[
					[x, y + 1],
					[x, y + 3.6],
				],
				1.4,
				0.6,
				"yY",
			),
		);
		figure.mark(pixels(isHurt || isTired ? ["oo"] : ["xo"], Math.round(x - 4), Math.round(y - 1)));
		figure.mark(pixels(isHurt || isTired ? ["oo"] : ["ox"], Math.round(x + 2), Math.round(y - 1)));
	});
}

/** The talons, tucked in the air and open ahead of the hawk as it dives. */
function drawTalons(figure: Figure, [x, y]: Point, reach: Point, thrust: number): void {
	let out = Math.max(0, thrust);
	for (let leg of [-1.8, 1.8]) {
		let foot: Point = [x + leg + reach[0] * out, y + 2 + reach[1] * out];
		figure.draw(limb([[x + leg, y], foot], 1.3, 1, "yY"));
		if (out > 0)
			for (let claw of [-1.6, 1.6])
				figure.draw(limb([foot, [foot[0] + claw, foot[1] + 2]], 0.8, 0.4, "Y"));
	}
}

/** The hawk from the side: it leans into its dive with the talons first. */
function drawHawkSide(figure: Figure, moment: Moment): void {
	let { thrust } = moment;
	let y = heightOf(moment);
	let lean = Math.max(0, thrust);
	let x = 28;
	let up = beatOf(moment);
	drawWing(figure, [x + 1, y - 1], { side: lean > 0 ? -0.7 : 0.55, up: up * 0.9, wide: 17 });
	figure.draw(
		flat(
			[
				[x - 5, y - 1 - lean * 2],
				[x - 17, y + 2 - lean * 8],
				[x - 16, y + 6 - lean * 8],
				[x - 4, y + 4],
			],
			"c",
		),
	);
	figure.draw(
		flat(
			[
				[x - 14, y + 1.6 - lean * 7],
				[x - 17, y + 2 - lean * 8],
				[x - 16, y + 6 - lean * 8],
				[x - 13, y + 5.4 - lean * 7],
			],
			"d",
		),
	);
	drawTalons(figure, [x + 1, y + 4], [7, 4], thrust);
	figure.draw(ball(x, y + 1, 8.4, 5.6, "abc"), ball(x + 2.5, y + 2.6, 5.4, 3.6, "D"));
	figure.mark(pixels(["d.d", ".d.", "d.d"], x + 1, Math.round(y + 2)));
	let head: Point = [x + 9, y - 4 + lean * 4];
	drawHawkHead(figure, head, moment);
	drawGarland(
		figure,
		[
			[head[0] - 5, head[1] + 1],
			[head[0] - 3, head[1] + 4],
			[head[0] + 1, head[1] + 6],
		],
		[head[0] - 2, head[1] + 5],
	);
	drawWing(figure, [x - 1, y - 1], { side: -1, up, wide: 19 });
}

/** The hawk from the front or from behind, with both wings open. */
function drawHawkFront(figure: Figure, moment: Moment): void {
	let { thrust, view } = moment;
	let isUp = view === "up";
	let y = heightOf(moment);
	let up = beatOf(moment);
	let wide = thrust > 0 ? 17 : 22;
	let wings = () => {
		for (let side of [-1, 1]) drawWing(figure, [28 + side * 3, y - 1], { side, up, wide });
	};
	if (!isUp) wings();
	let tail = isUp ? 10 : 7;
	figure.draw(
		flat(
			[
				[25, y + 4],
				[22, y + 4 + tail],
				[34, y + 4 + tail],
				[31, y + 4],
			],
			"c",
		),
	);
	figure.draw(
		flat(
			[
				[22.6, y + 2 + tail],
				[22, y + 4 + tail],
				[34, y + 4 + tail],
				[33.4, y + 2 + tail],
			],
			"d",
		),
	);
	if (!isUp || thrust > 0) drawTalons(figure, [28, y + 5], [0, isUp ? -1 : 5], thrust);
	figure.draw(ball(28, y + 1, 6, 6.6, "abc"));
	if (isUp) wings();
	else {
		figure.mark(ball(28, y + 2.4, 4.4, 4.6, "D"));
		figure.mark(pixels(["d..d", ".dd.", "d..d"], 26, Math.round(y + 2)));
	}
	let head = y - 7 + Math.max(0, thrust) * (isUp ? -1 : 2);
	drawHawkHead(figure, [28, head], moment);
	drawGarland(
		figure,
		[
			[23.4, head + 5],
			[28, head + 7.6],
			[32.6, head + 5],
		],
		[30.4, head + 7.2],
	);
}

/** The hawk nature calls, high over its place except as it dives. */
export const groveHawk: CreatureDrawing = {
	width: 56,
	height: 50,
	feet: [28, 43],
	shadow: 0.8,
	rest: "back",
	draw: (moment) => {
		let figure = new Figure(56, 50);
		if (moment.view === "side") drawHawkSide(figure, moment);
		else drawHawkFront(figure, moment);
		return figure;
	},
	palettes: coatOf({
		a: "#dc9458",
		b: "#a05c38",
		c: "#6c3828",
		d: "#d8b088",
		D: "#fff0d8",
		Y: "#d08828",
	}),
};
