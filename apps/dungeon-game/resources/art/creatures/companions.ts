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

/** A leg of the bear: a thick pillar with a paw and its pale claws, toward a side. */
function drawPaw(figure: Figure, from: Point, to: Point, side: number): void {
	figure.draw(
		limb([from, to], 4.6, 3.8, "abc"),
		ball(to[0] + side * 1.2, to[1] + 1, 4.4, 2.9, "bc"),
	);
	for (let claw of [-1, 1]) {
		figure.mark(
			ball(
				to[0] + side * 4 + (side === 0 ? claw * 2.4 : 0),
				to[1] + 1.6 + (side === 0 ? 0.8 : claw * 1.1),
				0.8,
				0.7,
				"D",
			),
		);
	}
}

/** The face of the bear: a wide head with round ears, a pale muzzle and a black nose. */
function drawBearHead(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, thrust, view }: Moment,
): void {
	let isRoaring = thrust !== 0 && !isHurt;
	let isShut = isHurt || isTired;
	figure.head([x, y + 5], () => {
		let ears = view === "side" ? [-5, 1.5] : [-6.4, 6.4];
		for (let ear of ears)
			figure.draw(ball(x + ear, y - 6.4, 2.9, 2.8, "bc"), ball(x + ear, y - 6, 1.3, 1.3, "D"));
		figure.draw(ball(x, y, 8.4, 7.4, "abc"));
		if (view === "up") return;
		if (view === "side") {
			figure.draw(ball(x + 6.6, y + 2.2, 4.6, 3.4, "Dd"));
			figure.mark(ball(x + 10, y + 0.8, 1.7, 1.4, "n"));
			if (isRoaring) figure.mark(pixels(["wrrw", ".rr."], Math.round(x + 5), Math.round(y + 3)));
			figure.mark(pixels(isShut ? ["oo"] : ["xo", "xo"], Math.round(x + 1), Math.round(y - 2)));
			return;
		}
		figure.draw(ball(x, y + 3.2, 4.8, 3.5, "Dd"));
		figure.mark(ball(x, y + 1.6, 2, 1.4, "n"));
		if (isRoaring) figure.mark(pixels(["wrrw", ".rr."], Math.round(x - 2), Math.round(y + 4)));
		figure.mark(pixels(isShut ? ["oo"] : ["ox", "ox"], Math.round(x - 5), Math.round(y - 2)));
		figure.mark(pixels(isShut ? ["oo"] : ["xo", "xo"], Math.round(x + 3), Math.round(y - 2)));
	});
}

/** The bear from the side: it stands up before its blow, and drops with its whole weight on a paw. */
function drawBearSide(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust } = moment;
	let rears = Math.max(0, -thrust) * (isHurt ? 0.4 : 1);
	let drops = Math.max(0, thrust);
	let y = 27 + sink;
	let hips: Point = [20 + rears * 3, y + 1];
	let chest: Point = [34 - rears * 5 + drops * 3, y - rears * 10 + drops * 2];
	let paw = (side: number): Point => {
		let stands: Point = [36 + step * side * 4, 39];
		let up: Point = [43, y - 13 - side * 2];
		let down: Point = [47, 38 - side];
		if (drops > 0) return down;
		return [stands[0] + (up[0] - stands[0]) * rears, stands[1] + (up[1] - stands[1]) * rears];
	};
	drawPaw(figure, [hips[0] + 3, y + 5], [hips[0] + 4 + step * 3, 39], 1);
	drawPaw(figure, [chest[0] + 2, chest[1] + 4], paw(-1), 1);
	figure.draw(ball(hips[0] - 11, y - 3, 2.8, 2.6, "bc"));
	figure.draw(
		ball(hips[0], hips[1], 11.5, 10.4, "abc"),
		limb([hips, [chest[0], chest[1]]], 9.6, 9.4, "abc"),
		ball(chest[0] - 2, chest[1] - 3, 9.4, 8.6, "abc"),
	);
	drawPaw(figure, [hips[0] - 3, y + 5], [hips[0] - 4 - step * 3, 39.6], 1);
	let head: Point = [
		chest[0] + 9 + drops * 2,
		chest[1] - 5 - rears * 3 + drops * 4 + (moment.isTired ? 3 : 0),
	];
	drawBearHead(figure, head, moment);
	drawPaw(figure, [chest[0], chest[1] + 4], paw(1), 1);
	drawGarland(
		figure,
		[
			[head[0] - 9, head[1] - 4],
			[head[0] - 8, head[1] + 3],
			[head[0] - 4, head[1] + 8.6],
			[head[0] + 1, head[1] + 9.4],
		],
		[head[0] - 5, head[1] + 7.4],
	);
}

