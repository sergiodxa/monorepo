/**
 * Nidhogg, the one that gnaws the roots of the world: it crawls low on the claws of its torn wings, with a jaw made to
 * break wood. Roots are still wound around its back, and glow where it has bitten them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Figure, Point } from "../figure";
import type { LargeFigure } from "../large-figure";

import { HEAVY, ownCoatsOf } from "../creature";
import { ball, flat, limb } from "../figure";

import {
	alongOf,
	canvasOf,
	effortOf,
	endOf,
	eyeOf,
	jawsOf,
	lengthOf,
	lineOf,
	poised,
	turned,
} from "./great";

const CANVAS = { width: 204, height: 118, feet: [88, 94], scale: 1.2 } as const;
const { figure, size } = canvasOf(CANVAS);

/** A place by how far it is from the feet: ahead of them, and over the floor. */
function at(across: number, up: number): Point {
	return [CANVAS.feet[0] + across, CANVAS.feet[1] - up];
}

/** A wing it walks on: an arm that bends over its back, a claw on the floor and skin torn into strips. */
function drawWing(
	figure: LargeFigure,
	{ claw, hem, root, wrist }: { root: Point; wrist: Point; claw: Point; hem: ReadonlyArray<Point> },
	skin: string,
	tones: string,
): void {
	let edge = hem.flatMap((tip, index): Point[] => {
		let next = hem[index + 1];
		if (next === undefined) return [tip];
		let fold = (share: number, inward: number): Point => {
			let [x, y] = [tip[0] + (next[0] - tip[0]) * share, tip[1] + (next[1] - tip[1]) * share];
			return [x + (wrist[0] - x) * inward, y + (wrist[1] - y) * inward];
		};
		return [tip, fold(0.25, 0.3), fold(0.45, 0.02), fold(0.7, 0.36)];
	});
	let on = endOf([wrist, claw]);
	figure.draw(
		flat([wrist, ...edge, root], skin),
		...hem.map((tip) => limb([wrist, tip], 1.7, 0.8, tones.at(-1)!)),
	);
	figure.draw(limb([root, wrist], 5.6, 4.4, tones), limb([wrist, claw], 4.6, 3, tones));
	figure.draw(
		...[-4, 0, 4].map((out) =>
			flat([on(-3, out * 0.5 - 1.6), on(-3, out * 0.5 + 1.6), on(6, out)], "i"),
		),
		flat(
			[
				[wrist[0] - 3, wrist[1]],
				[wrist[0] + 2, wrist[1] - 13],
				[wrist[0] + 4, wrist[1] + 1],
			],
			"i",
		),
	);
}

/** Roots wound around a body between two places, pale where they were bitten. */
function drawRoot(figure: LargeFigure, places: ReadonlyArray<Point>, moment: Moment): void {
	let line = lineOf(places);
	let on = endOf(line);
	figure.draw(
		...lengthOf(line, (share) => 3 - share * 1.4, "qQ"),
		limb([on(-6, 0), on(-3, 5), on(2, 7)], 1.5, 0.6, "Q"),
	);
	if (moment.phase > 0 && !moment.isTired)
		figure.mark(
			...alongOf(line, 1, (at) => [
				limb([at(-1.4, 0), at(1.4, 0)], 0.8, 0.8, moment.phase > 1 ? "g" : "y"),
			]),
		);
}

/** Spines along a back, longer over the shoulders. */
function drawSpines(figure: LargeFigure, line: ReadonlyArray<Point>, moment: Moment): void {
	let rise = moment.thrust < 0 ? 4 : 0;
	figure.draw(
		...alongOf(line, 1, (on, share, long) => [
			flat(
				[
					on(-long * 0.34, 4),
					on(-long * 0.5 - 3, 13 + Math.sin(share * Math.PI) * 9 + rise),
					on(long * 0.34, 4),
				],
				share > 0.4 && moment.phase > 0 ? "e" : "I",
			),
		]),
	);
}

