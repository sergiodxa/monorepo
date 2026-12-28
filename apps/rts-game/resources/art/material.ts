/**
 * What things are made of. A material says, for a place on a face, how light or dark it is, how its
 * color shifts and which way its surface leans, so walls show their stones and roofs their tiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material } from "./look";

/** A number from 0 to 1 that is always the same for two whole numbers. */
export function hash(x: number, y: number): number {
	let mixed = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
	mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
	return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

/** Soft noise from 0 to 1, one hill for each unit. */
export function noise(x: number, y: number): number {
	let [left, top] = [Math.floor(x), Math.floor(y)];
	let [dx, dy] = [x - left, y - top];
	dx = dx * dx * (3 - 2 * dx);
	dy = dy * dy * (3 - 2 * dy);
	let one = hash(left, top);
	let two = hash(left, top + 1);
	one += (hash(left + 1, top) - one) * dx;
	two += (hash(left + 1, top + 1) - two) * dx;
	return one + (two - one) * dy;
}

/** Noise with detail of three sizes. */
export function rough(x: number, y: number): number {
	return (
		noise(x, y) * 0.55 + noise(x * 2.3 + 7, y * 2.3) * 0.3 + noise(x * 5.1, y * 5.1 + 3) * 0.15
	);
}

/** From 0 to 1 between two numbers, without corners. */
export function smooth(from: number, to: number, value: number): number {
	let part = Math.max(0, Math.min(1, (value - from) / (to - from)));
	return part * part * (3 - 2 * part);
}

/** What a material says about a place. One is kept and written over, since millions are asked for. */
export interface Grain {
	/** How much light it gives back. */
	shade: number;
	/** From colder to warmer, around 0. */
	warmth: number;
	/** How it leans across and up. */
	across: number;
	up: number;
	/** How much it shines. */
	shine: number;
}

type Paint = (u: number, v: number, grain: Grain) => void;

/** How the edges of a piece lean: against the light where it starts, toward it where it ends. */
function bevelled(fromStart: number, toEnd: number, wide: number, middle: number): number {
	if (fromStart < wide) return -0.5;
	return toEnd < wide ? 0.5 : middle;
}

/** Stones of uneven length in rows. */
function blocks(u: number, v: number, grain: Grain, tall: number, long: number): void {
	let row = Math.floor(v / tall);
	let fromLow = v - row * tall;
	let size = long * (0.8 + hash(row, 11) * 0.4);
	let place = u / size + hash(row, 5);
	let column = Math.floor(place);
	let split = 0.4 + hash(column, row + 40) * 0.25;
	let part = place - column;
	let isLate = part > split;
	let [from, to] = isLate ? [split, 1] : [0, split];
	let left = (part - from) * size;
	let right = (to - part) * size;
	let own = hash(column * 2 + (isLate ? 1 : 0), row * 3 + 1);
	let edge = Math.min(left, right, fromLow, tall - fromLow);
	let joint = smooth(0.004, 0.018, edge);
	let stain = 0.82 + rough(u * 1.7, v * 1.3) * 0.36;
	grain.shade = (0.68 + joint * 0.32) * stain * (0.76 + own * 0.24 + rough(u * 14, v * 14) * 0.26);
	grain.warmth = ((own * 7.3) % 1) - 0.5;
	let bevel = 0.022;
	grain.across = bevelled(left, right, bevel, (noise(u * 22, v * 22) - 0.5) * 0.4);
	grain.up = bevelled(fromLow, tall - fromLow, bevel, 0);
}

/** Loose stones, each its own shape. */
function pebbles(u: number, v: number, grain: Grain, size: number): void {
	let [x, y] = [u / size, v / size];
	let [column, row] = [Math.floor(x), Math.floor(y)];
	let [near, next, own, wayX, wayY] = [9, 9, 0, 0, 0];
	for (let dy = -1; dy <= 1; dy++) {
		for (let dx = -1; dx <= 1; dx++) {
			let [cellX, cellY] = [column + dx, row + dy];
			let toX = cellX + 0.15 + hash(cellX, cellY) * 0.7 - x;
			let toY = cellY + 0.15 + hash(cellY + 91, cellX) * 0.7 - y;
			let far = toX * toX + toY * toY;
			if (far < near) {
				[next, near] = [near, far];
				[own, wayX, wayY] = [hash(cellX + 17, cellY + 5), toX, toY];
			} else if (far < next) next = far;
		}
	}
	let joint = smooth(0.02, 0.2, Math.sqrt(next) - Math.sqrt(near));
	grain.shade = (0.42 + joint * 0.58) * (0.72 + own * 0.42 + noise(u * 30, v * 30) * 0.1);
	grain.warmth = ((own * 5.7) % 1) - 0.5;
	grain.across = -wayX * 0.9;
	grain.up = -wayY * 0.9;
}

/** Courses of tiles, each one over the one below it. */
function courses(
	u: number,
	v: number,
	grain: Grain,
	[wide, tall]: [number, number],
	curve: number,
) {
	let row = Math.floor(v / tall);
	let up = v / tall - row;
	let place = u / wide + (row % 2 === 0 ? 0 : 0.5) + (hash(row, 3) - 0.5) * 0.2;
	let column = Math.floor(place);
	let part = place - column;
	let own = hash(column, row);
	/** The one above throws its shadow on the top of each, and its lower edge catches light. */
	let shadow = 0.5 + 0.5 * smooth(0, 0.34, 1 - up - own * 0.1);
	let gap = smooth(0, 0.12, Math.min(part, 1 - part));
	grain.shade = shadow * (0.7 + gap * 0.3) * (0.7 + own * 0.26 + rough(u * 2.2, v * 2.2) * 0.42);
	grain.warmth = (((own * 9.1) % 1) - 0.5) * 1.1;
	grain.across = (part * 2 - 1) * curve;
	grain.up = up < 0.16 ? -0.5 : 0.1;
}

/** How each material looks at a place in tiles. */
const PAINTS: Record<Material, Paint> = {
	plain(u, v, grain) {
		grain.shade = 0.95 + noise(u * 16, v * 16) * 0.1;
	},
	plaster(u, v, grain) {
		let stain = rough(u * 3.2, v * 2.2);
		grain.shade = 0.8 + stain * 0.28 + noise(u * 40, v * 40) * 0.07;
		grain.warmth = (stain - 0.5) * -0.8;
		grain.across = (noise(u * 18, v * 18) - 0.5) * 0.3;
		grain.up = (noise(u * 18 + 40, v * 18) - 0.5) * 0.3;
	},
	wood(u, v, grain) {
		let line = noise(u * 5, v * 70);
		grain.shade = 0.7 + line * 0.3 + noise(u * 3, v * 9) * 0.24;
		grain.warmth = line - 0.5;
	},
	planks(u, v, grain) {
		let place = u / 0.115;
		let board = Math.floor(place);
		let part = place - board;
		let own = hash(board, 7);
		let gap = smooth(0.02, 0.14, Math.min(part, 1 - part));
		let line = noise(u * 75, v * 5 + own * 40);
		grain.shade = (0.4 + gap * 0.6) * (0.66 + own * 0.32 + line * 0.24);
		grain.warmth = own - 0.5;
		grain.across = bevelled(part, 1 - part, 0.14, 0);
	},
	stone: (u, v, grain) => blocks(u, v, grain, 0.135, 0.44),
	rubble: (u, v, grain) => pebbles(u, v * 1.25, grain, 0.13),
	cobble: (u, v, grain) => pebbles(u, v, grain, 0.17),
	tiles: (u, v, grain) => courses(u, v, grain, [0.095, 0.125], 0.75),
	shingles: (u, v, grain) => courses(u, v, grain, [0.12, 0.14], 0.12),
	thatch(u, v, grain) {
		let ragged = v + noise(u * 24, 3) * 0.07;
		let up = ragged / 0.32 - Math.floor(ragged / 0.32);
		let straw = noise(u * 80, v * 7);
		let shadow = 0.62 + 0.38 * smooth(0, 0.3, 1 - up);
		grain.shade = shadow * (0.62 + straw * 0.42 + rough(u * 4, v * 4) * 0.24);
		grain.warmth = straw - 0.6;
		grain.across = (straw - 0.5) * 0.9;
	},
	cloth(u, v, grain) {
		let fold = noise(u * 11, v * 3);
		grain.shade = 0.84 + fold * 0.26;
		grain.across = (noise(u * 11 + 0.5, v * 3) - fold) * 1.6;
	},
	wool(u, v, grain) {
		let fold = noise(u * 13, v * 2.6);
		grain.shade =
			0.54 + fold * 0.27 + rough(u * 5, v * 5) * 0.2 + (noise(u * 60, v * 60) - 0.5) * 0.1;
		grain.warmth = (fold - 0.5) * 0.5;
		grain.across = (noise(u * 13 + 0.4, v * 2.6) - fold) * 2;
	},
	mail(u, v, grain) {
		let row = Math.floor(v / 0.02);
		let part = u / 0.026 + (row % 2) * 0.5;
		grain.shade = 0.5 + Math.abs(part - Math.floor(part) - 0.5) * 0.7 + noise(u * 9, v * 9) * 0.2;
		grain.shine = 0.45;
	},
	stripes(u, v, grain) {
		PAINTS.cloth(u, v, grain);
		let part = u / 0.24 - Math.floor(u / 0.24);
		/** Above 2 a stripe is left without its dye. */
		if (part > 0.5) grain.shade += 2;
	},
	leather(u, v, grain) {
		grain.shade = 0.78 + rough(u * 14, v * 14) * 0.36;
		grain.shine = 0.12;
	},
	metal(u, v, grain) {
		grain.shade = 0.82 + noise(u * 30, v * 30) * 0.2;
		grain.shine = 0.9;
	},
	gold(u, v, grain) {
		grain.shade = 0.7 + noise(u * 20, v * 20) * 0.45;
		grain.across = (noise(u * 24, v * 24) - 0.5) * 1.3;
		grain.up = (noise(u * 24 + 9, v * 24) - 0.5) * 1.3;
		grain.shine = 1;
	},
	rock(u, v, grain) {
		let lump = rough(u * 7, v * 7);
		grain.shade = 0.62 + lump * 0.6;
		grain.across = (noise(u * 9, v * 9) - 0.5) * 1.3;
		grain.up = (noise(u * 9 + 50, v * 9) - 0.5) * 1.3;
		grain.warmth = lump - 0.5;
	},
	earth(u, v, grain) {
		let lump = rough(u * 4, v * 4);
		grain.shade = 0.72 + lump * 0.34 + (noise(u * 46, v * 46) - 0.5) * 0.24;
		grain.warmth = lump - 0.5;
	},
	glass(u, v, grain) {
		/** Small panes held by lead. */
		let [a, b] = [(u + v) / 0.085, (u - v) / 0.085];
		let edge = Math.min(a - Math.floor(a), b - Math.floor(b));
		grain.shade = edge < 0.2 ? 0.45 : 0.8 + hash(Math.floor(a), Math.floor(b)) * 0.6;
		grain.shine = edge < 0.2 ? 0 : 0.5;
	},
	/** Fire and lamps, which the painter gives their own light. */
	glow(u, v, grain) {
		grain.shade = 0.85 + noise(u * 14, v * 14) * 0.35;
	},
	leaves(u, v, grain) {
		/** Here u is a number each leaf has of its own. */
		grain.shade = 0.66 + u * 0.44 + v * 0.08;
		grain.warmth = (((u * 13) % 1) - 0.45) * 1.3;
	},
};

/** Asks a material about a place. */
export function grainAt(material: Material, u: number, v: number, grain: Grain): void {
	grain.warmth = 0;
	grain.across = 0;
	grain.up = 0;
	grain.shine = 0;
	PAINTS[material](u, v, grain);
}
