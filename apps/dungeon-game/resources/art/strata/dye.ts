/**
 * The color of the floor of each style, which tells where the character is at a glance. A dye turns the tint of every
 * stone toward it and takes the same share of light from all of them, so the drawing of a floor stays, and whatever
 * stands on it stands out as much.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleId } from "~/app/services/game/world/types";

import type { Palette } from "../sprite";

import type { Kit } from "./kit";

import { joinKits, lightnessOf } from "./kit";

/** The color of the floor of each style: far from the others of its stratum, and from the warnings of its foes. */
export const FLOOR_DYES: Readonly<Record<StyleId, string>> = {
	caves: "#4a4688",
	burrow: "#74501f",
	catacombs: "#3a6448",
	mine: "#5e3858",
	labyrinth: "#2f5a80",
	forest: "#1f5a3c",
	garden: "#3c7a34",
	marsh: "#603070",
	aerie: "#7e5c24",
	loom: "#2a3c78",
	ruins: "#1c5878",
	swamp: "#504e1e",
	temple: "#7a4c2c",
	serpents: "#622c50",
	reef: "#4c3a86",
	forge: "#30425f",
	fortress: "#60461a",
	rivers: "#2a1c4a",
	gate: "#643048",
	bronze: "#1a5c52",
	frozen: "#225a94",
	castle: "#48306a",
	crypt: "#322a78",
	mountain: "#225c54",
	lair: "#523a2a",
	dragons: "#6a2c1c",
};

/** How much of its own tint a floor changes for the dye, and the part of that a drawing of another color on it does. */
const TAKEN = { stone: 0.8, drawing: 0.2 } as const;

/** How much of its light a floor keeps, which makes up for the warnings whose color its dye comes closer to. */
const KEPT = 0.93;

/** The floors that keep less light: the ones whose dye comes closest to the red or the green of a warning. */
const DIMMED: Readonly<Partial<Record<StyleId, number>>> = {
	dragons: 0.91,
	forest: 0.84,
	garden: 0.84,
	marsh: 0.86,
	mountain: 0.86,
};

/** The tiles that take the dye: the stones of the floor and the marks of age on them. */
const DYED = /^(slab|crack|moss|chips)-/;

/** How far from the usual tint of a floor a paint is a drawing on it, and how light it has to be to tell, up to 255. */
const DRAWING = { apart: 0.75, light: 40 } as const;

/** The light of a paint, up to 255, and how far each of its parts is from grey against that light. */
function tintOf(paint: string): { light: number; tint: number[] } {
	let light = lightnessOf(paint) * 255;
	let parts = [1, 3, 5].map((at) => Number.parseInt(paint.slice(at, at + 2), 16));
	return { light, tint: parts.map((part) => (part - light) / Math.max(light, 1)) };
}

/** The tint of a whole floor, by how much of it each paint covers. */
function usualTint(palette: Palette, counts: ReadonlyMap<string, number>): number[] {
	let sum = [0, 0, 0];
	let size = 0;
	for (let [key, count] of counts) {
		size += count;
		for (let [index, part] of tintOf(palette[key]!).tint.entries()) sum[index]! += part * count;
	}
	return sum.map((part) => part / Math.max(size, 1));
}

/** Gives the paints of a floor its dye. Clear ones, which only shade what is under them, stay as they are. */
function dyePaints(palette: Palette, counts: ReadonlyMap<string, number>, style: StyleId): Palette {
	let goal = tintOf(FLOOR_DYES[style]).tint;
	let kept = DIMMED[style] ?? KEPT;
	let usual = usualTint(palette, counts);
	return Object.fromEntries(
		Object.entries(palette).map(([key, paint]) => {
			if (paint.length > 7) return [key, paint];
			let { light, tint } = tintOf(paint);
			let apart = Math.hypot(...tint.map((part, index) => part - usual[index]!));
			let isDrawing = light > DRAWING.light && apart > DRAWING.apart;
			let share = isDrawing ? TAKEN.drawing : TAKEN.stone;
			let parts = tint.map((part, index) => {
				let mixed = kept * light * (1 + part + (goal[index]! - part) * share);
				return Math.round(Math.min(255, Math.max(0, mixed)));
			});
			return [key, `#${parts.map((part) => part.toString(16).padStart(2, "0")).join("")}`];
		}),
	);
}

/** Gives the floor of a kit the color of a style. Its walls, its doorsteps and everything else keep theirs. */
export function dyeFloor({ palette, tiles }: Kit, style: StyleId): Kit {
	let names = Object.keys(tiles);
	let pick = (isDyed: boolean) =>
		Object.fromEntries(
			names.filter((name) => DYED.test(name) === isDyed).map((name) => [name, tiles[name]!]),
		);
	let floor = pick(true);
	let counts = new Map<string, number>();
	for (let [name, grid] of Object.entries(floor)) {
		let weight = name.startsWith("slab") ? 1 : 0;
		for (let key of grid.join("")) {
			if (key !== ".") counts.set(key, (counts.get(key) ?? 0) + weight);
		}
	}
	let used = Object.fromEntries([...counts.keys()].map((key) => [key, palette[key]!]));
	return joinKits(
		{ tiles: pick(false), palette },
		{ tiles: floor, palette: dyePaints(used, counts, style) },
	);
}
