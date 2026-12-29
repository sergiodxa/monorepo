/**
 * The Lamia: a guard in closed teal steel from the waist up, and from there down a thick snake in stripes of
 * coral and sand. She stands on her own coils, and strikes with the end of them or closes them around somebody.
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

/** The size of her picture, the middle of it, and where her coils rest. */
const SIZE = { width: 60, height: 60 } as const;
const MIDDLE = 28;
const FEET = 52;

/** Which of her two attacks a moment is of, by its phase: the sweep of her tail, or the ring she closes. */
const RING = 1;

/** The stripes of her tail along a line, coral and sand by turns, from its thick end to its thin one. */
function stripes(line: ReadonlyArray<Point>, from: number, to: number): Shape[] {
	let last = line.length - 1;
	let thick = (index: number): number => from + ((to - from) * index) / last;
	return line
		.slice(1)
		.map((end, index) =>
			limb([line[index]!, end], thick(index), thick(index + 1), index % 2 === 0 ? "abc" : "def"),
		);
}

/** The places of an arc of a coil, seen from above, between two angles from its right side. */
function arc([x, y]: Point, wide: number, from: number, to: number): Point[] {
	return Array.from({ length: 9 }, (_, index): Point => {
		let turn = ((from + ((to - from) * index) / 8) * Math.PI) / 180;
		return [x + Math.cos(turn) * wide, y + Math.sin(turn) * wide * 0.34];
	});
}

/** Her coils, one over the other, as far apart as she spreads them. */
export function drawCoils(figure: Figure, [x, y]: Point, spread: number): void {
	figure.draw(
		ball(x, y - 6, 12 + spread, 5, "c"),
		...stripes(arc([x, y - 7], 11 + spread, 180, 0), 4.6, 4.6),
	);
	figure.draw(
		ball(x, y - 12, 8 + spread * 0.4, 4, "f"),
		...stripes(arc([x, y - 12.4], 7.4 + spread * 0.4, 0, 180), 4, 4),
	);
}

/** The end of her tail, that leaves the coils and ends in a point. */
export function drawTail(figure: Figure, places: ReadonlyArray<Point>): void {
	figure.draw(
		...stripes(
			curve(places).filter((_, index) => index % 2 === 0),
			4.8,
			0.9,
		),
	);
}

/** One of her arms: a plate on the shoulder, the sleeve under it, a bracer that opens over the forearm and a fist. */
function drawArm(figure: Figure, shoulder: Point, elbow: Point, hand: Point): void {
	let middle: Point = [(shoulder[0] + elbow[0]) / 2, (shoulder[1] + elbow[1]) / 2];
	let long = Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1]) || 1;
	let [dx, dy] = [(hand[0] - elbow[0]) / long, (hand[1] - elbow[1]) / long];
	let at = (along: number, across: number): Point => [
		hand[0] + dx * along - dy * across,
		hand[1] + dy * along + dx * across,
	];
	figure.draw(
		flat(
			[at(-0.6, -1.4), at(0.6, -2.4), at(3, -2.2), at(3.2, 1.8), at(1, 2.2), at(-0.6, 1.4)],
			"s",
		),
		ball(...at(0.8, 2.2), 1.2, 1.2, "S"),
	);
	figure.draw(shaped([middle, elbow], [2.6, 1.4], "YZ"));
	figure.draw(flat([at(-long + 0.4, -3), at(-long + 0.4, 3), at(-0.2, 1.5), at(-0.2, -1.5)], "y"));
	figure.mark(limb([at(-long + 0.8, -2.6), at(-long + 0.8, 2.6)], 0.8, 0.8, "r"));
	figure.draw(
		ball(shoulder[0], shoulder[1] + 0.8, 4, 3.6, "r"),
		ball(shoulder[0], shoulder[1], 4, 3.2, "yY"),
	);
}

/** Where her elbows and her hands are from her shoulders, on the side each is on. */
function armOf({ frame, isHurt, isTired, phase, thrust }: Moment): readonly [Point, Point] {
	return choose<readonly [Point, Point]>(
		[
			[4.4, 4],
			[2.2, 9 - (frame % 2) * 0.6],
		],
		[
			isTired,
			[
				[2, 5],
				[-1, 10],
			],
		],
		[
			isHurt,
			[
				[5, 2],
				[8, 6],
			],
		],
		[
			thrust < 0,
			[
				[6, 1],
				[11, -4],
			],
		],
		[
			thrust > 0 && phase === RING,
			[
				[4, 4],
				[-2, 7],
			],
		],
		[
			thrust > 0,
			[
				[5, 2],
				[9, 5],
			],
		],
	);
}

