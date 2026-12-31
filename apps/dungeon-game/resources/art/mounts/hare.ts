/**
 * The hare: an arched back, great hind legs and long ears that the wind lays back as it runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point, Tones } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, limb, shaped } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, FRAME, legPair, mark } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	".ooo........ooo.",
	"oadao......oadbo",
	"oaiao......oaibo",
	"oaiao......oaibo",
	".oaiao....oaibo.",
	".oaiaoooooobibo.",
	"..oaaaaaaabbbo..",
	".oaaaaaaabbbbbo.",
	".oaxxaaaabbxxbo.",
	".oaxwaaaabbwxbo.",
	".oaxxaaabbbxxbo.",
	".oaaaawnnwbbbbo.",
	"..obawwnnwwbco..",
	"...obwwwwwwco...",
	"....oowwwwoo....",
	"......oooo......",
];

/** How high its leaps are, over those of the rest. */
const HOP = 1.5;

/** One of the hind legs: folded under it, or stretched back as it leaps. */
function hindLeg(figure: Figure, y: number, away: number, tones: Tones, moment: Moment): void {
	let ground = FRAME.y - 1 - hopOf(moment) * 0.75;
	let { isMoving, reach } = moment;
	figure.draw(ball(17 + away, y + 0.8, 5, 4.8, tones));
	if (isMoving && reach > 0) {
		let foot: Point = [9 + away - reach * 3, ground - 1];
		figure.draw(limb([[14 + away, y + 3], foot], 1.9, 1.4, tones));
		return;
	}
	let toes: Point = [21 + away - reach * 2, ground - 0.4];
	figure.draw(limb([[14 + away, ground - 0.6], toes], 1.5, 1.6, tones));
}

/** One of the fore legs, which reach far ahead as it leaps. */
function foreLeg(figure: Figure, y: number, away: number, tones: Tones, moment: Moment): void {
	let ground = FRAME.y - 1 - hopOf(moment) * 0.75;
	let { reach } = moment;
	let x = 31.5 + away + (reach > 0 ? reach * 6 : reach * 3.4);
	let foot: Point = [x, ground - (reach > 0 ? 2 : 0.4)];
	let knee: Point = [(31 + away + x) / 2, y + 3.6];
	figure.draw(
		shaped([[31 + away, y + 1], knee, foot], [2, 1.5, 1.2], tones),
		ball(x + 0.6, foot[1], 1.8, 1.2, "k"),
	);
}

/** An ear from the side, which lies back as it runs. */
function ear(figure: Figure, [x, y]: Point, tones: Tones, moment: Moment): void {
	let wind = moment.isMoving ? 1.5 + moment.reach : 0;
	let root: Point = [x - 1.6, y - 2.6];
	let bend: Point = [x - 4.6 - wind, y - 7 + wind * 0.8];
	let tip: Point = [x - 7.6 - wind * 1.8, y - 9.4 + wind * 2.2];
	figure.draw(shaped([root, bend, tip], [1.5, 2, 1], tones));
	figure.mark(ball(tip[0], tip[1], 1.1, 1.1, "d"));
	if (tones !== "c") figure.mark(limb([root, bend], 0.5, 0.7, "i"));
}

/** How high it is off the floor. */
function hopOf({ isMoving, rise }: Moment): number {
	return isMoving ? rise * HOP : 0;
}

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	hindLeg(figure, y, 2.4, "cd", moment);
	foreLeg(figure, y, 2.4, "cd", moment);
	figure.draw(ball(11.6, y - 2.4, 2.6, 2.4, "wW"));
	figure.draw(
		ball(18.5, y - 0.4, 6.6, 5.6, "abc"),
		ball(25, y - 0.6, 6.4, 5, "abc"),
		ball(30.6, y - 0.6, 5, 4.6, "abc"),
	);
	figure.mark(ball(32, y + 2.4, 3, 1.8, "wW"));
	foreLeg(figure, y, 0, "abc", moment);
	hindLeg(figure, y, 0, "abc", moment);
	let [x, top] = [36.4 + moment.reach * 0.7, y - 4.6];
	ear(figure, [x + 1.8, top], "c", moment);
	figure.draw(ball(x, top, 4.8, 4, "abc"), ball(x + 3.4, top + 1, 3, 2.7, "abc"));
	ear(figure, [x, top], "bc", moment);
	figure.mark(
		mark(["nn", "n."], x + 5, top - 0.4),
		mark(["www", ".ww"], x + 3, top + 1.6),
		mark(["xx", "wx", "xx"], x + 0.4, top - 2),
	);
	if (moment.isWild !== true) cloth(figure, [24, y - 4.6], 6, 5.2);
}

