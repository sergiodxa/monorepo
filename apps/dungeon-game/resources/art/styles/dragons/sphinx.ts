/**
 * The Sphinx: the body of a lion cut in golden stone, small wings, and the face of a queen under a striped cloth.
 * It rests as the statues do, raises a paw while its signs light on the floor, and brings it down on them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import {
	ball,
	choose,
	curve,
	Figure,
	flat,
	limb,
	pixels,
	reach,
	shaped,
} from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The size of its picture, the middle of it, and where it stands. */
const SIZE = { width: 60, height: 48 } as const;
const MIDDLE = 30;
const FEET = 44;

/** How far its body is from lying: down as it rests, up on its four legs to walk or to strike. */
function riseOf({ isTired, pose, thrust }: Moment): number {
	return choose(0, [isTired || pose === "fall", 0], [pose === "walk", 1], [thrust !== 0, 0.8]);
}

/** One of its wings, with three feathers that open as it moves. */
function drawWing(figure: Figure, [x, y]: Point, side: number, open: number): void {
	let feathers: Shape[] = [0, 1, 2].map((index) => {
		let angle = side * (28 + index * 26 + (1 - open) * 26);
		let long = 12.6 - index * 2;
		return limb([[x, y], reach([x, y], angle, long)], 2.6, 1.2, ["de", "ef", "f"][index]!);
	});
	figure.draw(...feathers.reverse());
	figure.draw(ball(x, y, 3, 2.8, "yY"));
}

/** Its tail, that ends in a tuft. */
function drawTail(figure: Figure, places: ReadonlyArray<Point>): void {
	let tip = places.at(-1)!;
	figure.draw(limb(curve(places), 1.7, 1.3, "bc"));
	figure.draw(ball(tip[0], tip[1] - 0.6, 2.3, 2.8, "ef"));
}

/** A paw of three broad toes, as far ahead of its wrist as it is turned to one side. */
function drawPaw(figure: Figure, [x, y]: Point, tones: string, toes: number): void {
	let isFacing = toes === 0;
	figure.draw(
		ball(x + toes * 0.6, y - 0.4, 3.4, 2.3, tones),
		...(isFacing ? [-2.8, 2.8, 0] : [-0.6, 1.4, 3.2]).map((across) =>
			ball(x + across * (isFacing ? 1 : Math.sign(toes)), y + 0.6, 2, 1.7, tones),
		),
	);
	for (let across of isFacing ? [-1.6, 0.6] : [0.6, 2.6])
		figure.mark(
			ball(
				Math.round(x + across * (isFacing ? 1 : Math.sign(toes)) - 0.4) + 0.5,
				Math.round(y) + 1,
				0.6,
				1.1,
				"c",
			),
		);
}

/** A hind leg from its haunch: the knee ahead, the hock bent backwards and the paw. */
function drawLeg(figure: Figure, hip: Point, paw: Point, tones: string, toes: number): void {
	let way = Math.sign(toes);
	let knee: Point = [(hip[0] + paw[0]) / 2 + way * 2, (hip[1] + paw[1]) / 2 - 0.4];
	let hock: Point = [paw[0] - way * 2.6, paw[1] - 2.8];
	figure.draw(shaped([hip, knee, hock, [paw[0] - way, paw[1]]], [4.4, 3.2, 1.7, 1.8], tones));
	drawPaw(figure, paw, tones, toes);
}

/** A foreleg that swells at the shoulder and the forearm, with a band of gold around its wrist. */
function drawForeleg(
	figure: Figure,
	shoulder: Point,
	elbow: Point,
	paw: Point,
	toes: number,
): void {
	let at = (share: number): Point => [
		elbow[0] + (paw[0] - elbow[0]) * share,
		elbow[1] + (paw[1] - elbow[1]) * share,
	];
	figure.draw(shaped([shoulder, elbow, at(0.4), at(0.86)], [4.4, 2.6, 3.2, 1.9], "ab"));
	figure.draw(limb([at(0.6), at(0.68)], 2.5, 2.5, "yY"));
	drawPaw(figure, paw, "ab", toes);
}

/** The striped cloth of its head, that falls to its shoulders on both sides. */
function drawCloth(figure: Figure, [x, y]: Point, isSide: boolean): void {
	let corners: Point[] = isSide
		? [
				[x - 3, y - 8],
				[x + 4, y - 7],
				[x + 4, y - 3],
				[x + 0.4, y + 9],
				[x - 7, y + 10],
				[x - 10.6, y + 4],
				[x - 8, y - 5],
			]
		: [
				[x - 6, y - 8],
				[x + 6, y - 8],
				[x + 8.6, y - 3],
				[x + 11.4, y + 7],
				[x + 6, y + 10],
				[x - 6, y + 10],
				[x - 11.4, y + 7],
				[x - 8.6, y - 3],
			];
	let whole = flat(corners, "e");
	let stripes: Shape = Object.assign(
		(column: number, row: number) => {
			if (whole(column, row) === null) return null;
			let across = Math.abs(column - x) * (isSide ? 0.2 : 0.34);
			let band = Math.floor((row + across - y + 30) / 2.2) % 2 === 0;
			if (band) return "y";
			return column < x - 5 ? "d" : "e";
		},
		{ box: whole.box },
	);
	figure.draw(stripes);
}

