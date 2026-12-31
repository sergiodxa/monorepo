/**
 * What every effect of magic shares: a painter with two pixels for each unit of the game, how long an
 * animation lasts, and the colors and shapes of each branch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art";

import type { Point, Shape, Tones } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, dress, flat, limb, only, paint } from "../creatures/figure";
import { DETAIL } from "../sprite";

/** An effect that plays by itself. Its sizes are in units of the game, and each frame is drawn when asked for. */
export interface Animation {
	width: number;
	height: number;
	/** The point of every frame that goes on the place of the effect. */
	anchor: Point;
	frames: number;
	/** Frames each second. */
	rate: number;
	/** Whether it starts over; one that ends goes away with its last frame. */
	loops: boolean;
	/** A frame with two pixels for each unit, whose anchor is the place of the effect. */
	draw: (frame: number) => Bitmap;
}

/** The colors of fire, from its heart to its edge, and of what it burned. */
export const FIRE: Palette = {
	o: "#4a1420",
	w: "#fffbd8",
	f: "#ffd048",
	r: "#f47c2c",
	R: "#b83028",
	s: "#a88878",
	k: "#7c5048",
	K: "#483038",
	d: "#30182070",
	D: "#30182040",
};

/** The colors of ice, from its light to its shade; the last ones let what is under them through. */
export const ICE: Palette = {
	o: "#1c3060",
	w: "#ffffff",
	i: "#c0f4ff",
	j: "#70ccf4",
	J: "#3880cc",
	h: "#e8fcff90",
	g: "#a8e4ff78",
	G: "#60a8e878",
	d: "#c8f0ff58",
	D: "#c8f0ff30",
};

/** The colors of lightning: white and yellow at its heart and violet around it. */
export const LIGHTNING: Palette = {
	o: "#30206c",
	w: "#ffffff",
	y: "#fff078",
	Y: "#f0b838",
	v: "#b090ff",
	V: "#6c50d8",
	c: "#8880a8",
	C: "#585078",
	K: "#38304c",
	d: "#9878ff58",
	D: "#9878ff30",
};

/** The colors of wind: white at its edge and the green of new leaves behind it. */
export const WIND: Palette = {
	o: "#1c4a44",
	w: "#ffffff",
	i: "#d4ffe4",
	j: "#84e8b8",
	J: "#38a088",
	h: "#f0fff490",
	g: "#a8f8cc70",
	G: "#58c8a060",
	d: "#c8ffe048",
	D: "#c8ffe028",
};

/** The colors of earth: stone lit from above, its shade, and the dust it lifts. */
export const EARTH: Palette = {
	o: "#30201c",
	w: "#fff0cc",
	e: "#dcb888",
	r: "#b08458",
	R: "#7c563c",
	K: "#503428",
	m: "#98a850",
	h: "#e8d0a890",
	g: "#c8a87870",
	d: "#30181058",
	D: "#30181030",
};

/** The colors of light: white at its heart and the gold of a morning around it. */
export const LIGHT: Palette = {
	o: "#9c5c28",
	w: "#ffffff",
	y: "#fff8d0",
	Y: "#ffdc80",
	a: "#f8a858",
	h: "#fffce898",
	g: "#fff0b070",
	G: "#ffd88050",
	d: "#fff0b048",
	D: "#fff0b028",
};

/** The colors of darkness: violet that glows at its edge, and the green of its poison. */
export const DARKNESS: Palette = {
	o: "#1c0c30",
	w: "#fce0ff",
	p: "#e880f0",
	P: "#a840c8",
	V: "#64248c",
	K: "#30144c",
	n: "#c0f868",
	N: "#68a838",
	h: "#e8a0f890",
	g: "#9038b078",
	G: "#50207890",
	d: "#30104870",
	D: "#30104840",
};

