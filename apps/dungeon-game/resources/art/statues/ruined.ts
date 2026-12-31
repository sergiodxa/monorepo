/**
 * The statues of the gods as time left them below: whole under what grows on them, broken, or down to the base with
 * the rest around it. All are cut from the statues of the church, so whoever prays to a god can recognize it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { createRandom } from "@sdxc/random";

import type { Idol } from "~/app/services/game/world/idols";
import type { StyleId } from "~/app/services/game/world/types";

import type { Palette } from "../sprite";

import { SIZE } from "../carving";
import { GOD_STATUES } from "../gods";
import { grain } from "../sketch";

import type { Canvas } from "./growth";
import type { Statue } from "./statue";

import { grow, GROWTH_KEYS, GROWTHS, growthColors } from "./growth";

/** The size of the drawing, which leaves space around the base for what fell. */
export const RUIN_SIZE = { width: 68, height: 78 } as const;

/** The row of the drawing that goes on the foot of the statue. */
export const RUIN_FOOT = SIZE.height;

/** The columns between the edge of the drawing and the statue. */
const ASIDE = (RUIN_SIZE.width - SIZE.width) / 2;

/** The first row of the base, which outlasts whoever stood on it. */
const BASE = 46;

/** Old stone: duller and darker than the one of a church, its gold gone brown and its fire and ice gone out. */
export const RUIN_COLORS: Palette = {
	o: "#1c1a24",
	c: "#bfc3c4",
	b: "#9ca2a8",
	a: "#7c838e",
	A: "#5a6070",
	D: "#3e4354",
	z: "#a89a78",
	y: "#81704f",
	Y: "#5b4b3b",
	w: "#9ca2a8",
	f: "#7c838e",
	r: "#5a6070",
	R: "#3e4354",
	i: "#9ca2a8",
	I: "#5a6070",
	l: "#a89a78",
	L: "#81704f",
};

/** The row over which a statue is gone, by its column. */
type Cut = (x: number) => number;

/** Where a broken statue can break: at the neck, from one shoulder down to the other hip, or at the waist. */
const BREAKS: ReadonlyArray<Cut> = [() => 23, (x) => 19 + x * 0.45, (x) => 39 - x * 0.45, () => 32];

/** The cut of a statue, uneven as stone breaks, or null for one that is whole. */
function cutOf({ look, state }: Idol): Cut | null {
	if (state === "overgrown") return null;
	let clean = BREAKS[look % BREAKS.length]!;
	let isLow = state === "shattered";
	return (x) => {
		let notch = (grain(x >> 2, 0, look) - 0.5) * (isLow ? 7 : 6) + (grain(x, 1, look) - 0.5) * 2;
		return Math.round((isLow ? 42 : clean(x)) + notch);
	};
}

/** Whether a corner of the base of a shattered statue is gone too, at a place of the statue. */
function isChipped(x: number, y: number, look: number): boolean {
	let side = look % 2 === 0 ? x : SIZE.width - 1 - x;
	return y < 60 && side < 24 - (y - BASE) * 1.1 + grain(y, 2, look) * 3;
}

/** The statue with what broke off taken away, and the fresh stone and dark edge of every break. */
function breakOff(statue: Bitmap, idol: Idol): Canvas {
	let { look, state } = idol;
	let cut = cutOf(idol);
	let isLeft = (x: number, y: number): boolean => {
		if (statue.get(x, y) === null) return false;
		if (state === "shattered" && isChipped(x, y, look)) return false;
		return cut === null || y >= BASE || y >= cut(x);
	};
	let isGone = (x: number, y: number): boolean => statue.get(x, y) !== null && !isLeft(x, y);
	return Array.from({ length: statue.height }, (_row, y) =>
		Array.from({ length: statue.width }, (_key, x) => {
			let key = statue.get(x, y);
			if (key === null || !isLeft(x, y)) return ".";
			if (isGone(x, y - 1) || isGone(x - 1, y) || isGone(x + 1, y)) return "o";
			if (key === "o") return key;
			if (isGone(x, y - 2) || isGone(x, y - 3)) return "c";
			if (isGone(x, y - 4)) return "b";
			if (grain(x, y, look + 5) < 0.05) return "D";
			return key;
		}),
	);
}

/** Takes away the bits a break left in the air: whatever does not reach the base through more stone. */
function clearLoose(canvas: Canvas): Canvas {
	let reached = new Set<number>();
	let width = SIZE.width;
	let isStone = (at: number) => (canvas[Math.floor(at / width)]?.[at % width] ?? ".") !== ".";
	for (let at = (SIZE.height - 1) * width; at < SIZE.height * width; at++) {
		if (isStone(at)) reached.add(at);
	}
	for (let at of reached) {
		for (let next of [at - width, at - 1, at + 1, at + width]) if (isStone(next)) reached.add(next);
	}
	return canvas.map((row, y) => row.map((key, x) => (reached.has(y * width + x) ? key : ".")));
}

