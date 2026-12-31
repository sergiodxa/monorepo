/**
 * What waits in a room to be opened, picked up or searched: a chest, an item lying on the floor under
 * a glint, and an adventurer who never made it back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Likeness } from "~/app/services/game/look";

import type { Art, Plate } from "./bitmap";
import type { Outfit } from "./hero";
import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

import { flatOf, rowsOf } from "./bitmap";
import { heroFrames, heroPalette } from "./hero";
import { Sketch } from "./sketch";
import { METAL_COLORS, WEAPONS } from "./weapons";

const CHEST_COLORS: Palette = {
	o: "#1d1626",
	n: "#d89850",
	k: "#a86830",
	K: "#784420",
	D: "#4c2818",
	l: "#d4dae4",
	a: "#8890a4",
	A: "#545c70",
	y: "#ffe080",
	Y: "#d89830",
	i: "#241420",
	c: "#a03048",
	C: "#701f38",
};

/** The size of both chests, in pixels, so opening one keeps it in its place. */
const CHEST = { width: 36, height: 38, front: 21 } as const;

/** Draws the front of a chest, the same open or closed. */
function chestFront(sketch: Sketch): Sketch {
	let { front, height, width } = CHEST;
	sketch.fill(1, front, width - 2, height - front, "o").fill(2, front + 1, width - 4, 14, "k");
	for (let row of [front + 5, front + 10]) sketch.fill(2, row, width - 4, 1, "D");
	for (let row of [front + 1, front + 6, front + 11]) sketch.fill(2, row, width - 4, 1, "n");
	sketch.fill(2, front + 14, width - 4, 2, "K");
	for (let x of [2, width - 7]) {
		sketch
			.fill(x - 1, front, 7, height - front - 1, "o")
			.fill(x, front + 1, 5, 15, "a")
			.fill(x, front + 1, 1, 15, "l")
			.fill(x + 4, front + 1, 1, 15, "A");
		for (let y of [front + 3, front + 12]) sketch.fill(x + 2, y, 1, 1, "o");
	}
	return sketch;
}

const LOCK: Grid = [
	".oooooo.",
	"oyyyyyYo",
	"oyYYYYYo",
	"oyYooYYo",
	"oyYooYYo",
	"oyYYoYYo",
	"oYYYYYYo",
	".oooooo.",
];

/** The straps that go over the lid. */
function strap(sketch: Sketch, from: number, to: number): void {
	for (let x of [2, CHEST.width - 7]) {
		sketch
			.fill(x - 1, from, 7, to - from, "o")
			.fill(x, from, 5, to - from, "a")
			.fill(x, from, 1, to - from, "l")
			.fill(x + 4, from, 1, to - from, "A");
	}
}

/** Draws the chest shut, with its rounded lid. */
function closedChest(): string[] {
	let { front, height, width } = CHEST;
	let sketch = chestFront(new Sketch(height, width));
	sketch
		.fill(3, 5, width - 6, 1, "o")
		.fill(2, 6, width - 4, 1, "o")
		.fill(1, 7, width - 2, 15, "o");
	sketch
		.fill(3, 6, width - 6, 1, "n")
		.fill(2, 7, width - 4, 14, "k")
		.fill(2, 7, width - 4, 3, "n");
	sketch
		.fill(2, 12, width - 4, 1, "D")
		.fill(2, 13, width - 4, 1, "n")
		.fill(2, 17, width - 4, 4, "K");
	strap(sketch, 7, 21);
	sketch.fill(1, front, width - 2, 1, "o");
	return sketch.stamp(LOCK, width / 2 - 4, front - 3).grid();
}

/** Draws the chest open, with its lid thrown back over a lining and the glow of what it holds. */
function openChest(isEmpty: boolean): string[] {
	let { front, height, width } = CHEST;
	let sketch = chestFront(new Sketch(height, width));
	sketch.fill(3, 0, width - 6, 1, "o").fill(1, 1, width - 2, front, "o");
	sketch.fill(3, 1, width - 6, 1, "n").fill(2, 2, width - 4, 10, "k");
	strap(sketch, 1, 12);
	sketch
		.fill(6, 3, width - 12, 9, "o")
		.fill(7, 4, width - 14, 8, "c")
		.fill(7, 4, width - 14, 2, "C");
	sketch.fill(2, 12, width - 4, 9, "i").fill(2, 12, width - 4, 1, "o");
	if (!isEmpty) {
		sketch.each((x, y) => {
			let rise = 4 - Math.abs(x - width / 2 + 0.5) / 4;
			if (y < front - rise - 1 || y >= front || x < 4 || x > width - 5) return null;
			if (y < front - rise) return "Y";
			return (x * 3 + y * 5) % 7 < 2 ? "Y" : "y";
		});
	}
	sketch.fill(1, front, width - 2, 1, "o");
	return sketch.grid();
}

/** A chest: shut, open with what it holds, and open once it is empty. */
export const CHESTS = {
	closed: { detail: 2, grid: closedChest(), palette: CHEST_COLORS },
	open: { detail: 2, grid: openChest(false), palette: CHEST_COLORS },
	empty: { detail: 2, grid: openChest(true), palette: CHEST_COLORS },
} as const satisfies Record<string, Drawing>;

/** The color of the pale line around what lies in the dark, and of the shadow of an icon on the floor. */
const LAID = { "pale edge": "#f4e8c4", "floor shadow": "#12101c88" };