/** Its head from the side: a skull with a heavy brow, horns that point back and two tusks from its upper jaw. */
function drawSideHead(figure: LargeFigure, place: Point, moment: Moment): void {
	let { gape, pitch } = jawsOf(moment);
	let on = turned(place, pitch);
	figure.draw(limb([on(2, -9), on(-6, -20), on(-19, -27)], 4, 0.8, "I"));
	figure.draw(
		limb([on(-3, 6), on(7, 9 + gape * 0.6), on(20, 8 + gape)], 5, 3.4, "bc"),
		...(gape > 0
			? [
					flat([on(0, 4), on(23, 4), on(20, 7 + gape * 0.9), on(5, 9 + gape * 0.5)], "r"),
					ball(...on(10, 6 + gape * 0.4), 4.6, 1 + gape * 0.24, moment.thrust > 0 ? "g" : "r"),
				]
			: []),
	);
	if (gape > 0)
		figure.mark(
			...[11, 16, 21].map((ahead) =>
				flat(
					[on(ahead - 1.6, 7 + gape), on(ahead + 1.6, 7 + gape), on(ahead + 0.4, 2.4 + gape)],
					"i",
				),
			),
		);
	figure.draw(
		ball(...on(0, -2), 13, 11, "abc"),
		limb([on(7, 1), on(15, 2.4), on(21, 2.4)], 7, 6, "abc"),
	);
	figure.mark(
		ball(...on(24.6, 0), 1.5, 1.2, "o"),
		limb([on(12, -1.4), on(17, -0.4), on(21, -1.6)], 0.7, 0.7, "c"),
	);
	figure.draw(
		flat([on(8, 6), on(12, 7), on(10.6, 14)], "i"),
		flat([on(16, 7), on(21.6, 7), on(19.6, 20)], "i"),
		limb([on(0, -9), on(13, -5.6)], 3.2, 2.6, "ab"),
	);
	figure.mark(...eyeOf(turned(on(8, -2.4), pitch + 8), moment, 1));
	if (moment.phase > 1 && !moment.isTired && !moment.isHurt)
		figure.mark(limb([on(4, -4), on(-5, -7), on(-12, -6)], 1.5, 0.5, "x"));
	figure.draw(
		limb([on(-4, -9), on(-14, -17), on(-29, -20)], 4.4, 0.8, "iI"),
		limb([on(-9, 2), on(-17, 4), on(-26, 1)], 3.2, 0.8, "iI"),
	);
}

/** It from the side, crawling with its jaw close to the floor. */
function drawSide(figure: LargeFigure, moment: Moment): void {
	let { frame, isHurt, isTired, sink, step } = moment;
	let { drawn, struck } = effortOf(moment);
	let low = sink + (isTired ? 7 : 0);
	let push = struck * 8 - drawn * 7 - (isHurt ? 4 : 0);
	let put = (across: number, up: number): Point => at(across + push, up - low);
	let head = poised(put(51, 32), put(37, 50), put(58, 27), moment);
	if (isTired) head = put(50, 19);
	let back = lineOf([
		at(-76, 5 + struck * 6),
		at(-58, 9),
		at(-34, 17 - low * 0.4),
		put(-8, 28),
		put(14, 31),
	]);
	let neck = lineOf([
		put(12, 32),
		[(put(12, 0)[0] + head[0]) / 2, Math.min(put(0, 38)[1], (put(0, 32)[1] + head[1]) / 2 - 5)],
		[head[0] - 5, head[1] + 1],
	]);
	drawWing(
		figure,
		{
			root: put(8, 34),
			wrist: put(20 - drawn * 4, 66 + drawn * 6 - (isTired ? 14 : 0)),
			claw: at(37 + step * 7 + struck * 8, 5),
			hem: [put(-10, 60), put(-20, 36), put(-10, 28)],
		},
		"f",
		"bc",
	);
	drawSpines(figure, back, moment);
	drawSpines(figure, neck, moment);
	figure.draw(
		...lengthOf(back, (share) => 4 + Math.min(1, share * 1.3) * 13, "abc"),
		...lengthOf(neck, (share) => 14 - share * 6.4, "abc"),
	);
	figure.mark(
		...alongOf(back, -1, (on, share) =>
			share < 0.24 || share > 0.92
				? []
				: [limb([on(-4, 8 * share + 3), on(0, 13 * share + 2)], 1, 0.8, "c")],
		),
	);
	let hip = at(-34, 14);
	figure.draw(limb([hip, at(-24 - step * 4, 14), at(-32 - step * 5, 3)], 8, 3.6, "abc"));
	figure.draw(
		...[-5, 0, 5].map((across) => ball(...at(-29 - step * 5 + across, 1), 2.6, 1.8, "iI")),
	);
	drawRoot(figure, [put(-20, 8), put(-26, 26), put(-16, 38), put(-6, 28), put(-10, 14)], moment);
	drawRoot(figure, [put(-10, 42), put(4, 47), put(16, 36), put(12, 20), put(22, 12)], moment);
	figure.head([head[0] - 8, head[1] + 4], () => drawSideHead(figure, head, moment));
	drawWing(
		figure,
		{
			root: put(4, 36),
			wrist: put(-2 - drawn * 5, 72 + drawn * 7 + (frame % 2) - (isTired ? 18 : 0)),
			claw: at(20 - step * 7 + struck * 10, 1),
			hem: [put(-48, 66 - struck * 6), put(-58, 40), put(-44, 22), put(-18, 26)],
		},
		"e",
		"abc",
	);
}