/** The bear from the front or from behind, wide as a door. */
function drawBearFront(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust, view } = moment;
	let isUp = view === "up";
	let rears = Math.max(0, -thrust) * (isHurt ? 0.4 : 1);
	let drops = Math.max(0, thrust);
	let y = 26 + sink - rears * 6 + drops * 2;
	let x = 28;
	for (let side of [-1, 1])
		drawPaw(figure, [x + side * 7, y + 7], [x + side * 8, 39 - Math.max(0, -step * side) * 2], 0);
	let arms = () => {
		for (let side of [-1, 1]) {
			let rest: Point = [x + side * 11, 38.6 - Math.max(0, step * side) * 2.4];
			let up: Point = [x + side * 16, y - 9];
			let down: Point = [x + side * 7, isUp ? y - 4 : 41];
			let to: Point =
				drops > 0
					? down
					: [rest[0] + (up[0] - rest[0]) * rears, rest[1] + (up[1] - rest[1]) * rears];
			drawPaw(figure, [x + side * 10.5, y], to, 0);
		}
	};
	if (isUp) arms();
	figure.draw(ball(x, y + 1, 13.4, 12.4, "abc"));
	if (isUp) figure.draw(ball(x, y + 11, 3, 2.6, "bc"));
	else {
		if (rears > 0.3) figure.mark(ball(x, y + 4, 7, 6.4, "d"));
		arms();
	}
	let head: Point = [
		x,
		y - (isUp ? 9 : 5) + drops * (isUp ? -2 : 3) - rears * 3 + (moment.isTired ? 3 : 0),
	];
	let garland = () =>
		drawGarland(
			figure,
			[
				[x - 9, head[1] + 4],
				[x - 5, head[1] + 8],
				[x, head[1] + 9.4],
				[x + 5, head[1] + 8],
				[x + 9, head[1] + 4],
			],
			[x + 5, head[1] + 7.6],
		);
	if (isUp) {
		drawBearHead(figure, head, moment);
		garland();
		return;
	}
	garland();
	drawBearHead(figure, head, moment);
}

/** The bear nature calls. */
export const groveBear: CreatureDrawing = {
	width: 58,
	height: 50,
	feet: [28, 42],
	shadow: 1.7,
	rest: "flat",
	draw: (moment) => {
		let figure = new Figure(58, 50);
		if (moment.view === "side") drawBearSide(figure, moment);
		else drawBearFront(figure, moment);
		return figure;
	},
	palettes: coatOf({
		a: "#b07c44",
		b: "#80502c",
		c: "#543224",
		d: "#c49460",
		D: "#ecd09c",
		n: "#2c1a1c",
		r: "#d85858",
	}),
};

