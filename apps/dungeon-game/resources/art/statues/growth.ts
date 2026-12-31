/**
 * What grows on the statues of the gods below, which the style of the floor decides: ivy, moss, roots, thorns,
 * webs, weed and coral of the sea, or snow. It climbs the stone that is left, so it fits any god in any state.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { StyleId } from "~/app/services/game/world/types";

import { grain } from "../sketch";

/** How a plant climbs: with leaves, bare, with thorns, waving in the water, or as threads between two points. */
type Climb = "leaf" | "root" | "thorn" | "weed" | "web";

/** The colors of what grows: light, middle and dark, its stem, and its flowers when it has any. */
type Tints = readonly [light: string, middle: string, dark: string, stem: string, bloom?: string];

/** What grows in a style: what climbs, what settles on every ledge, and how much of it hangs down. */
export interface Growth {
	climb: Climb;
	tints: Tints;
	/** The light and the dark of what lies on the ledges, or null for bare stone. */
	cap: readonly [light: string, dark: string] | null;
	hangs: boolean;
}

/** A drawing whose pixels can be read and written. */
export type Canvas = string[][];

const IVY: Tints = ["#86b858", "#548a40", "#2e5434", "#4a3c2c"];
const MOSS = ["#7e9c4c", "#4c6c38"] as const;
const SNOW = ["#f2f8ff", "#b4cce4"] as const;
const FROSTED: Tints = ["#d8f0f4", "#88b4c4", "#4c7488", "#54606c"];
const ROOTS: Tints = ["#b49470", "#86684c", "#523c30", "#6c5040"];
const PALE_ROOTS: Tints = ["#c8c0b0", "#948c84", "#58545c", "#787078"];
const CHARRED: Tints = ["#8c7464", "#584844", "#302a30", "#40363a"];
const SEAWEED: Tints = ["#6cb488", "#3c8468", "#205048", "#2c6454", "#f08c7c"];

/** What grows in each style. */
export const GROWTHS: Readonly<Record<StyleId, Growth>> = {
	caves: { climb: "leaf", tints: IVY, cap: MOSS, hangs: true },
	burrow: { climb: "root", tints: ROOTS, cap: MOSS, hangs: true },
	catacombs: { climb: "root", tints: PALE_ROOTS, cap: null, hangs: true },
	mine: {
		climb: "leaf",
		tints: ["#a8a058", "#746c3c", "#443f2c", "#4c3c2c"],
		cap: null,
		hangs: false,
	},
	labyrinth: { climb: "leaf", tints: IVY, cap: null, hangs: false },
	forest: { climb: "leaf", tints: IVY, cap: MOSS, hangs: true },
	garden: {
		climb: "leaf",
		tints: ["#80b45c", "#487c40", "#28503a", "#40502c", "#f0a0b8"],
		cap: null,
		hangs: false,
	},
	marsh: {
		climb: "leaf",
		tints: ["#a0a454", "#68783c", "#3c4c30", "#443c2c"],
		cap: ["#8c9448", "#54602f"],
		hangs: true,
	},
	aerie: {
		climb: "root",
		tints: ["#d4bc7c", "#a08450", "#605034", "#786040"],
		cap: null,
		hangs: false,
	},
	loom: {
		climb: "web",
		tints: ["#eceff6", "#b4bccc", "#8088a0", "#d0d6e4"],
		cap: null,
		hangs: true,
	},
	ruins: {
		climb: "leaf",
		tints: ["#70b48c", "#40806c", "#24504c", "#3c4840"],
		cap: ["#5c9474", "#38645a"],
		hangs: true,
	},
	swamp: { climb: "root", tints: ROOTS, cap: ["#8ca050", "#526434"], hangs: true },
	temple: {
		climb: "leaf",
		tints: ["#88b468", "#50844c", "#2c5440", "#4c4430", "#f4e4a0"],
		cap: null,
		hangs: false,
	},
	serpents: {
		climb: "leaf",
		tints: ["#98b44c", "#5c7c34", "#34502c", "#50482c"],
		cap: null,
		hangs: true,
	},
	reef: { climb: "weed", tints: SEAWEED, cap: ["#6c9c90", "#3c6468"], hangs: false },
	forge: { climb: "thorn", tints: CHARRED, cap: null, hangs: false },
	fortress: {
		climb: "thorn",
		tints: ["#94885c", "#605838", "#38342c", "#4c4430"],
		cap: null,
		hangs: false,
	},
	rivers: { climb: "root", tints: CHARRED, cap: null, hangs: false },
	gate: {
		climb: "thorn",
		tints: ["#a08898", "#66506c", "#382c44", "#4a3850"],
		cap: null,
		hangs: false,
	},
	bronze: {
		climb: "leaf",
		tints: ["#b08c50", "#7c5c38", "#48362c", "#54402c"],
		cap: ["#6ca08c", "#3f6c60"],
		hangs: false,
	},
	frozen: { climb: "leaf", tints: FROSTED, cap: SNOW, hangs: false },
	castle: {
		climb: "thorn",
		tints: ["#7c6c7c", "#4c4454", "#2c2838", "#3c3444", "#b03c50"],
		cap: SNOW,
		hangs: false,
	},
	crypt: { climb: "root", tints: PALE_ROOTS, cap: ["#c0d4e4", "#8098b0"], hangs: true },
	mountain: { climb: "root", tints: ROOTS, cap: SNOW, hangs: false },
	lair: { climb: "leaf", tints: FROSTED, cap: ["#d4f0ff", "#84b8dc"], hangs: true },
	dragons: { climb: "thorn", tints: CHARRED, cap: null, hangs: false },
};

