/**
 * The Chimera: a lion with the neck of a goat growing out of its back and a snake for a tail. The three share one
 * body and take turns: the head that leads is bright, with its eyes lit, and the other two bow in the shade.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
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

/** The size of its drawing, and the place of its feet. */
const FRAME = { width: 76, height: 66 } as const;
const FEET: Point = [38, 59];

/** The phase each head leads in. */
const LION = 0;
const GOAT = 1;
const SNAKE = 2;

/** What one of its heads is doing: whether it leads, and how far it is gathering or striking. */
interface Lead {
	leads: boolean;
	gather: number;
	strike: number;
	view: Moment["view"];
	isShut: boolean;
	/** How far it sinks: those that wait bow, and all of them do when it is out of breath. */
	bow: number;
}

/** What the head of a phase does in a moment; only the one that leads moves to attack. */
function leadOf({ isHurt, isTired, phase, thrust, view }: Moment, head: number): Lead {
	let leads = phase === head;
	return {
		leads,
		view,
		gather: leads && !isHurt ? Math.max(0, -thrust) : 0,
		strike: leads ? Math.max(0, thrust) : 0,
		isShut: isHurt || isTired || !leads,
		bow: (leads ? 0 : 3) + choose(0, [isTired, 4], [isHurt, 2]),
	};
}

/** An eye: wide and lit in the head that leads, and a line in those that wait. */
function drawEye(figure: Figure, [x, y]: Point, { isShut }: Lead): void {
	let eye = isShut ? ["...", "ooo"] : ["ooo", "xxx", "xxx"];
	figure.mark(pixels(eye, Math.round(x - 1.5), Math.round(y - 1.5)));
}