/** Its face, calm even as it strikes, with a gold band and the small beard of a king. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let at = x + (isSide ? 2.6 : 0);
	figure.draw(
		limb(
			[
				[at + (isSide ? 2 : 0), y + 5],
				[at + (isSide ? 2.6 : 0), y + 9],
			],
			1.4,
			1.2,
			"yY",
		),
	);
	let nose = ball(at + 4.6, y + 1.6, isSide ? 1.6 : 0.1, 1.2, "s");
	figure.draw(ball(at, y + 0.8, isSide ? 5 : 5.8, 5.8, "sS"), nose);
	figure.mark(ball(at, y - 4, isSide ? 5 : 6, 1.8, "yY"));
	figure.mark(ball(at + (isSide ? 3 : 0), y - 5, 1.4, 1.8, "r"));
	drawEyes(figure, [at + (isSide ? 0.4 : 0), y - 0.6], moment, ["oooo", ".xo."], 0.6);
	let mouth = Math.round(at + (isSide ? 1.6 : -1.5));
	figure.mark(pixels([moment.isTired ? "oo." : "rrr"], mouth, Math.round(y + 4)));
}

/** Its head: from behind only the cloth, tied in a tail. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	drawCloth(figure, [x, y], moment.view === "side");
	if (moment.view !== "up") {
		drawFace(figure, [x, y], moment);
		return;
	}
	figure.draw(
		limb(
			[
				[x, y + 7],
				[x, y + 13],
			],
			2.2,
			1.6,
			"de",
		),
	);
	figure.mark(ball(x, y + 8, 2.6, 1.2, "yY"));
}

/** Where the paw it strikes with is: on the floor, over its head, or down before it. */
function pawOf({ thrust, view }: Moment, rest: Point): Point {
	let raised = Math.max(0, -thrust);
	let struck = Math.max(0, thrust);
	let ahead = choose(
		4 * raised,
		[view === "side", 13 * raised + 5 * struck],
		[view === "up", 4 * raised + 7 * struck],
	);
	let down = choose(0, [view === "down", 3 * struck], [view === "up", -7 * struck]);
	let high = choose(24, [view === "side", 17], [view === "up", 21]);
	return [rest[0] + ahead, rest[1] - raised * high - (1 - struck) * struck * 14 + down];
}

/** It from its side, facing right. */
function drawSide(figure: Figure, moment: Moment): void {
	let { frame, isTired, isHurt, sink, step, thrust } = moment;
	let rise = riseOf(moment);
	let y = FEET - 9 - rise * 5 + sink * 0.5;
	let ground = FEET - 2.4;
	let lies = 1 - rise;
	let back = isHurt ? -2 : 0;
	drawTail(figure, [
		[13, y + 1],
		[6, y + 1 - rise * 2],
		[4 + (frame % 2), y - 8 - rise * 2],
	]);
	drawLeg(
		figure,
		[18, y + 3],
		[18 - step * 3 * rise + lies * 4, ground - Math.max(0, step)],
		"cc",
		1,
	);
	drawLeg(
		figure,
		[38, y + 3],
		[39 + step * 3 * rise + lies * 8, ground - Math.max(0, -step)],
		"cc",
		1,
	);
	let chest: Point = [38 + back + Math.max(0, thrust) * 2, y - 4 + (isTired ? 3 : 0)];
	drawWing(
		figure,
		[chest[0] - 7, chest[1] - 1],
		-1,
		choose(0.2, [thrust !== 0, 1.2], [isTired, -0.8]),
	);
	figure.draw(limb([[17, y + 1], [28, y], chest], 7, 6.4, "abc"), ball(17, y + 1, 7.4, 6.8, "abc"));
	drawLeg(
		figure,
		[16, y + 3],
		[16 + step * 3 * rise + lies * 4, ground - Math.max(0, -step)],
		"ab",
		1.4,
	);
	figure.mark(ball(16, y + 2, 5, 4.6, "ab"));
	let paw = pawOf(moment, [38 - step * 3 * rise + lies * 11, ground - Math.max(0, step)]);
	let raised = Math.max(0, -thrust);
	let elbow: Point = [chest[0] - 1.6 + lies * 2 + raised * 7.6, y + 4 - raised * 3.6];
	drawForeleg(figure, [chest[0], chest[1] + 3], elbow, paw, 1.4);
	figure.head([chest[0], chest[1] - 3], () =>
		drawHead(figure, [chest[0] + 2, chest[1] - 12 + (isTired ? 4 : 0)], moment),
	);
}