/** Her chest: steel from the collar to the wide belt her tail begins at, with a coral edge on both. */
export function drawBust(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let wide = isSide ? 4.6 : 6;
	let [elbow, hand] = armOf(moment);
	let arm = (side: number): void =>
		drawArm(
			figure,
			[x + side * wide, y - 3],
			[x + side * (wide + elbow[0]), y - 3 + elbow[1]],
			[x + side * (wide + hand[0]), y - 3 + hand[1]],
		);
	if (isSide && moment.thrust !== 0) arm(0.2);
	figure.draw(
		limb(
			[
				[x, y - 2],
				[x, y + 4],
			],
			wide + 0.6,
			wide - 0.4,
			"yYZ",
		),
	);
	figure.draw(
		limb(
			[
				[x - wide + 1.4, y + 7],
				[x + wide - 1.4, y + 7],
			],
			2.4,
			2.4,
			"Z",
		),
		limb(
			[
				[x - wide + 0.6, y + 5.2],
				[x + wide - 0.6, y + 5.2],
			],
			0.8,
			0.8,
			"r",
		),
	);
	figure.mark(ball(x + (isSide ? 2 : 0), y + 7.4, 1.6, 1.4, "d"));
	figure.draw(
		limb(
			[
				[x - 3, y - 6],
				[x + 3, y - 6],
			],
			2.6,
			2.6,
			"yY",
		),
	);
	figure.mark(
		limb(
			[
				[x - 4, y - 3.6],
				[x + 4, y - 3.6],
			],
			0.8,
			0.8,
			"r",
		),
	);

	if (!isSide) {
		for (let side of [-1, 1]) arm(side);
		return;
	}
	let front: Point = [x - 1.6, y - 2.4];
	let isIdle = moment.thrust === 0;
	drawArm(
		figure,
		front,
		[front[0] + (isIdle ? 0 : elbow[0]), front[1] + elbow[1]],
		[front[0] + (isIdle ? -0.6 : hand[0]), front[1] + hand[1]],
	);
}

/** Her long hair behind her, tied low. */
function drawMane(figure: Figure, [x, y]: Point, { isTired, step, view }: Moment): void {
	if (view === "side") {
		let end: Point = [x - 9 - step, y + 15 - (isTired ? 3 : 0)];
		figure.draw(limb(curve([[x - 3, y], [x - 8, y + 7], end]), 5, 2, "hH"));
		figure.mark(
			limb(
				[
					[x - 10, y + 7.4],
					[x - 5.6, y + 9],
				],
				1.3,
				1.3,
				"r",
			),
		);
		return;
	}
	for (let side of [-1, 1])
		figure.draw(
			limb(
				[
					[x + side * 6, y],
					[x + side * 7, y + 9],
				],
				3,
				2,
				"hH",
			),
		);
}

/** Her head: a wide coral band over dark hair, and a stern face; from behind, the whole fall of her hair. */
export function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, isTired, pose, step, thrust, view } = moment;
	let isSide = view === "side";
	if (view === "up") {
		let fall = pose === "fall" && frame === 1 ? 5 : 16;
		figure.draw(
			ball(x, y, 8.4, 7.6, "hH"),
			limb(
				[
					[x, y + 3],
					[x + step, y + fall],
				],
				5.6,
				2.6,
				"hH",
			),
		);
		figure.mark(
			limb(
				[
					[x - 7.4, y - 1.4],
					[x, y - 0.2],
					[x + 7.4, y - 1.4],
				],
				1.3,
				1.3,
				"r",
			),
		);
		if (fall > 5)
			figure.mark(
				limb(
					[
						[x - 3.6, y + 10],
						[x + 3.6, y + 10],
					],
					1.2,
					1.2,
					"r",
				),
			);
		return;
	}
	let face = x + (isSide ? 2 : 0);
	figure.draw(ball(x, y, 8.2, 7.4, "hH"), ball(face, y + 2, isSide ? 5.8 : 6.4, 5.4, "sS"));
	figure.mark(ball(face + (isSide ? 0.4 : 0), y - 2.4, 6, 2.6, "hH"));
	figure.mark(
		limb(
			[
				[x - 7, y - 2.6],
				[x, y - 4],
				[x + 7, y - 2.6],
			],
			1.3,
			1.3,
			"r",
		),
	);
	drawEyes(figure, [face + (isSide ? 1 : 0), y + 0.6], moment, ["ooo", ".xo", ".xo"], 1);
	let mouth = choose(["oo"], [thrust > 0, ["ww"]], [isTired, ["oo", "oo"]]);
	figure.mark(pixels(mouth, Math.round(face + (isSide ? 2 : -1)), Math.round(y + 5)));
}

/** Where the end of her tail goes, from the middle of her coils on the floor. */
function tailOf({ frame, isHurt, isTired, phase, thrust, view }: Moment): Point[] {
	let sway = frame % 2;
	let isRing = phase === RING;
	return choose<Point[]>(
		[
			[11, -6],
			[18, -4],
			[21, -10],
			[18, -15 - sway],
		],
		[
			isTired || isHurt,
			[
				[11, -6],
				[18, -3],
				[25, -4 - sway],
			],
		],
		[
			thrust < 0 && isRing,
			[
				[13, -5],
				[21, -3],
				[25, -8],
			],
		],
		[
			thrust < 0,
			[
				[10, -6],
				[20, -9],
				[24, -20],
				[18, -31 - sway],
			],
		],
		[
			thrust > 0 && view === "side",
			[
				[-10, -5],
				[2, 0],
				[16, 0],
				[25 + thrust * 3, -5],
			],
		],
		[
			thrust > 0 && view === "up",
			[
				[10, -7],
				[21, -12],
				[20, -24],
				[8 - thrust * 6, -31],
			],
		],
		[
			thrust > 0,
			[
				[-12, -5],
				[-10, 3],
				[6, 5],
				[18 + thrust * 6, 0],
			],
		],
	);
}

