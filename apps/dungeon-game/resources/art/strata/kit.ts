/**
 * Joins drawings made apart on one tilesheet. Every kit keeps its own colors, because the keys of the
 * ones that join are written again with keys that nothing else has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { rekey } from "./texture";

/** Some tiles with their colors. */
export interface Kit {
	tiles: TileSet;
	palette: Palette;
}

/** The first key given to a kit that joins, in the block Unicode keeps for private use. */
const FIRST_KEY = 0xe000;

/** Joins some kits in one. The first keeps its keys, so what is drawn with them stays readable. */
export function joinKits(first: Kit, ...others: ReadonlyArray<Kit>): Kit {
	let next = FIRST_KEY;
	for (let key of Object.keys(first.palette)) next = Math.max(next, key.charCodeAt(0) + 1);
	let tiles = { ...first.tiles };
	let palette = { ...first.palette };
	for (let kit of others) {
		let keys: Record<string, string> = {};
		for (let [key, paint] of Object.entries(kit.palette)) {
			keys[key] = String.fromCharCode(next++);
			palette[keys[key]] = paint;
		}
		for (let [name, grid] of Object.entries(kit.tiles)) tiles[name] = rekey(grid, keys);
	}
	return { tiles, palette };
}

/** The red, green and blue of a color written as `#rrggbb`, and the rest of it as it is. */
function partsOf(paint: string): { parts: number[]; rest: string } {
	let parts = [1, 3, 5].map((at) => Number.parseInt(paint.slice(at, at + 2), 16));
	return { parts, rest: paint.slice(7) };
}

/** Mixes a color with a share of another one, keeping how clear it is. */
export function mixPaint(paint: string, other: string, share: number): string {
	let { parts, rest } = partsOf(paint);
	let { parts: goal } = partsOf(other);
	let mixed = parts.map((part, index) => Math.round(part + (goal[index]! - part) * share));
	return `#${mixed.map((part) => part.toString(16).padStart(2, "0")).join("")}${rest}`;
}

/** How light a color looks, from 0 to 1. */
export function lightnessOf(paint: string): number {
	let [red, green, blue] = partsOf(paint).parts as [number, number, number];
	return (red * 0.299 + green * 0.587 + blue * 0.114) / 255;
}

/** Gives a palette the colors of a ramp, from dark to light, by how light each of its own is. */
export function dye(palette: Palette, ramp: ReadonlyArray<string>): Palette {
	return Object.fromEntries(
		Object.entries(palette).map(([key, paint]) => {
			if (paint.length > 7) return [key, paint];
			let light = lightnessOf(paint);
			let above = ramp.findIndex((step) => lightnessOf(step) >= light);
			if (above === -1) return [key, ramp.at(-1)!];
			if (above === 0) return [key, ramp[0]!];
			let [dark, bright] = [ramp[above - 1]!, ramp[above]!];
			let share = (light - lightnessOf(dark)) / (lightnessOf(bright) - lightnessOf(dark));
			return [key, mixPaint(dark, bright, share)];
		}),
	);
}