/** Its haunches and its body, from the front or from behind. */
function drawTrunk(figure: Figure, y: number, moment: Moment): void {
	let { step, view } = moment;
	let rise = riseOf(moment);
	let ground = FEET - 2.4;
	let isUp = view === "up";
	for (let side of [-1, 1]) {
		let lift = Math.max(0, step * side) * 1.6;
		let x = MIDDLE + side * (isUp ? 7 : 11 - rise * 3);
		figure.draw(
			ball(x, y + 3, 5.4, 6 - rise, "abc"),
			ball(x + side, ground - lift - (isUp ? 0 : 1), 3.6, 2.4, isUp ? "ab" : "bc"),
		);
	}
	figure.draw(ball(MIDDLE, y, 9.4, 9, "abc"));
}

/** It from the front or from behind. */
function drawFacing(figure: Figure, moment: Moment): void {
	let { frame, isTired, isHurt, sink, step, thrust, view } = moment;
	let isUp = view === "up";
	let rise = riseOf(moment);
	let y = FEET - 9 - rise * 3 + sink * 0.5;
	let ground = FEET - 2.4;
	let head: Point = [
		MIDDLE + (isHurt ? -1.6 : 0),
		y - 13 + (isTired ? 4 : 0) - Math.max(0, thrust) * (isUp ? 2 : -2),
	];
	let open = choose(0.2, [thrust !== 0, 1.2], [isTired, -0.8]);
	let wings = () => {
		for (let side of [-1, 1]) drawWing(figure, [MIDDLE + side * 8, y - 5], side, open);
	};
	let legs = () => {
		for (let side of [-1, 1]) {
			let rest: Point = [
				MIDDLE + side * 5,
				ground + (isUp ? -5 : 1) - Math.max(0, -step * side) * 1.6,
			];
			let isStriking = side === 1 && thrust !== 0;
			let paw = isStriking ? pawOf(moment, [rest[0] + 8, rest[1]]) : rest;
			let shoulder: Point = [MIDDLE + side * 5.4, y];
			let elbow: Point = [(shoulder[0] + paw[0]) / 2 + side * 1.8, (shoulder[1] + paw[1]) / 2];
			drawForeleg(figure, shoulder, elbow, paw, 0);
			if (isStriking && thrust < 0 && !isUp)
				figure.mark(
					pixels([".Y.", "Y.Y", "YYY"], Math.round(paw[0] - 1.5), Math.round(paw[1] - 1)),
				);
		}
	};
	let top = () => figure.head([MIDDLE, y - 5], () => drawHead(figure, head, moment));
	if (isUp) legs();
	if (!isUp)
		drawTail(figure, [
			[MIDDLE + 8, y + 4],
			[MIDDLE + 18, y + 5],
			[MIDDLE + 19 + (frame % 2), y - 4],
		]);
	if (!isUp) wings();
	drawTrunk(figure, y, moment);
	if (!isUp) figure.mark(ball(MIDDLE, y - 1, 6, 5, "yY"));
	if (!isUp) legs();
	if (isUp) wings();
	top();
	if (isUp)
		drawTail(figure, [
			[MIDDLE, y + 5],
			[MIDDLE + 5, y + 8],
			[MIDDLE + 14, y + 6],
			[MIDDLE + 15 + (frame % 2), y - 1],
		]);
}

/** It on the floor, on its side as a statue that fell, with its legs out. */
function drawFallen(figure: Figure, moment: Moment): void {
	let way = moment.view === "up" ? -1 : 1;
	let at = (x: number, y: number): Point => [MIDDLE + x * way, y];
	drawTail(figure, [at(-13, 38), at(-20, 41), at(-24, 38)]);
	for (let [hip, paw] of [
		[-13, -9],
		[4, 9],
		[-9, -3],
		[8, 15],
	] as const)
		drawLeg(figure, at(hip, 37), at(paw, 42.4), "bc", way);
	figure.draw(limb([at(-12, 36), at(4, 36)], 7, 6.4, "abc"));
	drawWing(figure, at(-2, 34), -way, -0.4);
	figure.head(at(8, 36), () => drawHead(figure, at(14, 33), moment));
}

/** Draws it in a moment. */
function drawSphinx(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	if (moment.pose === "fall" && moment.frame === 1) drawFallen(figure, moment);
	else if (moment.view === "side") drawSide(figure, moment);
	else drawFacing(figure, moment);
	return figure;
}

/** The Sphinx. */
export const SPHINX: StyleCreature = {
	head: 32,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FEET],
		shadow: 1.7,
		rest: null,
		draw: drawSphinx,
		palettes: coatsOf({
			a: "#f8dc98",
			b: "#d0a05c",
			c: "#8c6040",
			d: "#5cb0e8",
			e: "#2c68b8",
			f: "#203c7c",
			s: "#f0c498",
			S: "#bc8464",
			y: "#ffdc60",
			Y: "#c08830",
			r: "#c04850",
			x: "#30b8a0",
		}),
	},
};