/** The place at a share of the way between two others. */
function between([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/** A broad paw of three toes with a line between them, turned forwards from its side. */
function drawPaw(figure: Figure, [x, y]: Point, isSide: boolean, tones: string): void {
	let toes = isSide ? [-1.6, 1.8, 4.6] : [-3.8, 3.8, 0];
	figure.draw(
		ball(x, y - 0.8, 4.4, 2.8, tones),
		...toes.map((across) => ball(x + across, y + 0.4, 2.7, 2.2, tones)),
	);
	for (let across of isSide ? [0.4, 3.4] : [-2, 1])
		figure.mark(ball(Math.round(x + across) + 0.5, Math.round(y) + 1, 0.6, 1.1, "o"));
}

/** A foreleg from its side: the shoulder, an elbow bent backwards, the forearm and a thin wrist. */
function drawForeleg(figure: Figure, hip: Point, foot: Point, tones: string): void {
	let elbow = between(hip, foot, 0.45);
	let wrist: Point = [foot[0] - 0.6, foot[1] - 3.4];
	figure.draw(
		shaped(
			[hip, [elbow[0] - 2.6, elbow[1]], between(elbow, wrist, 0.5), wrist],
			[6, 3.6, 3.8, 2.3],
			tones,
		),
	);
	drawPaw(figure, foot, true, tones);
}

/** A hind leg from its side: a round haunch, the knee ahead, the hock bent backwards and the paw. */
function drawHindleg(figure: Figure, hip: Point, foot: Point, tones: string): void {
	let knee: Point = [(hip[0] + foot[0]) / 2 + 3, hip[1] + 4.4];
	let hock: Point = [foot[0] - 4, foot[1] - 5];
	figure.draw(
		ball(hip[0], hip[1] - 1, 7, 6.6, tones),
		shaped([hip, knee, hock, [foot[0] - 1.4, foot[1] - 1]], [6, 4.2, 2.2, 2.2], tones),
	);
	drawPaw(figure, foot, true, tones);
}

/** A leg from the front or from behind, bowed outwards at the elbow and thin over the paw. */
function drawLeg(figure: Figure, hip: Point, foot: Point, tones: string, side: number): void {
	let elbow: Point = [(hip[0] + foot[0]) / 2 + side * 1.6, (hip[1] + foot[1]) / 2 - 1];
	figure.draw(shaped([hip, elbow, [foot[0], foot[1] - 2.6]], [5.8, 4.4, 2.6], tones));
	drawPaw(figure, foot, false, tones);
}

/** The lion's muzzle, whose jaw drops as far as it is about to bite. */
function drawMuzzle(figure: Figure, [x, y]: Point, { gather, strike }: Lead): void {
	let open = gather * 3 + strike * 4;
	if (open > 0) {
		figure.draw(ball(x, y + 1 + open, 4.6, 2.8, "bc"));
		figure.mark(ball(x, y + 1 + open * 0.5, 3.6, 1 + open * 0.5, "r"));
		figure.mark(pixels(["w...w", "w...w"], Math.round(x - 2.5), Math.round(y + 2)));
	}
	figure.mark(ball(x, y, 5, 3, "u"));
	figure.mark(ball(x, y - 1.6, 2.2, 1.4, "k"));
}

/** The lion's head: a face as broad as its mane of eleven thick locks lets it be. */
function drawLion(figure: Figure, [x, y]: Point, lead: Lead): void {
	let { leads, view } = lead;
	let corners = Array.from({ length: 22 }, (_, index): Point =>
		reach([x, y], (index * 360) / 22, index % 2 === 0 ? 13 : 10.4),
	);
	figure.draw(flat(corners, leads ? "e" : "f"));
	if (view === "up") {
		figure.mark(ball(x - 1.4, y - 2, 7.6, 6.4, leads ? "d" : "e"));
		return;
	}
	let isSide = view === "side";
	let front = isSide ? 3 : 0;
	figure.draw(ball(x + front, y, 8.2, 7.6, leads ? "abc" : "bbc"));
	for (let side of isSide ? [0.8] : [-1, 1])
		drawEye(figure, [x + front + side * 4.4, y - 1.6], lead);
	drawMuzzle(figure, [x + front * 1.9, y + 3.6], lead);
}

/** One of the goat's horns, thick and bent backwards. */
function drawHorn(figure: Figure, [x, y]: Point, bend: number): void {
	figure.draw(
		limb(
			curve([
				[x, y],
				[x + bend * 0.5, y - 6],
				[x + bend * 1.3, y - 6],
				[x + bend * 1.6, y - 1],
			]),
			2.5,
			1.1,
			"iI",
		),
	);
}

/** The goat: its neck out of the back, a long face, and horns it lowers to charge. */
function drawGoat(figure: Figure, root: Point, [x, y]: Point, lead: Lead): void {
	let isSide = lead.view === "side";
	let low = lead.gather * 2 + lead.strike * 4;
	let tones = lead.leads ? "gGh" : "GGh";
	figure.draw(
		shaped(
			[root, between(root, [x, y], 0.5), [x - (isSide ? 1 : 0), y + 3]],
			[7.6, 4.6, 3.8],
			tones,
		),
	);
	for (let side of isSide ? [-1] : [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 3, y - 3],
					[x + side * 11, y + 1],
					[x + side * 3.6, y + 3.4],
				],
				"G",
			),
		);
	figure.draw(ball(x, y, 6.8, 6.4, tones));
	for (let side of isSide ? [-1] : [-1, 1])
		drawHorn(figure, [x + side * 2.6, y - 4 + low * 0.4], side * (isSide ? 5 - low : 5));
	if (lead.view === "up") return;
	let nose: Point = isSide ? [x + 6.6 - low * 0.3, y + 2.6 + low * 0.7] : [x, y + 5];
	figure.draw(limb([[x + (isSide ? 1.6 : 0), y + 1.6], nose], 4.2, 3.2, tones));
	figure.mark(ball(nose[0] + (isSide ? 1.4 : 0), nose[1] + 0.6, 1.6, 1, "k"));
	for (let side of isSide ? [0.4] : [-1, 1]) drawEye(figure, [x + side * 4, y - 0.4], lead);
}

