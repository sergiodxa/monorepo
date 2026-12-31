/**
 * The ground and the rock. Both are one pattern of irregular mossy stones that repeats every few tiles, and
 * each picture is a window over it, so the stones run from a tile into the next and no border is ever seen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art";

import type { Color } from "./colors";

import { hex, paletteOf, ramp } from "./colors";
import { hypot, sin } from "./numbers";
import { noise } from "./render";
import { TILE_HEIGHT, TILE_WIDTH } from "./types";

/** After how many tiles the pattern begins again, on each side. */
export const PATTERN = 4;

/** How high each kind of rock rises over the floor, in pixels. */
export const ROCK_HEIGHTS = { tall: 48, low: 10, buried: 0 } as const;

const HALF = TILE_WIDTH / 2;

const WALL = ramp("1c1830 343052 52527a 787c9c a4acb8");
const GROUND = ramp("232038 312f4c 43446a 555878 6c7090");
const TOP = ramp("0d0b18 161427 1e1b34 292744 393757");
const BURIED = ramp("08070f 0b0a15 0f0e1b 141323 1a192d");
const MOSS = [hex("2c3a34"), hex("48603c"), hex("74884c")] as const;
const SEAM = hex("201d34");
const SEAM_LIGHT = hex("5c6082");

/** Every color of the ground and the rock. */
export const STONES = paletteOf([...WALL, ...GROUND, ...TOP, ...BURIED, ...MOSS, SEAM, SEAM_LIGHT]);

/** Where a point falls among the stones: from the middle of its stone, to the gap around it, and which it is. */
interface Stone {
	du: number;
	dv: number;
	/** The distance to the gap with the next stone; near zero inside the gap. */
	gap: number;
	/** A number from 0 to 1 that belongs to the stone. */
	pick: number;
}

function wrap(value: number, period: number): number {
	return ((value % period) + period) % period;
}

/** Finds the stone at `u, v`, one stone for each unit, in a pattern that repeats after `across` and `down`. */
function stoneAt(
	u: number,
	v: number,
	seed: number,
	across: number,
	down: number,
	stagger = 0,
): Stone {
	let row = Math.floor(v);
	let found: Stone = { du: 0, dv: 0, gap: 0, pick: 0 };
	let [first, second] = [9, 9];
	for (let j = row - 1; j <= row + 1; j += 1) {
		let shift = wrap(j, 2) * 0.5 * stagger;
		let column = Math.floor(u - shift);
		for (let i = column - 2; i <= column + 2; i += 1) {
			let random = (salt: number) => noise(wrap(i, across), wrap(j, down), salt, seed);
			let du = u - (i + shift + 0.5 + (random(1) - 0.5) * 0.6);
			let dv = v - (j + 0.5 + (random(2) - 0.5) * 0.5);
			let far = hypot(du, dv);
			if (far < first) {
				second = first;
				first = far;
				found = { du, dv, gap: 0, pick: random(3) };
			} else second = Math.min(second, far);
		}
	}
	return { ...found, gap: second - first };
}

/** The tone of a stone lit from `lightU, lightV`, with a dark gap around it. */
function toneOf(stone: Stone, base: number, lightU: number, lightV: number, line = 0.13): number {
	if (stone.gap < line) return 0;
	let tone = base + (stone.pick > 0.72 ? 1 : 0) - (stone.pick < 0.12 ? 1 : 0);
	let up = -(stone.du * lightU + stone.dv * lightV);
	if (up > 0.2) tone += 1;
	else if (up < -0.24) tone -= 1;
	if (stone.gap < line + 0.1) tone = Math.min(tone, 1);
	return Math.min(4, Math.max(0, tone));
}

/** Repeats a wave a whole number of times over the pattern. */
function wave(value: number, times: number, period: number, start: number): number {
	return sin((value / period) * Math.PI * 2 * times + start);
}

/** Speckles moss over a pixel, in small clumps with a few light leaves; null where it did not grow. */
function moss(x: number, y: number, thick: number, seed: number): Color | null {
	if (noise(x >> 1, y >> 1, 1, seed) >= thick) return null;
	if (noise(x, y, 2, seed) > 0.72) return MOSS[2];
	return noise(x >> 1, (y + 1) >> 1, 1, seed) < thick ? MOSS[1] : MOSS[0];
}

/** Calls `each` for the pixels of the diamond of a tile, with their place inside it from 0 to 1. */
function diamond(each: (x: number, y: number, inX: number, inY: number) => void): void {
	for (let y = 0; y < TILE_HEIGHT; y += 1) {
		for (let x = 0; x < TILE_WIDTH; x += 1) {
			let right = (x + 0.5 - HALF) / HALF;
			let down = (y + 0.5) / (TILE_HEIGHT / 2);
			let inX = (down + right) / 2;
			let inY = (down - right) / 2;
			if (inX >= 0 && inX < 1 && inY >= 0 && inY < 1) each(x, y, inX, inY);
		}
	}
}

