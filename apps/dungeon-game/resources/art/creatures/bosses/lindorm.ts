/**
 * Lindorm, the pale serpent of the snow: a body coiled on itself, two arms and no wings, with a mane as long as a
 * winter. The mane stands on end, frozen, once it is angry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Figure, Point } from "../figure";
import type { LargeFigure } from "../large-figure";

import { HEAVY, ownCoatsOf } from "../creature";
import { ball, choose, flat, limb } from "../figure";

import {
	alongOf,
	canvasOf,
	effortOf,
	endOf,
	eyeOf,
	jawsOf,
	lengthOf,
	lineOf,
	platesOf,
	poised,
	turned,
} from "./great";

const CANVAS = { width: 164, height: 140, feet: [78, 128], scale: 1.1 } as const;
const { figure, size } = canvasOf(CANVAS);

/** A place by how far it is from the feet: ahead of them, and over the floor. */
function at(across: number, up: number): Point {
	return [CANVAS.feet[0] + across, CANVAS.feet[1] - up];
}

/** One turn of its body on the floor, whose far half is behind and whose near half shows its belly. */
function drawTurn(
	figure: LargeFigure,
	[x, y]: Point,
	{ half, thick, wide }: { half: "far" | "near"; thick: number; wide: number },
): void {
	let line = Array.from({ length: 11 }, (_, index): Point => {
		let angle = (index / 10) * Math.PI;
		let down = half === "near" ? 1 : -1;
		return [x - Math.cos(angle) * wide, y + Math.sin(angle) * wide * 0.3 * down];
	});
	figure.draw(...lengthOf(line, () => thick, half === "far" ? "bc" : "abc"));
	if (half === "far") return;
	figure.mark(
		...alongOf(line, -1, (on) => [
			limb([on(-1.6, thick * 0.62), on(1.6, thick * 0.62)], 2, 2, "d"),
		]),
		...alongOf(line, -1, (on) => [
			limb([on(0, -thick * 0.6), on(1.4, -thick * 0.1)], 0.7, 0.7, "c"),
		]),
	);
}

/** Its tail, which lifts beside the coils and ends in a tuft of the same mane. */
function drawTail(figure: LargeFigure, places: ReadonlyArray<Point>): void {
	let line = lineOf(places);
	let on = endOf(line);
	figure.draw(...lengthOf(line, (share) => 8 - share * 4.6, "abc"));
	figure.draw(
		flat(
			[
				on(-6, -3),
				on(6, -9),
				on(4, -4),
				on(18, -5),
				on(9, 0),
				on(17, 5),
				on(4, 4),
				on(5, 9),
				on(-6, 3),
			],
			"e",
		),
		flat([on(-5, 0), on(8, -4), on(12, 0), on(6, 3)], "E"),
	);
}

/** Locks of its mane that hang from a neck, or stand on end once they are frozen. */
function drawMane(figure: LargeFigure, line: ReadonlyArray<Point>, moment: Moment): void {
	let { frame, isTired, phase, thrust } = moment;
	let lift = choose(phase * 5, [isTired, -3], [thrust < 0, 6 + phase * 4]);
	let sway = frame % 2;
	figure.draw(
		...alongOf(line, 1, (on, share, long) => [
			flat(
				[
					on(long * 0.5, 2),
					on(-long * 0.6 - 9 + lift * 0.8, 19 + lift - share * 3 + sway),
					on(-long * 0.8, 2),
				],
				phase > 1 ? "y" : "E",
			),
			flat(
				[
					on(long * 0.4, 0),
					on(-long * 0.5 - 12 + lift, 12 + lift * 0.7 + sway),
					on(-long * 0.9, 0),
				],
				"e",
			),
		]),
	);
}

/** A strong arm with three claws of ice, which hangs from a round shoulder. */
function drawArm(
	figure: LargeFigure,
	[shoulder, elbow, hand]: readonly [Point, Point, Point],
	tones: string,
): void {
	let on = endOf([elbow, hand]);
	figure.draw(limb([shoulder, elbow, hand], 5.6, 3.6, tones), ball(...shoulder, 7.4, 7, tones));
	figure.draw(
		...[-4, 0, 4].map((out) =>
			flat([on(-1, out * 0.6 - 1.8), on(-1, out * 0.6 + 1.8), on(11, out * 1.5)], "y"),
		),
		ball(hand[0], hand[1], 4.6, 4.2, tones),
	);
}