/** Its head from the front, low, with the fangs outside of its lips. */
function drawFrontHead(figure: LargeFigure, [x, y]: Point, moment: Moment): void {
	let { gape } = jawsOf(moment);
	for (let side of [-1, 1]) {
		figure.draw(
			limb(
				[
					[x + side * 9, y - 8],
					[x + side * 20, y - 15],
					[x + side * 23, y - 27],
				],
				5,
				0.8,
				side < 0 ? "iI" : "I",
			),
			limb(
				[
					[x + side * 13, y - 1],
					[x + side * 24, y - 2],
					[x + side * 30, y - 9],
				],
				4,
				0.8,
				side < 0 ? "iI" : "I",
			),
		);
	}
	figure.draw(
		ball(x, y + 11 + gape * 0.9, 14, 6 + gape * 0.4, "bc"),
		...(gape > 0
			? [
					ball(x, y + 9 + gape * 0.7, 11.4, 3 + gape * 0.6, "r"),
					ball(x, y + 10 + gape * 0.7, 7, 1 + gape * 0.4, moment.thrust > 0 ? "g" : "r"),
				]
			: []),
	);
	figure.mark(
		...[-6, -2, 2, 6].map((across) =>
			flat(
				[
					[x + across - 1.6, y + 13 + gape * 1.2],
					[x + across + 1.6, y + 13 + gape * 1.2],
					[x + across, y + 8 + gape * 1.2],
				],
				"i",
			),
		),
	);
	figure.draw(ball(x, y - 1, 15, 12, "abc"), ball(x, y + 7, 13, 6.4, "abc"));
	figure.mark(ball(x - 4, y + 5, 1.6, 1.2, "o"), ball(x + 4, y + 5, 1.6, 1.2, "o"));
	for (let side of [-1, 1]) {
		figure.draw(
			flat(
				[
					[x + side * 7, y + 11],
					[x + side * 13, y + 10],
					[x + side * 11, y + 24],
				],
				"i",
			),
			limb(
				[
					[x + side * 2, y - 4],
					[x + side * 13, y - 9],
				],
				2.4,
				3.2,
				"ab",
			),
		);
		figure.mark(...eyeOf(turned([x + side * 7.4, y - 2.4], -16, -side), moment, 1));
	}
}