/** An antler of gold from its root, with three points and a new leaf. */
function drawAntler(figure: Figure, [x, y]: Point, side: number, lean: number): void {
	let bend: Point = [x + side * 4 + lean * 3, y - 5 + lean * 2];
	let top: Point = [x + side * 6.4 + lean * 6, y - 11.4 + lean * 4];
	figure.draw(
		limb([[x, y], bend, top], 1.2, 0.8, "yY"),
		limb([bend, [bend[0] + side * 4.4 + lean * 3, bend[1] - 2.4]], 0.9, 0.6, "yY"),
		limb(
			[
				[x + side * 1.6, y - 2.4],
				[x + side * 0.4 + lean * 4, y - 7],
			],
			0.8,
			0.6,
			"yY",
		),
	);
	figure.draw(ball(top[0] - side * 2, top[1] + 3.4, 1.6, 1.2, "gG"));
}

/** The head of the stag, narrow and calm, under its antlers. */
function drawStagHead(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, thrust, view }: Moment,
): void {
	let isShut = isHurt || isTired;
	let lean = view === "side" ? Math.max(0, thrust) : 0;
	let antlers = () => {
		if (view === "side") {
			drawAntler(figure, [x - 1, y - 3], -0.5, lean);
			drawAntler(figure, [x + 1, y - 3], 0.7, lean);
		} else for (let side of [-1, 1]) drawAntler(figure, [x + side * 2, y - 3.6], side, 0);
	};
	figure.head([x, y + 3], () => {
		antlers();
		if (view === "side") {
			figure.draw(
				limb(
					[
						[x - 2, y - 1.4],
						[x - 6, y - 2.6],
					],
					1.5,
					0.7,
					"bc",
				),
			);
			figure.draw(
				limb(
					[
						[x, y],
						[x + 6 - lean * 1.5, y + 3 + lean * 2.4],
					],
					4,
					2.2,
					"abc",
				),
			);
			figure.mark(pixels(["n"], Math.round(x + 7 - lean * 1.5), Math.round(y + 2 + lean * 2.4)));
			figure.mark(pixels(isShut ? ["oo"] : ["ox", "ox"], Math.round(x), Math.round(y - 1)));
			return;
		}
		for (let side of [-1, 1])
			figure.draw(
				limb(
					[
						[x + side * 3, y - 1],
						[x + side * 8, y - 2.4],
					],
					1.7,
					0.8,
					"bc",
				),
			);
		figure.draw(ball(x, y, 4.6, 4.8, "abc"));
		if (view === "up") return;
		figure.draw(
			limb(
				[
					[x, y + 1],
					[x, y + 5.4],
				],
				3.2,
				2.1,
				"ab",
			),
		);
		figure.mark(pixels(["nn"], Math.round(x - 1), Math.round(y + 5)));
		figure.mark(pixels(isShut ? ["oo"] : ["o", "x"], Math.round(x - 4), Math.round(y - 1)));
		figure.mark(pixels(isShut ? ["oo"] : ["o", "x"], Math.round(x + 3), Math.round(y - 1)));
	});
}

/** A thin leg of the stag that ends in a hoof of gold. */
function drawHoof(figure: Figure, from: Point, knee: Point, to: Point): void {
	figure.draw(limb([from, knee, to], 2.1, 1.1, "abc"));
	figure.draw(ball(to[0] + 0.3, to[1] + 1, 1.7, 1.3, "Y"));
}