/** What each key of what grows stands for. No statue uses any of them. */
export const GROWTH_KEYS = {
	1: "light leaf",
	2: "leaf",
	3: "dark leaf",
	4: "stem",
	5: "bloom",
	6: "cap",
	7: "dark cap",
} as const;

/** The colors of what grows. */
export function growthColors({
	cap,
	tints,
}: Growth): Readonly<Record<(typeof GROWTH_KEYS)[keyof typeof GROWTH_KEYS], string>> {
	let [light, middle, dark, stem, bloom = light] = tints;
	let [over, under] = cap ?? [light, middle];
	return {
		"light leaf": light,
		leaf: middle,
		"dark leaf": dark,
		stem,
		bloom,
		cap: over,
		"dark cap": under,
	};
}

/** Whether a pixel is stone or something on it. */
function isFull(canvas: Canvas, x: number, y: number): boolean {
	return (canvas[y]?.[x] ?? ".") !== ".";
}

/** Writes a key inside the drawing. */
function dot(canvas: Canvas, x: number, y: number, key: string): void {
	let row = canvas[y];
	if (row?.[x] !== undefined) row[x] = key;
}

/** A leaf with its own shadow, which points up to one side. */
function leaf(canvas: Canvas, x: number, y: number, side: number, bloom: boolean): void {
	dot(canvas, x, y + 1, "3");
	dot(canvas, x + side, y + 1, "3");
	dot(canvas, x, y, "2");
	dot(canvas, x + side, y, bloom ? "5" : "2");
	dot(canvas, x + side * 2, y, "3");
	dot(canvas, x + side, y - 1, bloom ? "5" : "1");
	if (bloom) dot(canvas, x + side * 2, y - 1, "5");
}

/** Something that climbs from the foot of a statue up to a height, holding on to the stone. */
function climbUp(
	canvas: Canvas,
	{ climb, tints }: Growth,
	{ from, random, top }: { from: { x: number; y: number }; random: SeededRandom; top: number },
): void {
	let sway = 2 + random.next() * 5;
	let turn = random.next() * 6;
	let lean = (canvas[0]!.length / 2 - from.x) * (0.2 + random.next() * 0.7);
	let isFree = climb === "weed";
	for (let y = from.y; y > top; y--) {
		let share = (from.y - y) / Math.max(1, from.y - top);
		let x = Math.round(
			from.x + lean * share + Math.sin(y / 5 + turn) * sway * Math.min(1, share * 3),
		);
		let holds = isFull(canvas, x, y) || isFull(canvas, x - 1, y) || isFull(canvas, x + 1, y);
		if (!holds && !isFree) continue;
		dot(canvas, x, y, climb === "weed" ? "2" : "4");
		if (climb === "leaf") {
			dot(canvas, x + 1, y, "3");
			let side = y % 6 < 3 ? 1 : -1;
			if (y % 3 === 0 && random.bool(0.85)) {
				leaf(canvas, x + side, y, side, tints[4] !== undefined && random.bool(0.3));
			}
			continue;
		}
		dot(canvas, x + 1, y, climb === "root" && share < 0.6 ? "2" : "3");
		if (climb === "root") {
			if (share < 0.35) dot(canvas, x - 1, y, "1");
			if (y % 9 === 0) for (let far of [2, 3, 4]) dot(canvas, x + far, y - (far >> 1), "4");
		}
		if (climb === "thorn") {
			dot(canvas, x - 1, y, "2");
			if (y % 4 === 0) dot(canvas, x - 2, y - 1, "1");
			if (y % 4 === 2) dot(canvas, x + 2, y - 1, "1");
			if (tints[4] !== undefined && y % 11 === 0) leaf(canvas, x + 1, y, 1, true);
		}
		if (climb === "weed") {
			dot(canvas, x - 1, y, y % 5 < 3 ? "1" : "2");
			if (y % 5 === 0) dot(canvas, x + 2, y, "3");
		}
	}
}