/** Both ears from the front or from behind, open to the sides. */
function ears(figure: Figure, y: number, hop: number, isFront: boolean): void {
	for (let side of [-1, 1]) {
		let at = (across: number, up: number): Point => [FRAME.x + side * across, y - up];
		let root = at(3, 3);
		let bend = at(7.6, (isFront ? 5.4 : 6) - hop * 0.5);
		let tip = at(11.6, (isFront ? 4 : 4.6) - hop);
		let tones: Tones = "bc";
		if (isFront) tones = side < 0 ? "a" : "b";
		figure.draw(shaped([root, bend, tip], [1.6, 2, 1.1], tones));
		if (isFront) figure.mark(limb([root, bend], 0.6, 0.8, "i"));
		figure.mark(ball(tip[0], tip[1], 1.1, 1.1, "d"));
	}
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	let hop = hopOf(moment);
	for (let side of [-1, 1]) behind.draw(ball(FRAME.x + side * 6.4, y + 2.6, 3.4, 4.4, "bc"));
	behind.draw(ball(FRAME.x, y - 0.6, 7.2, 6, "abc"));
	for (let side of [-1, 1]) {
		front.draw(ball(FRAME.x + side * 6.6, FRAME.y - 1 - hop * 0.6, 2.6, 1.4, "k"));
	}
	let still = { ...moment, isMoving: false };
	legPair(front, still, { spread: 2.6, top: y + 3, thick: 1.7, tones: "bc", hoof: "k" });
	let head = y + 0.8;
	front.draw(ball(FRAME.x, y + 2.6, 5.4, 4, "abc"));
	front.mark(ball(FRAME.x, y + 4.4, 3, 2, "wW"));
	ears(front, head, hop, true);
	front.draw(ball(FRAME.x, head, 5.8, 4.8, "abc"), ball(FRAME.x, head + 2.6, 3.4, 2.2, "wW"));
	front.mark(
		mark(["nn"], FRAME.x - 1, head + 1.2),
		mark(["xx....xx", "xw....wx", "xx....xx"], FRAME.x - 4, head - 1.8),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	let hop = hopOf(moment);
	ears(behind, y - 4.4, hop, false);
	behind.draw(ball(FRAME.x, y - 5, 5.6, 4.6, "abc"));
	for (let side of [-1, 1]) {
		behind.draw(
			ball(FRAME.x + side * 5.4, y + 2.4, 3.8, 4.4, "abc"),
			ball(FRAME.x + side * 6, FRAME.y - 1.2 - hop * 0.6, 2.4, 1.4, "k"),
		);
	}
	behind.draw(ball(FRAME.x, y + 0.4, 7, 6, "abc"), ball(FRAME.x, y + 4, 2.8, 2.5, "wW"));
}

/** The hare, the fastest of all. */
export const HARE: MountLook = {
	back: 10,
	face: FACE,
	palette: {
		o: "#241c28",
		a: "#f4e4cc",
		b: "#c8a888",
		c: "#8c6c60",
		d: "#5c4448",
		w: "#ffffff",
		W: "#dcd0d0",
		x: "#201018",
		n: "#f0a0a0",
		i: "#f0b8a8",
		k: "#fff4e4",
	},
	draw(view, moment, behind, front) {
		let y = 23.4 - hopOf(moment);
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