/** Its head from the side: long like that of a horse, with ears of fin and one horn that turns back. */
function drawSideHead(figure: LargeFigure, place: Point, moment: Moment): void {
	let { gape, pitch } = jawsOf(moment);
	let on = turned(place, pitch + 8);
	let sway = moment.frame % 2;
	let rise = moment.phase * 2;
	figure.draw(
		flat(
			[
				on(-2, -4),
				on(-19, -15 - rise),
				on(-13, -6),
				on(-27, -4 - rise),
				on(-15, 3),
				on(-23, 12 + sway),
				on(-4, 9),
			],
			"e",
		),
		flat([on(0, -4), on(-13, -9 - rise), on(-9, -2), on(-18, 2), on(-3, 6)], "E"),
	);
	figure.draw(
		limb([on(0, 5), on(11, 7 + gape * 0.6), on(23, 5 + gape)], 4.8, 3, "bc"),
		...(gape > 0
			? [flat([on(4, 3), on(25, 3), on(23, 4 + gape * 0.86), on(7, 6 + gape * 0.5)], "r")]
			: []),
		flat([on(14, 6 + gape * 0.8), on(10, 17 + gape * 0.6 + sway), on(21, 7 + gape)], "e"),
	);
	figure.draw(
		ball(...on(0, 0), 10.4, 9, "abc"),
		limb([on(5, 0.4), on(16, 1.8), on(25, 1.8)], 6.8, 4.2, "abc"),
	);
	figure.mark(
		...[15, 23].map((ahead) => flat([on(ahead - 1.6, 5), on(ahead + 1.6, 5), on(ahead, 11)], "w")),
		ball(...on(26, 0), 1.3, 1, "o"),
	);
	figure.draw(limb([on(4, -7), on(1, -16), on(-8, -23), on(-19, -24)], 3.8, 0.8, "yYz"));
	figure.mark(...eyeOf(turned(on(8, -2), pitch + 12), moment, 0.9));
}

/** Its head from the front, long and narrow between two manes. */
function drawFrontHead(figure: LargeFigure, [x, y]: Point, moment: Moment): void {
	let { gape } = jawsOf(moment);
	let sway = moment.frame % 2;
	let rise = moment.phase * 2.4;
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 3, y - 8],
					[x + side * 16, y - 17 - rise],
					[x + side * 15, y - 7],
					[x + side * (24 + rise), y - 3 - rise],
					[x + side * 16, y + 5],
					[x + side * 20, y + 17 + sway],
					[x + side * 10, y + 13],
					[x + side * 5, y + 22],
				],
				side < 0 ? "e" : "E",
			),
			limb(
				[
					[x + side * 5, y - 7],
					[x + side * 9, y - 16],
					[x + side * 7, y - 28],
				],
				3.4,
				0.8,
				side < 0 ? "yY" : "Yz",
			),
		);
	figure.draw(
		ball(x, y + 13 + gape * 0.8, 6.4, 3.6 + gape * 0.3, "bc"),
		...(gape > 0 ? [ball(x, y + 12 + gape * 0.6, 4.8, 2 + gape * 0.46, "r")] : []),
	);
	figure.draw(
		ball(x, y, 10.6, 9.4, "abc"),
		limb(
			[
				[x, y + 3],
				[x, y + 11],
			],
			7.4,
			6,
			"abc",
		),
	);
	figure.mark(
		ball(x - 2.6, y + 11, 1.1, 1, "o"),
		ball(x + 2.6, y + 11, 1.1, 1, "o"),
		...[-1, 1].map((side) =>
			flat(
				[
					[x + side * 2.6, y + 15],
					[x + side * 5.6, y + 14],
					[x + side * 4, y + 20],
				],
				"w",
			),
		),
	);
	for (let side of [-1, 1])
		figure.mark(...eyeOf(turned([x + side * 6, y - 1], -12, -side), moment, 0.84));
}