/** The colors of necromancy: old bone, and the pale fire that moves it. */
export const NECROMANCY: Palette = {
	o: "#142c30",
	w: "#ffffff",
	b: "#f0ecd0",
	B: "#b0a888",
	K: "#605c58",
	s: "#90ffd8",
	S: "#38b8a0",
	h: "#d0fff090",
	g: "#70f0c870",
	d: "#48c8a848",
	D: "#48c8a828",
};

/** The colors of water: foam at its edge, and the blue of the deep sea under it. */
export const WATER: Palette = {
	o: "#102a58",
	w: "#f4fdff",
	i: "#a4e4f0",
	j: "#44a8e4",
	J: "#2670c4",
	K: "#1a4690",
	h: "#e4faff98",
	g: "#64c0ec88",
	G: "#2c7ccc88",
	d: "#2c84cc60",
	D: "#2c84cc34",
};

/** An effect in progress, whose places are in units from the point it stands on. */
export class Effect {
	#keys: string[][];
	#anchor: Point;

	/** Starts empty, with the place of the effect at a point of it. */
	constructor(width: number, height: number, anchor: Point) {
		this.#anchor = anchor;
		this.#keys = Array.from({ length: height * DETAIL }, () =>
			Array.from({ length: width * DETAIL }, () => "."),
		);
	}

	/** Draws shapes as one piece, the later over the earlier, with an outline of one pixel around them. */
	draw(...shapes: ReadonlyArray<Shape>): this {
		return this.#paint(shapes, "o");
	}

	/** Draws shapes with no outline, for what shines or lies on something. */
	mark(...shapes: ReadonlyArray<Shape>): this {
		return this.#paint(shapes, null);
	}

	/** Paints shapes by their places in units. */
	#paint(shapes: ReadonlyArray<Shape>, edge: string | null): this {
		let [left, top] = this.#anchor;
		paint(this.#keys, shapes, {
			edge,
			placeOf: (column, row) => [(column + 0.5) / DETAIL - left, (row + 0.5) / DETAIL - top],
		});
		return this;
	}

	/** The finished effect, in its colors and with its place as the anchor. */
	bitmap(palette: Palette): Bitmap {
		let [left, top] = this.#anchor;
		let rows = this.#keys.map((row) => row.join(""));
		return dress(rows, only(palette), [left * DETAIL, top * DETAIL]);
	}
}

/** An animation from how each of its frames is painted. */
export function animate(
	{ anchor, height, width, ...timing }: Omit<Animation, "draw">,
	palette: Palette,
	drawFrame: (effect: Effect, frame: number) => void,
): Animation {
	return {
		anchor,
		height,
		width,
		...timing,
		draw: (frame) => {
			let effect = new Effect(width, height, anchor);
			drawFrame(effect, frame);
			return effect.bitmap(palette);
		},
	};
}

/** A number from 0 to 1 that is always the same for the same place in a series, to scatter things with. */
export function scatter(index: number, series = 0): number {
	let turned = Math.sin(index * 127.1 + series * 311.7) * 43758.5453;
	return turned - Math.floor(turned);
}

/** The point at an angle, in turns, and a distance; the height is a share of the width for what lies flat. */
export function around(turn: number, distance: number, flatness = 1): Point {
	let angle = turn * Math.PI * 2;
	return [Math.cos(angle) * distance, Math.sin(angle) * distance * flatness];
}

/** The four tones of something that burns or freezes, from its edge to its heart. */
export type Depths = readonly [edge: string, outer: string, inner: string, heart: string];

/** A tongue of fire from its foot, with a pointed tip that leans. */
export function flame([x, y]: Point, size: number, lean: number, keys: Depths): Shape[] {
	let tongue = (share: number, key: string): Shape => {
		let [half, tall] = [size * share, size * 2.6 * share];
		let foot = y + size * 0.15 - (1 - share) * size * 0.2;
		return flat(
			[
				[x - half * 0.55, foot],
				[x - half, foot - tall * 0.26],
				[x - half * 0.75 + lean * 0.2 * share, foot - tall * 0.52],
				[x + lean * share, foot - tall],
				[x + half * 0.62 + lean * 0.35 * share, foot - tall * 0.56],
				[x + half, foot - tall * 0.28],
				[x + half * 0.55, foot],
			],
			key,
		);
	};
	return [tongue(1, keys[0]), tongue(0.78, keys[1]), tongue(0.52, keys[2]), tongue(0.28, keys[3])];
}