/** Threads from one side of a statue to the other, which sag, and a patch of silk where they meet. */
function weave(canvas: Canvas, top: number, bottom: number, random: SeededRandom): void {
	let width = canvas[0]!.length;
	for (let line = 0; line < 9; line++) {
		let [from, to] = [random.int(top, bottom), random.int(top, bottom)];
		let sag = random.int(2, 7);
		for (let x = 12; x < width - 12; x++) {
			let share = (x - 12) / (width - 24);
			let y = Math.round(from + (to - from) * share + Math.sin(share * Math.PI) * sag);
			let isNear = [-2, 0, 2].some((aside) => isFull(canvas, x + aside, y));
			if (isNear) dot(canvas, x, y, line % 3 === 0 ? "1" : "2");
		}
	}
	for (let x = 14; x < width - 14; x++) {
		for (let y = top; y < top + 14; y++) {
			let isSilk = grain(x, y, 71) < 0.55 - (y - top) * 0.04;
			if (isSilk && isFull(canvas, x, y)) dot(canvas, x, y, grain(x, y, 72) < 0.5 ? "1" : "2");
		}
	}
}

/** Covers the ledges of the stone, thicker in some places than in others. */
function settle(canvas: Canvas, amount: number, salt: number): void {
	let ledges = canvas.flatMap((row, y) =>
		row.flatMap((key, x) => (key !== "." && !isFull(canvas, x, y - 1) ? [{ x, y }] : [])),
	);
	let shelves = [46, 51, 60].flatMap((y) =>
		canvas[y]!.flatMap((key, x) => (key === "." ? [] : [{ x, y }])),
	);
	for (let { x, y } of [...ledges, ...shelves]) {
		let depth = Math.round((grain(x >> 2, y >> 3, salt) + grain(x, y, salt) * 0.5) * 4 * amount);
		for (let down = 0; down < depth; down++) {
			if (!isFull(canvas, x, y + down)) break;
			dot(canvas, x, y + down, down < depth - 1 ? "6" : "7");
		}
	}
}

/** Lets threads hang from the edges of the stone. */
function hang(canvas: Canvas, amount: number, salt: number): void {
	let width = canvas[0]!.length;
	for (let x = 12; x < width - 12; x++) {
		if (grain(x, 7, salt) > 0.16 * amount) continue;
		let from = 14 + Math.floor(grain(x, 8, salt) * 32);
		if (!isFull(canvas, x, from)) continue;
		let long = 5 + Math.floor(grain(x, 9, salt) * 9);
		for (let down = 0; down < long; down++) {
			dot(canvas, x, from + down, down > long - 3 ? "3" : "2");
			if (down % 3 === 1) dot(canvas, x + 1, from + down, "1");
		}
	}
}

/** Branches of coral at the foot of a statue. */
function branchOut(canvas: Canvas, x: number, y: number): void {
	for (let [across, up, long] of [
		[0, 0, 7],
		[-2, 2, 4],
		[2, 3, 3],
	] as const) {
		for (let rise = 0; rise < long; rise++) {
			dot(canvas, x + across, y - up - rise, "5");
			dot(canvas, x + across + 1, y - up - rise, "3");
		}
	}
}

/** Has everything grow over a statue: `amount` goes from 0 to 1, and `top` is the highest row with stone. */
export function grow(
	canvas: Canvas,
	growth: Growth,
	{ amount, random, top }: { amount: number; random: SeededRandom; top: number },
): void {
	let foot = 65;
	let middle = canvas[0]!.length / 2;
	if (growth.cap !== null) settle(canvas, 0.45 + amount * 0.55, random.int(1, 99));
	if (growth.climb === "web") weave(canvas, top, foot, random);
	else {
		let count = Math.round(1 + amount * 6);
		for (let index = 0; index < count; index++) {
			let side = index % 2 === 0 ? -1 : 1;
			let x = Math.round(middle + side * (4 + random.next() * 14));
			let rise = foot - top;
			let end = Math.round(foot - rise * (0.45 + random.next() * 0.55) * (0.5 + amount / 2));
			climbUp(canvas, growth, { from: { x, y: foot }, random, top: end });
		}
	}
	if (growth.hangs) hang(canvas, amount, random.int(1, 99));
	if (growth.climb === "weed") {
		for (let side of [-1, 1]) branchOut(canvas, middle + side * random.int(14, 20), foot + 2);
	}
	if (growth.climb !== "leaf") return;
	for (let index = 0; index < 4 + amount * 8; index++) {
		let x = Math.round(middle + (random.next() - 0.5) * 42);
		leaf(canvas, x, foot + random.int(-2, 2), index % 2 === 0 ? 1 : -1, false);
	}
}
