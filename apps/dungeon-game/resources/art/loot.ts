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

import { bitmapOf, flatOf, rowsOf } from "./bitmap";
import { heroFrames, heroPalette } from "./hero";
import { CHEST_SPRITE } from "./loot/chest";
import { GLINT } from "./loot/glint";
import { METAL_COLORS, WEAPONS } from "./weapons";

/** A chest: shut, open with what it holds, and open once it is empty. */
export const CHESTS = {
	closed: { detail: 2, bitmap: CHEST_SPRITE.frame("closed") },
	open: { detail: 2, bitmap: CHEST_SPRITE.frame("open") },
	empty: { detail: 2, bitmap: CHEST_SPRITE.frame("empty") },
} as const satisfies Record<string, Plate>;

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
export const GLINTS: ReadonlyArray<Plate> = (["small", "large", "fading"] as const).map(
	(frame) => ({
		detail: 2,
		bitmap: GLINT.frame(frame),
	}),
);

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
): Plate {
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
	let faded = Object.fromEntries(
		Object.entries(palette).map(([key, color]) => [key, fade(color, share)]),
	);
	return { bitmap: bitmapOf({ grid, palette: faded }) };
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
export const FALLEN: ReadonlyArray<{ untouched: Plate; searched: Plate }> = VICTIMS.map(
	(victim) => ({
		untouched: fallen(victim, 0.3, false),
		searched: fallen(victim, 0.75, true),
	}),
);