/** Clouds of a burst that open in a ring, each lit from above. */
export function puffs(
	count: number,
	distance: number,
	size: number,
	tones: Tones,
	turned = 0,
): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let grown = size * (0.8 + scatter(index, count) * 0.4);
		let [x, y] = around((index + turned) / count, distance * (0.9 + scatter(index, 7) * 0.2));
		return ball(x, y, grown, grown, tones);
	}).sort((one, other) => (one(0, -99) === null ? 0 : 1) - (other(0, -99) === null ? 0 : 1));
}

/** Rays that leave the middle, each as long as the others or a little less. */
export function rays(
	count: number,
	from: number,
	to: number,
	width: number,
	key: string,
	turned = 0,
): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let turn = (index + turned) / count;
		let end = to * (0.75 + scatter(index, 3) * 0.25);
		return limb([around(turn, from), around(turn, end)], width, width * 0.3, key);
	});
}

/** A ring on the floor, broken in pieces when it has gaps. */
export function ring(
	radius: number,
	width: number,
	key: string,
	flatness = 1,
	gaps = 0,
	turned = 0,
): Shape {
	return (x, y) => {
		let distance = Math.hypot(x, y / flatness);
		if (distance > radius || distance < radius - width) return null;
		if (gaps === 0) return key;
		let turn = Math.atan2(y / flatness, x) / (Math.PI * 2) + turned;
		return (((turn * gaps) % 1) + 1) % 1 < 0.62 ? key : null;
	};
}

/** A patch on the floor with an uneven edge, darker inside. */
export function patch(radius: number, inner: string, edge: string): Shape {
	return (x, y) => {
		let turn = Math.atan2(y, x);
		let uneven = 1 - 0.05 * (1 + Math.sin(turn * 5 + 1)) - 0.03 * (1 + Math.sin(turn * 11));
		let share = Math.hypot(x, y) / (radius * uneven);
		if (share > 1) return null;
		return share > 0.84 ? edge : inner;
	};
}

/** A splinter by its middle, its angle in turns, and half of its length and width, lit on one side. */
export function splinter(
	[x, y]: Point,
	turn: number,
	long: number,
	wide: number,
	light: string,
	dark: string,
): Shape[] {
	let [dx, dy] = around(turn, 1);
	let at = (along: number, across: number): Point => [
		x + dx * along - dy * across,
		y + dy * along + dx * across,
	];
	let half = (side: number, key: string): Shape =>
		flat([at(long, 0), at(long * 0.2, wide * side), at(-long, 0)], key);
	let isUp = dx >= 0;
	return [half(-1, isUp ? light : dark), half(1, isUp ? dark : light)];
}

/** A jagged line between two places, as the joints of a limb. Another step bends it another way. */
export function jagged(from: Point, to: Point, bends: number, wide: number, step: number): Point[] {
	let [dx, dy] = [to[0] - from[0], to[1] - from[1]];
	let length = Math.hypot(dx, dy) || 1;
	return Array.from({ length: bends + 1 }, (_, index): Point => {
		if (index === 0) return from;
		if (index === bends) return to;
		let along = (index + (scatter(index, step + 20) - 0.5) * 0.5) / bends;
		let side = (index % 2 === 0 ? 1 : -1) * wide * (0.5 + scatter(index, step) * 0.5);
		return [
			from[0] + dx * along - (dy / length) * side,
			from[1] + dy * along + (dx / length) * side,
		];
	});
}