/** The ring her tail closes in front of her: the half behind whoever is in it, or the one before them. */
function drawRing(figure: Figure, [x, y]: Point, { thrust, view }: Moment, isNear: boolean): void {
	let middle = choose<Point>(
		[x, y - 1],
		[view === "side", [x + 13, y - 3]],
		[view === "up", [x, y - 18]],
	);
	let wide = (view === "side" ? 13 : 19) - thrust * 2;
	let half = isNear ? arc(middle, wide, 0, 180) : arc(middle, wide, 180, 360);
	figure.draw(...stripes(half, 3.4, 3.4));
}

/** Her upper half over the last of her coils, leaning where she looks. */
function drawUpper(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isTired, isHurt, phase, sink, thrust, view } = moment;
	let gather = isHurt ? 0 : Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let rise = gather * 5 - strike * 2 - sink * 0.8 - (isTired ? 3 : 0);
	let twist = phase === RING ? 0 : gather * -3;
	let bow = strike * 5 + (isTired ? 3 : 0);
	let ahead = choose(twist, [isHurt, -3], [view === "side", bow]);
	let chest: Point = [x + ahead, y - 24 - rise];
	let head: Point = [chest[0] + (view === "side" ? 1.4 : 0), chest[1] - 12 + (isTired ? 3 : 0)];
	let bend = (share: number): Point => [
		x + ahead * share * share,
		y - 10 + (chest[1] + 7 - y + 10) * share,
	];
	let column = [0, 0.34, 0.67, 1].map(bend);
	let top = () => figure.head([chest[0], chest[1] - 5], () => drawHead(figure, head, moment));
	figure.draw(...stripes(column, 5.8, 5));
	if (view !== "up") figure.head([chest[0], chest[1] - 5], () => drawMane(figure, head, moment));
	drawBust(figure, chest, moment);
	top();
}

/** Her on the floor, on her side, with her tail loose behind her. */
function drawFallen(figure: Figure, moment: Moment): void {
	let way = moment.view === "up" ? -1 : 1;
	let at = (x: number, y: number): Point => [MIDDLE + x * way, FEET + y];
	drawTail(figure, [at(-6, -7), at(-16, -11), at(-23, -5), at(-14, -2), at(-5, -2)]);
	figure.draw(...stripes([at(-9, -6), at(-5, -5.4), at(-1, -5), at(3, -5)], 5, 5));
	figure.draw(limb([at(5, -5), at(10, -5.4)], 5, 5.4, "yYZ"));
	drawArm(figure, at(9, -4), at(6, -1), at(1, -0.6));
	figure.head(at(13, -6), () => {
		let head = at(19, -7);
		figure.draw(limb([[head[0], head[1] - 3], at(8, -11)], 4, 2, "hH"));
		drawHead(figure, head, moment);
	});
}

/** Draws her in a moment. */
function drawLamia(moment: Moment): Figure {
	let { frame, isHurt, phase, pose, step, thrust, view } = moment;
	let figure = new Figure(SIZE.width, SIZE.height);
	if (pose === "fall" && frame === 1) {
		drawFallen(figure, moment);
		return figure;
	}
	let at: Point = [MIDDLE, FEET];
	let isRing = phase === RING && thrust > 0;
	let spread = choose(step * 0.8, [thrust < 0 && phase === RING && !isHurt, -thrust * 4]);
	let tail = () =>
		drawTail(
			figure,
			tailOf(moment).map(([x, y]): Point => [at[0] + x, at[1] + y]),
		);
	let isBefore = thrust > 0 && view !== "up";
	if (isRing) drawRing(figure, at, moment, false);
	else if (!isBefore) tail();
	if (isRing && view === "up") drawRing(figure, at, moment, true);
	drawCoils(figure, at, spread);
	drawUpper(figure, at, moment);
	if (isRing && view !== "up") drawRing(figure, at, moment, true);
	else if (!isRing && isBefore) tail();
	return figure;
}

/** The Lamia. */
export const LAMIA: StyleCreature = {
	phases: 2,
	head: 44,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FEET],
		shadow: 1.4,
		rest: null,
		draw: drawLamia,
		palettes: coatsOf({
			a: "#ff9c7c",
			b: "#e85c50",
			c: "#9c3044",
			d: "#ffe8b4",
			e: "#e0b478",
			f: "#a07050",
			h: "#5c3c54",
			H: "#38243c",
			r: "#ff7060",
			s: "#f0b88c",
			S: "#b87858",
			y: "#58b0b4",
			Y: "#2c7080",
			Z: "#1c4454",
			x: "#58c078",
		}),
	},
};
