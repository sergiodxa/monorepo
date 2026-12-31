/**
 * Joins drawings made apart on one tilesheet, where every one keeps its own colors, and mixes the colors that places
 * are painted with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../sprite";
import type { TileSet } from "../tiles";
import type { Tiles } from "../tileset";

import { bitmapOf } from "../bitmap";

/** Some tiles, each one with its own colors. */
export interface Kit {
	tiles: Tiles;
	/** The colors of the first ones by their keys, for whatever is made in the same stone. */
	palette: Palette;
}

/** Some tiles that may still be written as rows with the keys of a palette. */
interface Drawn {
	tiles: TileSet | Tiles;
	palette: Palette;
}

/** Joins some kits in one, which keeps the palette of the first. A tile takes the place of an earlier one with its name. */
export function joinKits(first: Kit, ...others: ReadonlyArray<Drawn>): Kit {
	let tiles = { ...first.tiles };
	for (let { palette, tiles: more } of others) {
		for (let [name, tile] of Object.entries(more))
			tiles[name] = tile instanceof Bitmap ? tile : bitmapOf({ grid: tile, palette });
	}
	return { tiles, palette: first.palette };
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