/** Its head from behind, all mane. */
function drawBackHead(figure: LargeFigure, [x, y]: Point, moment: Moment): void {
	let rise = moment.phase * 2.4;
	if (moment.thrust > 0)
		figure.draw(
			limb(
				[
					[x, y - 4],
					[x, y - 12],
				],
				7,
				5,
				"ab",
			),
		);
	for (let side of [-1, 1])
		figure.draw(
			limb(
				[
					[x + side * 5, y - 7],
					[x + side * 9, y - 16],
					[x + side * 7, y - 28],
				],
				3.4,
				0.8,
				"yY",
			),
		);
	figure.draw(ball(x, y, 10.6, 9.6, "abc"));
	figure.draw(
		flat(
			[
				[x, y - 11],
				[x + 14, y - 12 - rise],
				[x + 12, y - 2],
				[x + 21 + rise, y + 4],
				[x + 11, y + 9],
				[x + 12, y + 22],
				[x + 4, y + 14],
				[x, y + 28],
				[x - 4, y + 14],
				[x - 12, y + 22],
				[x - 11, y + 9],
				[x - 21 - rise, y + 4],
				[x - 12, y - 2],
				[x - 14, y - 12 - rise],
			],
			"e",
		),
		flat(
			[
				[x, y - 6],
				[x + 7, y + 4],
				[x, y + 20],
				[x - 7, y + 4],
			],
			"E",
		),
	);
}

/** Its coils, two turns that it stands on, up to where its body leaves them. */
function drawCoils(figure: LargeFigure, moment: Moment, rise: () => void): void {
	let spread = moment.step * 1.6 + effortOf(moment).drawn * -3;
	drawTurn(figure, at(0, 13), { half: "far", thick: 10, wide: 36 + spread });
	drawTurn(figure, at(-2, 27), { half: "far", thick: 8.4, wide: 24 });
	if (moment.view === "up") rise();
	drawTurn(figure, at(0, 13), { half: "near", thick: 11, wide: 36 + spread });
	drawTurn(figure, at(-2, 27), { half: "near", thick: 9, wide: 24 - spread * 0.5 });
	if (moment.view !== "up") rise();
}

/** It from the side. */
function drawSide(figure: LargeFigure, moment: Moment): void {
	let { isHurt, isTired, sink, step } = moment;
	let { struck } = effortOf(moment);
	let low = sink + (isTired ? 14 : 0);
	drawTail(figure, [
		at(-24, 18),
		at(-44, 16),
		at(-52, 34 - low),
		at(-44 - struck * 8, 54 - low * 2 + step * 3),
	]);
	let head = poised(at(27, 92 - low), at(4, 99), at(52, 62), moment);
	if (isTired) head = at(38, 50);
	if (isHurt) head = at(12, 90);
	let line = lineOf([
		at(-10, 28),
		poised(at(9, 45), at(4, 46), at(12, 42), moment),
		poised(at(3, 72 - low * 1.4), at(-13, 76), at(25, 66), moment),
		head,
	]);
	let chest = line[Math.round(line.length * 0.42)]!;
	let hand = (out: number): Point =>
		poised(
			[chest[0] + 23 + out, chest[1] + 8 + step * 2],
			[chest[0] + 25 + out, chest[1] - 15],
			[chest[0] + 34 + out, chest[1] + 10],
			moment,
		);
	drawCoils(figure, moment, () => {
		drawArm(figure, [[chest[0] + 4, chest[1]], [chest[0] + 16, chest[1] + 9], hand(5)], "bc");
		drawMane(figure, line, moment);
		figure.draw(
			...lengthOf(line, (share) => 12 - share * 6, "abc"),
			...platesOf(line, { aside: 4.4, thick: (share) => 5.4 - share * 2, way: 1 }, ["d", "E"]),
		);
		figure.head([head[0] - 4, head[1] + 6], () => drawSideHead(figure, head, moment));
		drawArm(figure, [[chest[0] - 1, chest[1] + 2], [chest[0] + 9, chest[1] + 13], hand(-3)], "abc");
	});
}