/** A drawing with a pale line around it, a pixel larger on every side, and some empty rows under it. */
function lit(art: Art, rows = 0): Bitmap {
	let bitmap = flatOf(art);
	let { anchor, colors, height, width } = bitmap;
	let size = { width: width + 2, height: height + 2 + rows };
	return new Bitmap<string, "default">({ ...size, palettes: { default: { ...colors, ...LAID } } })
		.stamp(bitmap, anchor.x + 1, anchor.y + 1)
		.outline("pale edge");
}

/** A drawing twice as fine as a figure with a pale line around it, so a dark animal is seen on any floor. */
export function edged(art: Art): Plate {
	return { detail: 2, bitmap: lit(art) };
}

/**
 * Lays an icon on the floor, at the size of what is dropped there and over its own shadow. A pale line
 * around it keeps thin and dark things in sight on the floor of any stratum.
 */
export function onFloor(icon: Art): Plate {
	let bitmap = lit(icon, 2);
	let { height, width } = bitmap;
	return { detail: 2, bitmap: bitmap.rect(2, height - 2, width - 4, 1, "floor shadow") };
}

/** The glint over an item on the floor, growing and going out. */
export const GLINTS: ReadonlyArray<Drawing> = [
	[".......", ".......", "...w...", "..www..", "...w...", ".......", "......."],
	["...x...", "...w...", "..xwx..", "xwwwwwx", "..xwx..", "...w...", "...x..."],
	["x.....x", ".x...x.", "...w...", "..w.w..", "...w...", ".x...x.", "x.....x"],
].map((grid) => ({ detail: 2, grid, palette: { w: "#ffffff", x: "#a8e8ff" } }));

/** The looks of the adventurers a floor can hold. */
export const VICTIMS: ReadonlyArray<{ look: Likeness; outfit: Outfit }> = [
	{
		look: {
			hair: "cropped",
			hairColor: "black",
			skin: "tan",
			eyes: "brown",
			cloth: "brown",
			paint: null,
		},
		outfit: { head: null, body: "leather", feet: "leather" },
	},
	{
		look: {
			hair: "ponytail",
			hairColor: "red",
			skin: "pale",
			eyes: "green",
			cloth: "green",
			paint: "green",
		},
		outfit: { head: null, body: "iron", feet: "iron" },
	},
	{
		look: {
			hair: "curly",
			hairColor: "blond",
			skin: "brown",
			eyes: "gray",
			cloth: "purple",
			paint: "purple",
		},
		outfit: { head: null, body: "steel", feet: "steel" },
	},
];

/** Turns a color toward the gray of the floor. */
export function fade(color: string, share: number): string {
	let [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16)) as [
		number,
		number,
		number,
	];
	let gray = 0.3 * r + 0.5 * g + 0.2 * b;
	return `#${[r, g, b * 1.05]
		.map((part) => Math.round(Math.min(255, (part + (gray - part) * share) * (1 - share / 3))))
		.map((part) => part.toString(16).padStart(2, "0"))
		.join("")}`;
}

/** The keys of the rows of a blade, which name its colors too. */
const BLADE = { o: "o", b: "b", a: "a", A: "A", g: "g", r: "r", k: "k", K: "K" };

/** Draws an adventurer lying on their back, eyes shut, with their blade fallen beside them. */
function fallen(
	{ look, outfit }: (typeof VICTIMS)[number],
	share: number,
	isSearched: boolean,
): Drawing {
	let body = heroFrames(look, outfit).walk.down[0]!.map((row) => row.replaceAll(/[we]/g, "S"));
	let lying = Array.from({ length: 16 }, (_, y) => body.map((row) => row[15 - y]!).join(""));
	let blank = ".".repeat(lying[0]!.length);
	let blade = rowsOf(WEAPONS["short-sword"].iron, BLADE);
	let turned = Array.from({ length: 7 }, (_, y) => blade.map((row) => row[6 - y]!).join(""));
	let rows = [...lying, blank, blank, blank];
	let grid = rows.map((row, y) => {
		let line = isSearched ? undefined : turned[y - 12];
		if (line === undefined) return row;
		return Array.from(row, (key, x) => {
			let over = line[x - 10] ?? ".";
			return key === "." && over !== "."
				? over.replace(/[^o]/, (one) => `${BLADE_KEYS[one]}`)
				: key;
		}).join("");
	});
	let iron = METAL_COLORS.iron;
	let palette = {
		...heroPalette(look, outfit),
		...Object.fromEntries(Object.entries(BLADE_KEYS).map(([from, to]) => [to, iron[from]!])),
	};
	return {
		grid,
		palette: Object.fromEntries(
			Object.entries(palette).map(([key, color]) => [key, fade(color, share)]),
		),
	};
}

/** The keys of the fallen blade, apart from the ones of the body it lies by. */
const BLADE_KEYS: Readonly<Record<string, string>> = {
	b: "1",
	a: "2",
	A: "3",
	g: "4",
	r: "5",
	k: "6",
	K: "7",
};

/** The fallen adventurers, before and after someone searches them. */
export const FALLEN: ReadonlyArray<{ untouched: Drawing; searched: Drawing }> = VICTIMS.map(
	(victim) => ({
		untouched: fallen(victim, 0.3, false),
		searched: fallen(victim, 0.75, true),
	}),
);