/** It from the front or from behind: its back low between the two peaks of its wings. */
function drawFacing(figure: LargeFigure, moment: Moment): void {
	let { frame, isTired, sink, step, view } = moment;
	let { drawn, struck } = effortOf(moment);
	let isBack = view === "up";
	let low = sink + (isTired ? 8 : 0);
	let put = (across: number, up: number): Point => at(across, up - low);
	let wing = (side: number): void => {
		let lifted = Math.max(0, step * side) * 5;
		drawWing(
			figure,
			{
				root: put(side * 14, 34),
				wrist: put(side * (44 + struck * 3), 66 + drawn * 8 + (frame % 2) - (isTired ? 14 : 0)),
				claw: at(side * (36 - struck * 6), 2 + lifted + struck * (isBack ? 10 : -3)),
				hem: [
					put(side * 78, 56 + drawn * 4),
					put(side * 74, 28),
					put(side * 54, 12),
					put(side * 16, 20),
				],
			},
			side < 0 ? "e" : "f",
			side < 0 ? "abc" : "bc",
		);
	};
	let head = poised(put(0, 28), put(0, 46), put(0, isBack ? 52 : 22), moment);
	if (isTired) head = put(0, 24);
	let body = (): void => {
		figure.draw(ball(...put(0, 26), 24, 18, "abc"), ball(...put(0, 38), 19, 14, "abc"));
	};
	if (isBack) {
		figure.head([head[0], head[1] + 4], () => {
			let [x, y] = [head[0], head[1] - 14];
			for (let side of [-1, 1])
				figure.draw(
					limb(
						[
							[x + side * 9, y],
							[x + side * 20, y - 7],
							[x + side * 23, y - 19],
						],
						5,
						0.8,
						side < 0 ? "iI" : "I",
					),
				);
			figure.draw(limb([[x, y], put(0, 36)], 12, 15, "abc"), ball(x, y, 15, 12, "abc"));
		});
		for (let side of [-1, 1]) wing(side);
		body();
		let line = lineOf([
			put(0, 46),
			put(0, 30),
			at(3 + step, 12),
			at(16 + step * 2, 2),
			at(34 + struck * 6, 4),
		]);
		figure.draw(...lengthOf(line.slice(3), (share) => 12 - share * 9, "abc"));
		figure.draw(
			...[46, 36, 26, 16].map((up, index) =>
				flat(
					[put(-5, up - 6), put(0, up + 9), put(5, up - 6)],
					index < 2 && moment.phase > 0 ? "e" : "I",
				),
			),
		);
		drawRoot(figure, [put(-22, 18), put(-12, 32), put(4, 28), put(20, 38)], moment);
		return;
	}
	let tail = lineOf([put(10, 20), at(30, 13), at(46, 9), at(60, 14 + step * 2)]);
	figure.draw(...lengthOf(tail, (share) => 11 - share * 9, "bc"));
	for (let side of [-1, 1]) wing(side);
	figure.draw(
		...[-14, 0, 14].map((across) =>
			flat(
				[
					put(across - 5, 44),
					put(across * 1.3, 62 - Math.abs(across) * 0.4 + drawn * 4),
					put(across + 5, 44),
				],
				moment.phase > 0 ? "e" : "I",
			),
		),
	);
	body();
	drawRoot(figure, [put(-24, 22), put(-15, 42), put(2, 48), put(14, 38), put(24, 24)], moment);
	figure.head([head[0], head[1] + 4], () => drawFrontHead(figure, head, moment));
}

/** It on the floor, with its wings over it like a tent that came down. */
function drawFallen(figure: LargeFigure, moment: Moment): void {
	let still: Moment = { ...moment, isHurt: false, isTired: true, phase: 0, thrust: 0 };
	let back = lineOf([at(-74, 4), at(-48, 8), at(-16, 14), at(14, 14), at(38, 11)]);
	drawSpines(figure, back, still);
	figure.draw(...lengthOf(back, (share) => 5 + Math.sin(share * Math.PI) * 10, "abc"));
	figure.head(at(32, 8), () => drawSideHead(figure, at(47, 12), still));
	drawWing(
		figure,
		{
			root: at(6, 20),
			wrist: at(-12, 30),
			claw: at(16, 0),
			hem: [at(-54, 18), at(-58, 0), at(-30, -4), at(-4, 0)],
		},
		"e",
		"abc",
	);
	drawRoot(figure, [at(4, 26), at(18, 24), at(26, 12), at(24, 0)], still);
}

/** Draws it in a moment. */
function drawNidhogg(moment: Moment): Figure {
	let own = figure();
	if (moment.pose === "fall" && moment.frame === 1) drawFallen(own, moment);
	else if (moment.view === "side") drawSide(own, moment);
	else drawFacing(own, moment);
	return own;
}

/** The drawing of Nidhogg. */
export const nidhogg: CreatureDrawing = {
	...size,
	shadow: 5,
	rest: null,
	extras: [...HEAVY, "rush"],
	draw: drawNidhogg,
	palettes: ownCoatsOf({
		a: "#686080",
		b: "#383048",
		c: "#1e1a2c",
		d: "#9c8cb8",
		e: "#8c3c80",
		f: "#54285c",
		g: "#d8ff80",
		i: "#ece4d8",
		I: "#988c98",
		q: "#a07850",
		Q: "#64483c",
		r: "#4c1840",
		w: "#ffffff",
		x: "#c8ff58",
		y: "#8cc85c",
	}),
};