/** The dug ground at a place of the pattern. A fine seam marks each tile, so a player can count them. */
export function floor(tileX: number, tileY: number): Bitmap {
	let drawing = new Bitmap({
		width: TILE_WIDTH,
		height: TILE_HEIGHT,
		anchor: { x: HALF, y: TILE_HEIGHT / 2 },
		palettes: STONES,
	});
	let seed = 11 + tileX * 5 + tileY * 23;
	diamond((x, y, inX, inY) => {
		let [atX, atY] = [tileX + inX, tileY + inY];
		let stone = stoneAt(atX * 2, atY * 2, 1, PATTERN * 2, PATTERN * 2);
		let color = GROUND[Math.min(3, toneOf(stone, 2, 0.5, 0.5, 0.1))] ?? SEAM;
		let atSeam = inX < 0.035 || inY < 0.035;
		if (atSeam) color = SEAM;
		else if (inX < 0.07 || inY < 0.07) color = SEAM_LIGHT;
		let patch =
			wave(atX, 1, PATTERN, 1) +
			wave(atY + atX, 2, PATTERN, 0) * 0.9 +
			wave(atX - atY, 1, PATTERN, 2.4);
		let grown = patch > 1.05 && stone.gap < 0.24;
		drawing.set(x, y, (grown ? moss(x, y, 0.75, seed) : null) ?? color);
	});
	return drawing;
}

/** The color of a wall at `along` it and `up` from the floor, both in pixels. */
function wallColor(along: number, up: number, base: number, height: number, seed: number): Color {
	let period = PATTERN * HALF;
	let across = period / 16;
	let stone = stoneAt(along / 16, up / 9.5, seed, across, 64, 1);
	let tone = toneOf(stone, base, base === 2 ? -0.3 : 0.3, -1);
	let color = WALL[height > 20 ? tone : Math.min(tone, 2)] ?? SEAM;
	if (height - up <= 3) {
		let joint = wrap(along, 16) < 1;
		if (height - up <= 1) return WALL[4] ?? color;
		return WALL[joint ? 0 : base + 1] ?? color;
	}
	if (height - up <= 4) return WALL[0];
	let [x, y] = [Math.floor(wrap(along, period)), Math.floor(up)];
	let foot = 5 + 3 * wave(along, 4, period, seed) + 2 * wave(along, 11, period, 0);
	if (up < foot && height > 20) return moss(x, y, 0.55, seed) ?? color;
	let vine = wave(along, 2, period, seed) + sin(up * 0.13 + seed);
	if (stone.gap < 0.26 && vine > 1.1) return moss(x, y, 0.8, seed + 1) ?? color;
	return color;
}

/** A block of rock at a place of the pattern, with its two visible sides if it rises over the floor. */
export function rock(tileX: number, tileY: number, kind: keyof typeof ROCK_HEIGHTS): Bitmap {
	let height = ROCK_HEIGHTS[kind];
	let drawing = new Bitmap({
		width: TILE_WIDTH,
		height: TILE_HEIGHT + height,
		anchor: { x: HALF, y: TILE_HEIGHT / 2 + height },
		palettes: STONES,
	});
	for (let x = 0; x < TILE_WIDTH && height > 0; x += 1) {
		let right = x + 0.5 - HALF;
		let edge = TILE_HEIGHT - Math.abs(right) / 2;
		let facesY = right < 0;
		let along = facesY ? tileX * HALF + right + HALF : tileY * HALF + HALF - right;
		let seed = facesY ? 3 + tileY : 17 + tileX;
		for (let y = TILE_HEIGHT / 2; y < TILE_HEIGHT + height; y += 1) {
			let up = edge + height - (y + 0.5);
			if (up < 0 || up > height) continue;
			drawing.set(x, y, wallColor(along, up, facesY ? 2 : 1, height, seed));
		}
	}
	let tones = kind === "buried" ? BURIED : TOP;
	let cells = kind === "buried" ? 1.5 : 3;
	diamond((x, y, inX, inY) => {
		let [u, v] = [(tileX + inX) * cells, (tileY + inY) * cells];
		let stone = stoneAt(u, v, 29, PATTERN * cells, PATTERN * cells);
		drawing.set(x, y, tones[toneOf(stone, 2, 0.5, 0.5, 0.08)] ?? SEAM);
	});
	return drawing;
}
