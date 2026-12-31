/**
 * The armadillo: a banded shell to sit on, a long nose and two leaf ears. Scared, it is a ball with nothing
 * to hold on to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point, Shape } from "../creatures/figure";
import type { Grid } from "../sprite";

import { flat, limb, shaped } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, feetAt, FRAME, leg, legPair, mark, piece } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	"..oo........oo..",
	".onno......oNNo.",
	".onnnoooooonNNo.",
	".onnaaaaaabbNNo.",
	"..oaaaaaabbbbo..",
	"..oaddaaaddbbo..",
	"..oaaaaabbbbbo..",
	"..odddddddddco..",
	"..ossssssssSSo..",
	"..oxxssssssxxo..",
	"..oxwssssssxwo..",
	"...osssssssSo...",
	"....ossssSSo....",
	".....osssSo.....",
	".....oxxxxo.....",
	"......oooo......",
];

/** How the light falls on the shell, by how far to the right and down of its middle. */
function shade(across: number, down: number, edge: number): string {
	return across * 0.5 + down * 0.85 < edge ? "a" : "b";
}

/** The shell from the side: plates at both ends and bands in the middle. */
function sideShell(y: number): Shape {
	return (column, row) => {
		if (row > y + 4) return null;
		let [across, down] = [(column - 23.4) / 11.8, (row - (y + 4)) / 11];
		if (Math.abs(across) ** 2.7 + Math.abs(down) ** 2.4 > 1) return null;
		if (row > y + 2.6) return "c";
		let isBanded = column > 18 && column < 30;
		if (isBanded && Math.floor(column) % 3 === 0) return "d";
		if (row > y + 0.8 && row < y + 1.8) return "g";
		let isDotted = !isBanded && (Math.floor(column) + Math.floor(row)) % 3 === 0;
		if (isDotted && across * 0.5 + down * 0.85 > -0.72) return "g";
		return shade(across, down, -0.55);
	};
}

/** The shell from the front, open at the bottom. */
function frontShell(middle: number, wide: number, high: number): Shape {
	return (column, row) => {
		let [across, down] = [(column - FRAME.x) / wide, (row - middle) / high];
		let far = Math.abs(across) ** 2.5 + down * down;
		if (far > 1 || row > middle) return null;
		if (row > middle - 1.4) return "c";
		return far > 0.62 && far < 0.76 ? "d" : shade(across, down, -0.5);
	};
}

/** The shell from behind, with its bands across. */
function backShell(middle: number): Shape {
	return (column, row) => {
		let [across, down] = [(column - FRAME.x) / 9.8, (row - middle) / 12];
		if (across * across + down * down > 1 || row > middle) return null;
		if (row > middle - 1.4) return "c";
		return Math.floor(middle - row) % 3 === 0 ? "d" : shade(across, down, -0.42);
	};
}

