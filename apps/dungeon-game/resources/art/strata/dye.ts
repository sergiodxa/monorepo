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
import type { TileSet } from "../tiles";

import { join, rowsIn, tilesOf } from "../tileset";

import type { Kit } from "./kit";

import { calmFloor } from "./calm";
import { lightnessOf } from "./kit";

/** The color of the floor of each style: far from the others of its stratum, and from the warnings of its foes. */
export const FLOOR_DYES: Readonly<Record<StyleId, string>> = {
	caves: "#4a4688",
	burrow: "#74501f",
	catacombs: "#3a6448",
	mine: "#5e3858",
	labyrinth: "#36586f",
	forest: "#1f5a3c",
	garden: "#3c7a34",
	marsh: "#603070",
	aerie: "#7e5c24",
	loom: "#36406a",
	ruins: "#34585a",
	swamp: "#504e1e",
	temple: "#7a4c2c",
	serpents: "#622c50",
	reef: "#5a4476",
	forge: "#30425f",
	fortress: "#60461a",
	rivers: "#2a1c4a",
	gate: "#643048",
	bronze: "#1a5c52",
	frozen: "#34587c",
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

/** The floors that keep less light, because their dye or their few tones come closer to the color of a warning. */
const DIMMED: Readonly<Partial<Record<StyleId, number>>> = {
	aerie: 0.91,
	bronze: 0.88,
	burrow: 0.9,
	castle: 0.88,
	catacombs: 0.87,
	caves: 0.91,
	dragons: 0.91,
	forest: 0.84,
	forge: 0.89,
	frozen: 0.88,
	garden: 0.84,
	gate: 0.87,
	marsh: 0.86,
	mine: 0.89,
	mountain: 0.86,
	reef: 0.9,
	ruins: 0.87,
	swamp: 0.91,
};

/** How much of its light a floor keeps in the Abyss, whose own dark is enough: there loot is found by the floor its glow uncovers. */
const KEPT_BELOW = 0.95;

/** The floors that keep less light in the Abyss: the lair of the dragons is only there, and the walls of the Marsh are dark. */
const DIMMED_BELOW: Readonly<Partial<Record<StyleId, number>>> = { dragons: 0.91, marsh: 0.87 };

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

/**
 * Gives some paints the dye of a style. Clear ones, which only shade what is under them, stay as they are.
 *
 * @param counts How much of the ground each paint covers
 * @param options How much of its light the ground keeps, and which part of the dye it takes, from 0 to 1
 */
export function dyePaints(
	palette: Palette,
	counts: ReadonlyMap<string, number>,
	style: StyleId,
	{ kept = DIMMED[style] ?? KEPT, part: taken = 1 }: { kept?: number; part?: number } = {},
): Palette {
	let goal = tintOf(FLOOR_DYES[style]).tint;
	let usual = usualTint(palette, counts);
	return Object.fromEntries(
		Object.entries(palette).map(([key, paint]) => {
			if (paint.length > 7) return [key, paint];
			let { light, tint } = tintOf(paint);
			let apart = Math.hypot(...tint.map((part, index) => part - usual[index]!));
			let isDrawing = light > DRAWING.light && apart > DRAWING.apart;
			let share = (isDrawing ? TAKEN.drawing : TAKEN.stone) * taken;
			let parts = tint.map((part, index) => {
				let mixed = kept * light * (1 + part + (goal[index]! - part) * share);
				return Math.round(Math.min(255, Math.max(0, mixed)));
			});
			return [key, `#${parts.map((part) => part.toString(16).padStart(2, "0")).join("")}`];
		}),
	);
}

/** Some walls with their floor in the color of a style. */
export interface DyedKit extends Kit {
	/** How light its slabs are together. */
	floor: number;
}

/**
 * Gives the floor of a kit the color of a style, in a few calm tones. Its walls, its doorsteps and everything else
 * keep theirs.
 *
 * @param options Whether it is a floor of the Abyss, which darkens it once more
 */
export function dyeFloor(
	{ palette, tiles }: Kit,
	style: StyleId,
	{ isBelow = false }: { isBelow?: boolean } = {},
): DyedKit {
	let all = Object.entries(tiles);
	let drawn = Object.fromEntries(
		all.filter(([name]) => DYED.test(name)).map(([name, tile]) => [name, rowsIn(tile, palette)]),
	);
	let calm = calmFloor({
		tiles: drawn,
		palette: Object.fromEntries(keysOf(drawn).map((key) => [key, palette[key]!])),
	});
	let counts = countSlabs(calm.tiles);
	let light = lightOf(palette, countSlabs(drawn)) / lightOf(calm.palette, counts);
	let below = DIMMED_BELOW[style] ?? KEPT_BELOW;
	let kept = (isBelow ? below : (DIMMED[style] ?? KEPT)) * light;
	let dyed = dyePaints(calm.palette, counts, style, { kept });
	return {
		floor: lightOf(dyed, counts),
		palette,
		tiles: join(
			Object.fromEntries(all.filter(([name]) => !DYED.test(name))),
			tilesOf(calm.tiles, dyed),
		),
	};
}

/** Every key some tiles are written with. */
function keysOf(tiles: TileSet): string[] {
	let keys = new Set(Object.values(tiles).flat().join(""));
	keys.delete(".");
	return [...keys];
}

/** How much of a floor each paint covers, by its slabs. */
export function countSlabs(tiles: TileSet): Map<string, number> {
	let counts = new Map<string, number>();
	for (let [name, grid] of Object.entries(tiles)) {
		if (!name.startsWith("slab-")) continue;
		for (let key of grid.join("")) if (key !== ".") counts.set(key, (counts.get(key) ?? 0) + 1);
	}
	return counts;
}

/** How light some paints are together, by how much each covers. */
export function lightOf(palette: Palette, counts: ReadonlyMap<string, number>): number {
	let [sum, size] = [0, 0];
	for (let [key, count] of counts) {
		sum += lightnessOf(palette[key]!) * count;
		size += count;
	}
	return sum / size;
}