/** The jaws of the snake seen from its side, which open as it spits. */
function drawJaws(figure: Figure, [x, y]: Point, open: number, tones: string): void {
	if (open > 0)
		figure.draw(
			limb(
				[
					[x, y + 1.6],
					[x + 7, y + 2.4 + open],
				],
				2.6,
				1.6,
				"r",
			),
		);
	figure.draw(
		ball(x, y, 5.4, 4.8, tones),
		limb(
			[
				[x + 1, y],
				[x + 7, y - open * 0.4],
			],
			4.4,
			3,
			tones,
		),
	);
}

/** The snake: a tail that swells in its middle and thins to a neck under a broad flat head. */
function drawSnake(figure: Figure, places: ReadonlyArray<Point>, lead: Lead): void {
	let [x, y] = places.at(-1)!;
	let tones = lead.leads ? "stT" : "ttT";
	let open = lead.gather * 1.6 + lead.strike * 3.4;
	let path = curve(places).filter(
		(_, index, { length }) => index % 2 === 0 || index === length - 1,
	);
	let radii = path.map((_, index) => {
		let share = index / (path.length - 1);
		return share < 0.45 ? 3.4 + share * 3.6 : 5 - (share - 0.45) * 5;
	});
	figure.draw(shaped(path, radii, tones));
	if (lead.view === "side") {
		drawJaws(figure, [x, y], open, tones);
		drawEye(figure, [x + 2.4, y - 1], lead);
		return;
	}
	figure.draw(ball(x, y, 6.6, 5.4, tones));
	if (lead.view === "up") return;
	if (open > 0) figure.mark(ball(x, y + 3, 3.2, open * 0.6, "r"));
	for (let side of [-1, 1]) drawEye(figure, [x + side * 3.4, y - 0.6], lead);
}

/** Its three heads in a moment. */
function headsOf(moment: Moment): [lion: Lead, goat: Lead, snake: Lead] {
	return [leadOf(moment, LION), leadOf(moment, GOAT), leadOf(moment, SNAKE)];
}

/** It from its side, facing right. */
function drawSide(figure: Figure, moment: Moment): void {
	let { frame, isHurt, phase, pose, sink, step, thrust } = moment;
	let [lion, goat, snake] = headsOf(moment);
	let isCharging = phase !== SNAKE;
	let push = choose(0, [isHurt, -2], [isCharging, thrust * 3]);
	let [x, y] = [36 + push, 40 + sink];
	let sway = step + (pose === "idle" ? frame : 0);
	let far = isCharging ? Math.max(0, thrust) * 4 : 0;
	let hind = (stride: number, tones: string, at: number): void =>
		drawHindleg(
			figure,
			[x - 9 + at, y + 4],
			[26 + at + stride * 4 - far * 0.6, 57 - Math.max(0, stride) * 1.6],
			tones,
		);
	let fore = (stride: number, tones: string, at: number): void =>
		drawForeleg(
			figure,
			[x + 10 + at, y + 4],
			[47 + at + stride * 4 + far, 57 - Math.max(0, stride) * 1.6 - far * 0.5],
			tones,
		);
	hind(-step, "bc", 3);
	fore(step, "bc", 3);
	let head: Point = [
		x - 21 + sway - snake.gather * 4 + snake.strike * 22,
		y - 19 + snake.bow * 1.6 - snake.strike * 4,
	];
	let drawTail = (): void =>
		drawSnake(
			figure,
			[[x - 13, y], [x - 23, y - 1], [x - 26 + snake.strike * 4, y - 12], head],
			snake,
		);
	if (snake.strike === 0) drawTail();
	figure.draw(
		limb(
			[
				[x - 9, y],
				[x + 9, y - 1],
			],
			9,
			9.6,
			"abc",
		),
	);
	hind(step, "abc", 0);
	let goatAt: Point = [
		x - 1 - goat.gather * 3 + goat.strike * 8 - snake.strike * 6,
		y - 22 + goat.bow + goat.gather * 2 + goat.strike * 4,
	];
	figure.head([x - 3, y - 6], () => drawGoat(figure, [x - 4, y - 4], goatAt, goat));
	if (snake.strike > 0) drawTail();
	fore(-step, "abc", 0);
	let lionAt: Point = [
		x + 17 - lion.gather * 2 + lion.strike * 2,
		y - 6 + lion.bow * 0.8 + lion.gather,
	];
	figure.head([lionAt[0] - 6, lionAt[1] + 5], () => drawLion(figure, lionAt, lion));
}