/** It from the front or from behind. */
function drawFacing(figure: LargeFigure, moment: Moment): void {
	let { isTired, sink, step, view } = moment;
	let { struck } = effortOf(moment);
	let isBack = view === "up";
	let low = sink + (isTired ? 14 : 0);
	drawTail(figure, [
		at(24, 16),
		at(44, 14),
		at(54, 30 - low * 0.6),
		at(48 + struck * 5, 50 - low * 2 + step * 3),
	]);
	let head = poised(at(0, 90 - low), at(0, 99), at(0, isBack ? 98 : 62), moment);
	if (isTired) head = at(0, 58);
	let line = lineOf([at(-3, 28), at(5, 44), at(-3, 64 - low), head]);
	let chest = at(1, 55 - low);
	let arm = (side: number): void => {
		let hand = poised(
			[chest[0] + side * 33, chest[1] + 12 + step * side * 2],
			[chest[0] + side * 31, chest[1] - 24],
			[chest[0] + side * 11, chest[1] + (isBack ? -22 : 26)],
			moment,
		);
		drawArm(
			figure,
			[
				[chest[0] + side * 16, chest[1] - 3],
				[chest[0] + side * 27, chest[1] + (hand[1] < chest[1] ? 4 : 7)],
				hand,
			],
			side < 0 ? "abc" : "bc",
		);
	};
	drawCoils(figure, moment, () => {
		if (isBack) for (let side of [-1, 1]) arm(side);
		let [x, y] = chest;
		if (isBack)
			figure.draw(
				limb(
					[
						[x - 13, y - 2],
						[x + 13, y - 2],
					],
					8,
					8,
					"abc",
				),
			);
		figure.draw(
			...lengthOf(line, (share) => 12.4 - share * 5.6, "abc"),
			...(isBack ? [] : [ball(x, y + 2, 17, 12, "abc")]),
		);
		if (isBack) {
			figure.head([head[0], head[1] + 6], () => drawBackHead(figure, head, moment));
			return;
		}
		figure.mark(
			...lengthOf(line, (share) => 7.4 - share * 3.4, "d"),
			...alongOf(line, 1, (on, share) => [
				limb([on(0, share * 3 - 6.4), on(0, 6.4 - share * 3)], 0.7, 0.7, "E"),
			]),
		);
		figure.head([head[0], head[1] + 6], () => drawFrontHead(figure, head, moment));
		for (let side of [-1, 1]) arm(side);
	});
}

/** It asleep for good, with its head on its own coils. */
function drawFallen(figure: LargeFigure, moment: Moment): void {
	let still: Moment = { ...moment, isHurt: false, isTired: true, phase: 0, thrust: 0 };
	drawTail(figure, [at(-26, 9), at(-42, 8), at(-52, 6), at(-58, 5)]);
	drawTurn(figure, at(0, 12), { half: "far", thick: 9, wide: 36 });
	let line = lineOf([at(-26, 18), at(-6, 27), at(16, 22), at(30, 15)]);
	drawMane(figure, line, still);
	drawTurn(figure, at(0, 12), { half: "near", thick: 11, wide: 36 });
	figure.draw(...lengthOf(line, (share) => 10 - share * 3, "abc"));
	figure.head(at(26, 14), () => drawSideHead(figure, at(34, 13), still));
}

/** Draws it in a moment. */
function drawLindorm(moment: Moment): Figure {
	let own = figure();
	if (moment.pose === "fall" && moment.frame === 1) drawFallen(own, moment);
	else if (moment.view === "side") drawSide(own, moment);
	else drawFacing(own, moment);
	return own;
}

/** The drawing of Lindorm. */
export const lindorm: CreatureDrawing = {
	...size,
	shadow: 4.4,
	rest: null,
	extras: [...HEAVY, "rush"],
	draw: drawLindorm,
	palettes: ownCoatsOf({
		a: "#fffcf4",
		b: "#ccc8e0",
		c: "#807ca8",
		d: "#fff0c8",
		e: "#6890d0",
		E: "#3c5ca0",
		f: "#2c4480",
		r: "#7c3060",
		w: "#ffffff",
		x: "#ff9c40",
		y: "#c8f8ff",
		Y: "#78c4ec",
		z: "#4480bc",
	}),
};