/** The stag from the side: it stands tall, and lowers its antlers to strike. */
function drawStagSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let gathers = Math.max(0, -thrust);
	let lunges = Math.max(0, thrust);
	let y = 34 + sink;
	let x = 26 + lunges * 3 - gathers * 2;
	for (let [hip, way] of [
		[-7.4, -1],
		[7.6, 1],
	] as const) {
		let swing = step * way * 4 + (way > 0 ? lunges * 3 : -lunges * 2);
		drawHoof(
			figure,
			[x + hip + 2, y + 3],
			[x + hip + 2 + swing * 0.4, 42],
			[x + hip + 2 + swing, 48],
		);
	}
	figure.draw(ball(x - 12, y - 3.4, 2.4, 2.8, "ab"));
	figure.draw(
		ball(x - 5.4, y - 0.4, 8, 6.6, "abc"),
		limb(
			[
				[x - 5, y],
				[x + 7, y - 0.8],
			],
			6,
			6.4,
			"abc",
		),
	);
	for (let [hip, way] of [
		[-7.4, 1],
		[7.6, -1],
	] as const) {
		let lifts = way < 0 ? gathers * 6 : 0;
		let swing = step * way * 4 + (way < 0 ? lunges * 3 : -lunges * 2);
		drawHoof(
			figure,
			[x + hip, y + 3],
			[x + hip + swing * 0.4 + lifts * 0.6, 42 - lifts * 0.5],
			[x + hip + swing, 48.6 - lifts],
		);
	}
	let head: Point = [
		x + 14 + lunges * 4 - gathers * 1.5 - (isHurt ? 2 : 0),
		y - 15 + lunges * 11 - gathers * 1.5 + (isTired ? 5 : 0),
	];
	figure.draw(
		limb(
			curve([
				[x + 7, y - 2],
				[x + 11 + lunges, y - 7 + lunges * 3],
				[head[0] - 1, head[1] + 2],
			]),
			4.8,
			3.2,
			"abc",
		),
	);
	let neck: Point = [(x + 9 + head[0]) / 2, (y - 5 + head[1]) / 2 + 2];
	drawGarland(
		figure,
		[
			[neck[0] - 5, neck[1] - 1],
			[neck[0] - 1.4, neck[1] + 3.4],
			[neck[0] + 4, neck[1] + 4],
		],
		[neck[0] + 0.6, neck[1] + 4],
	);
	drawStagHead(figure, head, moment);
}

/** The stag from the front or from behind. */
function drawStagFront(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust, view } = moment;
	let isUp = view === "up";
	let gathers = Math.max(0, -thrust);
	let lunges = Math.max(0, thrust);
	let y = 34 + sink;
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 3 + (side > 0 && !isUp ? gathers * 6 : 0);
		drawHoof(
			figure,
			[28 + side * 4, y + 3],
			[28 + side * 4.6, 42 - lifted * 0.5],
			[28 + side * 4.6, 48.6 - lifted],
		);
	}
	let head: Point = [
		28,
		y - (isUp ? 14 : 13) + lunges * (isUp ? -3 : 10) - gathers * 1.5 + (isTired ? 5 : 0),
	];
	let garland = () =>
		drawGarland(
			figure,
			[
				[23, head[1] + 7],
				[25.4, head[1] + 10],
				[28, head[1] + 11],
				[30.6, head[1] + 10],
				[33, head[1] + 7],
			],
			[31, head[1] + 10],
		);
	let neck = limb(
		[
			[28, y - 2],
			[28, head[1] + 3],
		],
		5,
		3.4,
		"abc",
	);
	if (isUp) {
		figure.draw(neck);
		drawStagHead(figure, head, moment);
		garland();
		figure.draw(ball(28, y, 8, 8, "abc"));
		figure.mark(ball(28, y + 0.4, 2.6, 3.6, "a"), ball(28, y + 4.4, 1.6, 1.4, "b"));
		return;
	}
	figure.draw(ball(28, y, 7.6, 7.6, "abc"));
	figure.draw(neck);
	garland();
	drawStagHead(figure, head, moment);
}

/** The white stag nature calls. */
export const groveStag: CreatureDrawing = {
	width: 60,
	height: 58,
	feet: [28, 50],
	shadow: 1.2,
	rest: "flat",
	draw: (moment) => {
		let figure = new Figure(60, 58);
		if (moment.view === "side") drawStagSide(figure, moment);
		else drawStagFront(figure, moment);
		return figure;
	},
	palettes: coatOf({
		a: "#ffffff",
		b: "#d8e8e8",
		c: "#9cb4c4",
		y: "#ffe078",
		Y: "#d8a038",
		n: "#403848",
		x: "#48b868",
	}),
};
