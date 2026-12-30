/**
 * What every part of Tiamat is drawn with: the picture she fits in, her colors and those of each of her heads, and the
 * small shapes that repeat over her: the waves of her scales and the sparks where she comes out of the circle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Spot, TiamatView } from "~/app/services/game/tiamat/poses";

import { LIFT, SCALE } from "~/app/services/game/tiamat/poses";

import type { Point, Shape } from "../../creatures/figure";
import type { LargeFigure } from "../../creatures/large-figure";
import type { Palette } from "../../sprite";

import { canvasOf } from "../../creatures/bosses/great";
import { flat, limb } from "../../creatures/figure";

/** The picture every part of her is painted in, so all of them share the place of her feet. */
export const CANVAS = { width: 260, height: 204, feet: [130, 182], scale: SCALE } as const;

/** An empty figure of that size, and the size with her feet in pixels. */
export const { figure, size } = canvasOf(CANVAS);

/** Turns a place told from the middle of her feet into one of the picture. */
export type Put = (across: number, up: number) => Point;

/** A place over the floor. */
export function onFloor(across: number, up: number): Point {
	return [CANVAS.feet[0] + across, CANVAS.feet[1] - up];
}

/** A place of her body, which stands higher once she is on her legs. */
export function onBody(phase: number, sink = 0): Put {
	let lift = phase === 2 ? LIFT : 0;
	return (across, up) => onFloor(across, up + lift - sink);
}

/** Some places turned into ones of the picture. */
export function placed(put: Put, spots: ReadonlyArray<Spot>): Point[] {
	return spots.map(([across, up]) => put(across, up));
}

/** A place some way from one to another. */
export function between(from: Spot, to: Spot, share: number): Point {
	return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

/** What makes one picture of her body another: the side it is seen from, the frame, and how it holds itself. */
export interface Stance {
	view: TiamatView;
	frame: number;
	/** How far she sinks as she gathers a blow of her claws. */
	sink: number;
	/** Which of her legs is forward as she walks: 1, -1, or 0 for neither. */
	step: number;
}

/** The colors of a head: its three tones, its belly with the seams, its frill, its horns, its eyes and its breath. */
export interface Coat {
	tones: string;
	belly: string;
	seam: string;
	frill: string;
	horns: string;
	eyes: string;
	breath: string;
}

/** The colors of the five heads, in their order. */
export const COATS: ReadonlyArray<Coat> = [
	{ tones: "123", belly: "4", seam: "5", frill: "5", horns: "ij", eyes: "x", breath: "4" },
	{ tones: "678", belly: "9", seam: "0", frill: "0", horns: "90", eyes: "x", breath: "0" },
	{ tones: "ABC", belly: "D", seam: "E", frill: "E", horns: "DE", eyes: "l", breath: "D" },
	{ tones: "FGI", belly: "J", seam: "K", frill: "K", horns: "kn", eyes: "J", breath: "J" },
	{ tones: "MNO", belly: "Q", seam: "S", frill: "S", horns: "uv", eyes: "5", breath: "S" },
];

/** The dark and the light color of each head on her body, her tail and the circle. */
export const SIGNS: ReadonlyArray<readonly [dark: string, light: string]> = [
	["2", "1"],
	["7", "6"],
	["B", "A"],
	["K", "J"],
	["N", "M"],
];

/** Every color of hers. */
export const COLORS: Palette = {
	o: "#1a1624",
	w: "#ffffff",
	x: "#ffe060",
	m: "#7c2848",
	a: "#96588c",
	b: "#64346c",
	c: "#381c48",
	d: "#c890b0",
	g: "#ffe48c",
	h: "#e0a83c",
	H: "#94602c",
	l: "#3868d8",
	L: "#223c98",
	t: "#48c8c0",
	p: "#2c1848",
	P: "#ffd060",
	q: "#fff4b8",
	s: "#2c2830",
	V: "#58e0d0",
	U: "#4c2878",
	1: "#f0705c",
	2: "#c43040",
	3: "#781c38",
	4: "#ffd880",
	5: "#f0a040",
	6: "#60b4f4",
	7: "#2c70cc",
	8: "#1c3c88",
	9: "#dcf8f0",
	0: "#48d0c4",
	A: "#ffffff",
	B: "#c0d0ec",
	C: "#7c8cc0",
	D: "#b4ecf8",
	E: "#70b8ec",
	F: "#74688c",
	G: "#443a58",
	I: "#262036",
	J: "#b094cc",
	K: "#7c50a8",
	M: "#98d454",
	N: "#4c9844",
	O: "#285840",
	Q: "#f4ecb0",
	S: "#dcd454",
	i: "#fff4dc",
	j: "#c8a888",
	k: "#ccc0d8",
	n: "#8c8098",
	u: "#d89c60",
	v: "#8c5c3c",
};

/** A row of scales like the waves of an old relief: its middle, how many there are and how far apart. */
export interface Waves {
	at: Spot;
	count: number;
	gap: number;
}

/** Draws rows of scales. */
export function drawWaves(
	figure: LargeFigure,
	put: Put,
	rows: ReadonlyArray<Waves>,
	key = "a",
): void {
	for (let { at, count, gap } of rows) {
		let [middle, up] = at;
		figure.mark(
			...Array.from({ length: count }, (_, index) => {
				let across = middle + (index - (count - 1) / 2) * gap;
				let line = placed(put, [
					[across - gap * 0.4, up + 1.8],
					[across - gap * 0.18, up - 1.2],
					[across + gap * 0.18, up - 1.4],
					[across + gap * 0.42, up + 1.6],
				]);
				return limb(line, 0.8, 0.8, key);
			}),
		);
	}
}

/** Draws the sparks around something that comes out of the circle. */
export function drawSparks(
	figure: LargeFigure,
	{ at: [middle, up], frame, wide }: { at: Spot; frame: number; wide: number },
): void {
	let last = Math.round(wide / 5);
	figure.mark(
		...Array.from({ length: last + 1 }, (_, index): Shape => {
			let turn = (index / last) * Math.PI;
			let [x, y] = onFloor(middle - Math.cos(turn) * wide, up - Math.sin(turn) * wide * 0.2);
			let long = 2 + ((index + frame) % 2) * 1.2;
			let corners: Point[] = [
				[x - 1.1, y],
				[x, y - long * 1.8],
				[x + 1.1, y],
				[x, y + long],
			];
			return flat(corners, "q");
		}),
	);
}