/** It from the front: the lion before all, the goat over it and the snake beside. */
function drawDown(figure: Figure, moment: Moment): void {
	let { frame, pose, sink, step } = moment;
	let [lion, goat, snake] = headsOf(moment);
	let [x, y] = [38, 40 + sink];
	let sway = step + (pose === "idle" ? frame : 0);
	let snakeAt: Point = [
		x + 17 + sway - snake.strike * 3,
		y - 22 + snake.bow * 1.5 - snake.gather * 3 + snake.strike * 8,
	];
	drawSnake(figure, [[x + 6, y - 2], [x + 18, y - 3], [x + 21, y - 12], snakeAt], snake);
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 8, y + 3], [x + side * 11 - 0.6, 54], "bc", side);
	let goatAt: Point = [x - 7, y - 22 + goat.bow + goat.gather * 2 + goat.strike * 7];
	figure.head([x - 5, y - 10], () => drawGoat(figure, [x - 4, y - 6], goatAt, goat));
	figure.draw(ball(x, y, 12, 10, "abc"));
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 6, y + 5],
			[x + side * (6 + lion.strike * 2) - 0.6, 57 - Math.max(0, step * side) * 2],
			"abc",
			side,
		);
	let lionAt: Point = [x + 1, y - 4 + lion.bow * 0.7 - lion.gather + lion.strike * 3];
	figure.head([lionAt[0], lionAt[1] + 7], () => drawLion(figure, lionAt, lion));
}

/** It from behind: the snake before all, then the neck of the goat, and the mane at the far end. */
function drawUp(figure: Figure, moment: Moment): void {
	let { frame, pose, sink, step } = moment;
	let [lion, goat, snake] = headsOf(moment);
	let [x, y] = [38, 42 + sink];
	let sway = step + (pose === "idle" ? frame : 0);
	let lionAt: Point = [x + 4, y - 14 + lion.bow * 0.6 + lion.gather * 2 - lion.strike * 4];
	figure.head([lionAt[0], lionAt[1] + 7], () => drawLion(figure, lionAt, lion));
	figure.draw(ball(x, y, 12.4, 11, "abc"));
	let goatAt: Point = [x - 8, y - 25 + goat.bow + goat.gather * 3 - goat.strike * 3];
	figure.head([x - 6, y - 8], () => drawGoat(figure, [x - 4, y - 5], goatAt, goat));
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 7, y + 5],
			[x + side * 8 - 0.6, 57 - Math.max(0, step * side) * 2],
			"abc",
			side,
		);
	let snakeAt: Point = [
		x + 15 + sway - snake.strike * 5,
		y - 9 + snake.bow * 1.4 + snake.gather * 3 - snake.strike * 11,
	];
	drawSnake(figure, [[x, y + 6], [x + 10, y + 8], [x + 19, y + 2], snakeAt], snake);
}

/** Draws it in a moment. */
function drawChimera(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let draw = { down: drawDown, side: drawSide, up: drawUp }[moment.view];
	draw(figure, moment);
	return figure;
}

/** The Chimera. */
export const CHIMERA: StyleCreature = {
	phases: 3,
	head: 48,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.8,
		rest: "back",
		draw: drawChimera,
		palettes: coatsOf({
			a: "#ffd078",
			b: "#e09c40",
			c: "#94582c",
			d: "#f08040",
			e: "#c8502c",
			f: "#843428",
			g: "#f8f8ff",
			G: "#b4bcd8",
			h: "#6c74a0",
			s: "#a8f078",
			t: "#48a858",
			T: "#246048",
			i: "#f8dc9c",
			I: "#a47448",
			u: "#fff0c8",
			r: "#d83c50",
			k: "#38202c",
			x: "#fff468",
		}),
	},
};