/** Opens cracks that wander down the stone. */
function crack(canvas: Canvas, count: number, random: SeededRandom): void {
	for (let line = 0; line < count; line++) {
		let x = random.int(ASIDE + 12, ASIDE + 32);
		let y = random.int(16, 50);
		for (let step = random.int(8, 16); step > 0; step--) {
			for (let [column, key] of [
				[x, "o"],
				[x + 1, "b"],
			] as const) {
				let under = canvas[y]?.[column] ?? ".";
				if (under !== "." && under !== "o") canvas[y]![column] = key;
			}
			y += 1;
			x += random.int(-1, 1);
		}
	}
}

/** Lays a piece of stone on the floor, by its middle. `keyAt` gives it a drawing, whose empty pixels stay so. */
function drop(
	canvas: Canvas,
	at: { x: number; y: number; radius: number },
	random: SeededRandom,
	keyAt: (across: number, down: number) => string | null = () => null,
): void {
	let salt = random.int(1, 999);
	let squash = at.radius > 6 ? 1 : 1.35;
	let edge = (across: number, down: number) => {
		let turn = Math.floor((Math.atan2(down, across) + Math.PI) * 1.6);
		return Math.hypot(across, down * squash) - at.radius * (0.78 + grain(turn, 3, salt) * 0.4);
	};
	let reach = Math.ceil(at.radius * 1.3) + 1;
	for (let down = -reach; down <= reach; down++) {
		for (let across = -reach; across <= reach; across++) {
			let row = canvas[at.y + down];
			if (row?.[at.x + across] === undefined) continue;
			let far = edge(across, down);
			if (far > 0) continue;
			let light = (-across * 0.6 - down) / at.radius;
			let tone = "a";
			if (light > 0.45) tone = "b";
			else if (light < -0.3) tone = "D";
			else if (light < 0) tone = "A";
			let key = keyAt(across, down);
			if (key !== ".") row[at.x + across] = far > -1.1 ? "o" : (key ?? tone);
		}
	}
}

/** The head of a god as it stands on the floor where it fell, by how far each pixel is from its middle. */
function headOf(statue: Bitmap): (across: number, down: number) => string | null {
	return (across, down) => {
		return statue.get(22 + across, 18 + down) ?? ".";
	};
}

/** Leaves what fell around the base: the head beside a broken statue, and more and smaller pieces of a shattered one. */
function scatter(
	canvas: Canvas,
	statue: Bitmap,
	{ look, state }: Idol,
	random: SeededRandom,
): void {
	if (state === "overgrown") return;
	let side = look % 2 === 0 ? -1 : 1;
	let middle = RUIN_SIZE.width / 2;
	let count = state === "shattered" ? 7 : 3;
	for (let index = 0; index < count; index++) {
		let way = index % 2 === 0 ? -side : side;
		let x = middle + way * random.int(12, 27);
		drop(canvas, { x, y: random.int(63, 71), radius: 2 + random.next() * 2.6 }, random);
	}
	let isHeadLeft = state === "broken" && BREAKS[look % BREAKS.length]!(22) < 20;
	if (isHeadLeft) return;
	drop(canvas, { x: middle + side * 22, y: 65, radius: 9 }, random, headOf(statue));
}

/** How much grows on a statue in each state. */
const AMOUNTS = { overgrown: 1, broken: 0.3, shattered: 0.2 } as const;

/** The key of each color of a ruin: a statue has its colors named by them, and what grows has its own. */
const KEYS = {
	...Object.fromEntries(Object.keys(RUIN_COLORS).map((key) => [key, key])),
	...GROWTH_KEYS,
};

/** The colors of a ruin in each style, so all the statues of a floor share them once worked out. */
const PALETTES = new Map(
	Object.entries(GROWTHS).map(([style, growth]) => [
		style,
		{ default: { ...RUIN_COLORS, ...growthColors(growth) } },
	]),
);

/** Draws a statue as it is in a style, always the same for the same one. */
export function drawRuin(idol: Idol, style: StyleId): Statue {
	let { god, look, state } = idol;
	let statue = GOD_STATUES[god].bitmap;
	let random = createRandom(look).derive(`ruin-${god}-${state}`);
	let left = clearLoose(breakOff(statue, idol));
	let canvas: Canvas = Array.from({ length: RUIN_SIZE.height }, (_, y) =>
		Array.from({ length: RUIN_SIZE.width }, (_, x) => left[y]?.[x - ASIDE] ?? "."),
	);
	crack(canvas, state === "overgrown" ? 1 : 3, random);
	scatter(canvas, statue, idol, random);
	let top = canvas.findIndex((row) => row.some((key) => key !== "."));
	grow(canvas, GROWTHS[style], { amount: AMOUNTS[state], random, top });
	let rows = canvas.map((row) => row.join(""));
	let bitmap = Bitmap.parse(rows, { palettes: PALETTES.get(style)!, keys: KEYS });
	return { bitmap: bitmap as unknown as Bitmap, detail: 2 };
}