/** The animal rolled up: bands from pole to pole around it, and the plate of its head closing them below. */
function drawBall(figure: Figure): void {
	let [x, y, size] = [FRAME.x, FRAME.y - 9.5, 9.6];
	let head: Point = [x + 1.5, y + 5.4];
	figure.draw((column, row) => {
		let [across, down] = [(column - x) / size, (row - y) / size];
		if (Math.hypot(across, down) > 1) return null;
		let around = across / Math.sqrt(Math.max(0.05, 1 - down * down));
		let band = (((around + 1) * 3.5) % 1) * size * 0.29 * Math.sqrt(1 - down * down);
		if (band < 1 && Math.abs(around) < 0.93) return "d";
		if (down > 0.72) return "c";
		return shade(across, down, -0.38);
	});
	figure.draw(
		piece(
			head,
			[
				[-4.6, -1],
				[-2.4, -4.4],
				[2.4, -4.4],
				[4.6, -1],
				[0, 4],
			],
			"g",
		),
	);
	figure.mark(
		mark(["bbb"], head[0] - 1.5, head[1] - 3.4),
		mark(["n...N"], head[0] - 2.5, head[1] - 1),
	);
}

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let { reach } = moment;
	let feet = feetAt(moment, 18, 31, 3.6);
	leg(figure, [19, y + 3], feet.farHind, [1.9, 1.5], "SS", "k");
	leg(figure, [31, y + 3], feet.farFore, [1.9, 1.5], "SS", "k");
	leg(figure, [17.5, y + 3], feet.hind, [2.2, 1.6], "sS", "k");
	leg(figure, [30, y + 3], feet.fore, [2.2, 1.6], "sS", "k");
	let tail: Point[] = [
		[13, y + 2],
		[8, y + 3.4 - reach],
		[2.5, y + 5 - reach * 2],
	];
	figure.draw(shaped(tail, [2.4, 1.5, 0.7], "bgc"));
	for (let x of [10.5, 7.5, 4.5]) {
		figure.mark(mark(["c", "c"], x, y + 2.4 - (reach * (13 - x)) / 6));
	}
	let head: Point = [36 + reach * 0.6, y + 0.6];
	let [x, top] = head;
	figure.draw(
		piece(
			head,
			[
				[-2.4, -2],
				[-4.6, -8.4],
				[0.6, -6.6],
				[0.6, -2.4],
			],
			"N",
		),
	);
	let nose: Point[] = [
		[x - 1, top],
		[x + 4, top + 1.8],
		[x + 8.6, top + 3.4],
	];
	figure.draw(limb(nose, 3.6, 1.1, "sS"));
	figure.draw(
		piece(
			head,
			[
				[-3.6, -1.6],
				[-1, -4],
				[3, -1.6],
				[2, 0],
				[-3.4, 0.6],
			],
			"b",
		),
	);
	figure.draw(
		piece(
			head,
			[
				[-3, -3],
				[-3.2, -9.4],
				[1.4, -6.6],
				[-0.4, -2.6],
			],
			"n",
		),
	);
	figure.mark(mark(["xx", "wx"], x + 1.6, top - 0.8), mark(["x"], x + 8.8, top + 2.6));
	figure.draw(sideShell(y));
	if (moment.isWild !== true) cloth(figure, [23.6, y - 6], 6.2, 5.4);
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	behind.draw(frontShell(y + 4, 10, 11));
	legPair(front, moment, { spread: 5, top: y + 3, thick: 1.9, tones: "sS", hoof: "k" });
	front.draw(frontShell(y + 4, 9, 7.6));
	let head: Point = [FRAME.x, y + 2];
	for (let side of [-1, 1]) {
		let leaf: Point[] = [
			[side * 1.6, -2.4],
			[side * 3, -7],
			[side * 6.4, -6],
			[side * 4.6, -1.4],
		];
		front.draw(piece(head, leaf, side < 0 ? "n" : "N"));
	}
	front.draw(
		piece(
			head,
			[
				[-4, -3],
				[4, -3],
				[3.4, 1],
				[1.6, 5],
				[-1.6, 5],
				[-3.4, 1],
			],
			"s",
		),
		piece(
			head,
			[
				[-4, -3.4],
				[4, -3.4],
				[2.4, 0],
				[-2.4, 0],
			],
			"b",
		),
	);
	front.mark(
		mark(["xx"], FRAME.x - 1, head[1] + 4),
		mark(["wx..xw", "xx..xx"], FRAME.x - 3, head[1] - 1.6),
	);
}

/** Which way the tail swings at each part of a gait. */
const SWING = [0, 1, 0, -1] as const;

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	for (let side of [-1, 1]) {
		behind.draw(
			flat(
				[
					[FRAME.x + side * 1.6, y - 6],
					[FRAME.x + side * 3.4, y - 13],
					[FRAME.x + side * 6.8, y - 11],
					[FRAME.x + side * 5, y - 5],
				],
				"N",
			),
		);
	}
	legPair(behind, moment, { spread: 5.4, top: y + 3, thick: 2.1, tones: "sS", hoof: "k" });
	behind.draw(backShell(y + 5));
	let swing = moment.isMoving ? SWING[moment.turn % 4]! : 0;
	let tail: Point[] = [
		[FRAME.x, y + 3],
		[FRAME.x + swing, y + 5.4],
		[FRAME.x + swing * 2, y + 8],
	];
	behind.draw(shaped(tail, [1.8, 1.4, 0.7], "bgc"));
}

/** The armadillo, which nothing stops for long. */
export const ARMADILLO: MountLook = {
	back: 11,
	face: FACE,
	palette: {
		o: "#221c2c",
		a: "#e8d8c0",
		b: "#b8a090",
		c: "#786878",
		d: "#54485c",
		g: "#8c7884",
		n: "#f0b0a0",
		N: "#c07c78",
		x: "#1a1420",
		w: "#ffffff",
		k: "#f0e0c0",
		s: "#d0a898",
		S: "#94707c",
	},
	draw(view, moment, behind, front) {
		if (moment.isRolled === true) {
			drawBall(behind);
			return;
		}
		let y = 24 - moment.rise * 0.7;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
