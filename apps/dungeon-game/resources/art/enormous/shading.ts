/**
 * How the enormous things of the dungeon are shaded: every one is a rounded shape under the same light from above, in
 * six tones of one material, that is lost in the dark over the wall because it goes on past it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import { grain, Sketch, TILE } from "../sketch";

/** The tones of a material, from its darkest to its lightest, over the outline. */
const TONES = ["a", "b", "c", "d", "e", "f"] as const;

/** Where the dark over a wall ends, in pixels from the top of a drawing, and how much light it takes. */
const CEILING = { end: 34, takes: 0.95, lost: -0.22 } as const;

/** The keys every enormous thing shares: its outline, and what it leaves on the wall it is on. */
const SHARED: Palette = { 0: "#14111d", s: "#0a081866", S: "#0a0818a6", g: "#ffffff2e" };

/** The point of a shape under a pixel: how light it is, or null outside of it. */
export type Relief = (x: number, y: number) => number | null;

/** One of the enormous things: what draws it whole, and its colors. */
export interface Enormous {
	draw: () => Sketch;
	palette: Palette;
}

/** A palette from the six colors of a material and any other its drawing needs. */
export function materialOf(colors: ReadonlyArray<string>, others: Palette = {}): Palette {
	return {
		...SHARED,
		...Object.fromEntries(TONES.map((key, at) => [key, colors[at]!])),
		...others,
	};
}

/** The key of a tone, with an edge a little ragged so wide surfaces do not band. */
export function toneAt(light: number, x: number, y: number): string {
	let step = Math.floor(light * TONES.length + (grain(x >> 1, y >> 1, 77) - 0.5) * 0.34);
	return TONES[Math.min(TONES.length - 1, Math.max(0, step))]!;
}

/** The light of a rounded surface, by how far from its middle a point is, from -1 at its top to 1 at its foot. */
export function round(across: number, strength = 1): number {
	let up = across + 0.35;
	return 0.92 - strength * (up > 0 ? up * up * 0.5 : up * up * 0.75);
}

/** How much light is left at a height of a drawing, below 0 where nothing shows. */
function under(light: number, y: number): number {
	let depth = Math.max(0, (CEILING.end - y) / CEILING.end);
	return light - depth * depth * CEILING.takes * 1.35;
}

/**
 * Draws a shape against the far wall, with its outline and its shadow on the stone. `wraps` joins its last column
 * with its first, for one that goes on for as long as its wall.
 */
export function carve(columns: number, relief: Relief, wraps = false): Sketch {
	let width = columns * TILE;
	let height = TILE * 3;
	let at = (x: number, y: number) => {
		if (y < 0 || y >= height) return null;
		if (wraps) return relief((x + width) % width, y);
		return x < 0 || x >= width ? null : relief(x, y);
	};
	return new Sketch(height, width).each((x, y) => {
		let light = at(x, y);
		if (light === null) {
			if (y < CEILING.end * 0.6) return null;
			if (at(x, y - 3) !== null || at(x - 2, y - 2) !== null) return "S";
			return at(x, y - 7) !== null || at(x - 4, y - 5) !== null ? "s" : null;
		}
		let left = under(light, y);
		if (left < CEILING.lost) return null;
		let isEdge = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes(null);
		let isCut = y === height - 1 || (!wraps && (x === 0 || x === width - 1));
		if (isEdge && !isCut) return "0";
		return left < 0 ? "0" : toneAt(left, x, y);
	});
}

/** Whether a point is on a thin line that winds, for a crack or a groove. */
export function isCrack(x: number, y: number, salt: number, every = 61): boolean {
	let cell = Math.floor(x / every);
	if (grain(cell, 5, salt) < 0.45) return false;
	let start = cell * every + grain(cell, 1, salt) * every * 0.6 + 8;
	let bend = Math.sin(y * 0.21 + cell * 2.1) * 4 + (grain(cell, y >> 2, salt) - 0.5) * 3;
	let from = 20 + grain(cell, 2, salt) * 30;
	return y > from && y < from + 34 && Math.abs(x - start - bend) < 0.8;
}
