/**
 * The porcupine: a round nose under a fan of quills, which lie back when it runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, flat, limb } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, feetAt, FRAME, leg, legPair, mark, SWING } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	"..q..q.qq.q..q..",
	"..rq.rqrrqr.qr..",
	"q..rrrrrrrrrr..q",
	".qrrrrrrrrrrrrq.",
	"..rroaaaaabbrr..",
	"qrroaaaaabbbborq",
	".rroaaaaabbbborr",
	"qroavxasssaxvbor",
	".roaxxsssssxxbor",
	"qrobsssssssssbor",
	".rrosssnnsssSorr",
	"qrrossnnnnssSorq",
	"..rroosnnsSoorr.",
	".q.rrosssSSorr.q",
	"....q.ooooo.q...",
	"................",
];

/** A quill from its root: its angle in degrees from the top, its length, and half its width at the root. */
type Quill = readonly [across: number, down: number, angle: number, length: number];

/** Draws a quill, dark at its root and pale at its point. */
function quill(figure: Figure, [x, y]: Point, angle: number, length: number, wide = 1.5): void {
	let turn = (angle * Math.PI) / 180;
	let [ahead, down] = [Math.sin(turn), -Math.cos(turn)];
	let at = (far: number, aside: number): Point => [
		x + ahead * far - down * aside,
		y + down * far + ahead * aside,
	];
	figure.draw(flat([at(0, -wide), at(0, wide), at(length, 0)], "r"));
	figure.mark(limb([at(length * 0.45, 0), at(length - 0.6, 0)], 0.8, 0.5, "q"));
}

/** The quills of its side: the ones behind its body, over it, and on its head. */
const SIDE_QUILLS = {
	behind: [
		[13.5, 3, -104, 9],
		[13, 0.4, -86, 11],
		[14, -2, -70, 12],
		[16, -3.6, -54, 12.5],
		[18.4, -4.4, -40, 11],
	],
	over: [
		[15, 1.8, -96, 7],
		[16.4, -1, -78, 7.5],
		[20.5, 3.6, -100, 6.5],
		[31.6, -3, -44, 8],
	],
	head: [
		[-3, -3, -34, 7],
		[-1, -3.6, -20, 6],
	],
} as const satisfies Readonly<Record<string, ReadonlyArray<Quill>>>;

/** The quills of its back, seen from behind. */
const BACK_QUILLS: ReadonlyArray<Quill> = [
	[-4, -1, -120, 6.4],
	[4, -1, 120, 6.4],
	[-4.4, 2.4, -140, 6.4],
	[4.4, 2.4, 140, 6.4],
	[-1.8, 0.6, -165, 6.4],
	[1.8, 0.6, 165, 6.4],
	[0, 2.4, 180, 6.4],
];

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let { isMoving, reach } = moment;
	let feet = feetAt(moment, 18, 31, 3.8);
	leg(figure, [19, y + 3], feet.farHind, [1.9, 1.4], "dd", "k");
	leg(figure, [31, y + 3], feet.farFore, [1.8, 1.4], "dd", "k");
	let lay = isMoving ? -10 - reach * 4 : 0;
	if (moment.isBristling === true) lay = 16;
	let long = moment.isBristling === true ? 1.15 : 1;
	for (let [across, down, angle, length] of SIDE_QUILLS.behind)
		quill(figure, [across, y + down], angle + lay, length * long);
	figure.draw(
		ball(18, y, 6.8, 5.8, "bcd"),
		ball(25, y - 0.2, 7, 5.4, "bcd"),
		ball(30.6, y + 0.2, 5.6, 5, "abc"),
	);
	if (moment.isBristling === true)
		for (let index = 0; index < 4; index++)
			quill(figure, [20 + index * 3.6, y - 4], -30 + index * 12, 11);
	for (let [across, down, angle, length] of SIDE_QUILLS.over)
		quill(figure, [across, y + down], angle + lay * 0.6, length * long, 1.2);
	leg(figure, [17, y + 3], feet.hind, [2.4, 1.5], "bcd", "k");
	leg(figure, [30, y + 3], feet.fore, [2.1, 1.5], "bcd", "k");
	let [x, top] = [36.4 + reach * 0.5, y - 1];
	for (let [across, down, angle, length] of SIDE_QUILLS.head)
		quill(figure, [x + across, top + down], angle + lay, length * long, 1.2);
	figure.draw(
		ball(x, top, 4.8, 4.4, "abc"),
		ball(x + 3.8, top + 1.6, 3.2, 2.6, "sS"),
		ball(x - 2.2, top - 1.4, 1.5, 1.6, "sS"),
	);
	figure.mark(
		mark(["nn", "nn"], x + 5.6, top),
		mark(["xx", "vx"], x + 1.2, top - 1.8),
		mark(["nn"], x + 3.4, top + 2.8),
	);
	if (moment.isWild !== true) cloth(figure, [24.4, y - 4.8], 5.8, 5.4);
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	for (let angle of [-96, -78, -60, -42, -26, 26, 42, 60, 78, 96]) {
		quill(behind, [FRAME.x + Math.sign(angle) * 3.6, y - 0.6], angle, 10.6);
	}
	behind.draw(ball(FRAME.x, y - 0.8, 7.6, 6.2, "bcd"));
	legPair(front, moment, { spread: 4.8, top: y + 3, thick: 1.8, tones: "bc", hoof: "k" });
	let head = y + 1.4;
	for (let angle of [-100, -72, -44, 44, 72, 100])
		quill(front, [FRAME.x + Math.sign(angle) * 3.4, head - 0.6], angle, 7.6, 1.7);
	for (let angle of [-20, 20, 0]) quill(front, [FRAME.x + angle / 7, head - 2.6], angle, 5.4, 1.7);
	front.draw(ball(FRAME.x, head, 5.6, 4.6, "abc"));
	front.mark(
		ball(FRAME.x, head + 1.6, 4.6, 3.2, "sS"),
		mark(["nn", "nn"], FRAME.x - 1, head + 1),
		mark(["vx....xv", "xx....xx"], FRAME.x - 4, head - 1.4),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	for (let angle of [-28, 0, 28]) quill(behind, [FRAME.x + angle / 7, y - 7], angle, 6);
	behind.draw(ball(FRAME.x, y - 4, 6, 5, "bcd"));
	legPair(behind, moment, { spread: 4.8, top: y + 3, thick: 2, tones: "bc", hoof: "k" });
	for (let angle of [-88, -68, 68, 88])
		quill(behind, [FRAME.x + Math.sign(angle) * 4.6, y - 1], angle, 9);
	behind.draw(ball(FRAME.x, y + 0.4, 7.6, 6.2, "bcd"));
	for (let [across, down, angle, length] of BACK_QUILLS)
		quill(behind, [FRAME.x + across, y + down], angle + swing * 5, length);
}

/** The porcupine, which nobody hits from up close for free. */
export const PORCUPINE: MountLook = {
	back: 10,
	face: FACE,
	palette: {
		o: "#201820",
		a: "#c0a090",
		b: "#8c6c68",
		c: "#5c4650",
		d: "#42323e",
		q: "#fff0d0",
		r: "#6c4844",
		x: "#180e14",
		v: "#ffffff",
		n: "#38242c",
		s: "#f0c8a8",
		S: "#c89880",
		k: "#4c3840",
	},
	draw(view, moment, behind, front) {
		let y = 23.4 - moment.rise * 0.8;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
