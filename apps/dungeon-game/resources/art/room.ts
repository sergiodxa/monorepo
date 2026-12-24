/**
 * Turns the tiles into pictures: a sheet for each set of colors, a room put together from its layout
 * in one go, and the lights that open the dark of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Canvas, color, radialGradient, withAlpha } from "@sdxc/raster";
import { unwrap } from "@sdxc/result";

import type { Room, Vector } from "~/app/services/game/types";

import { ROOM, SCREEN, sizeOf as extentOf, TILE } from "~/app/services/game/floor";

import type { Place, Placement } from "./layout";
import type { Palette, Picture, Pixels } from "./sprite";
import type { TileSet } from "./tiles";

import { laySurroundings, layRoom } from "./layout";
import { TILE as CELL } from "./sketch";
import { DETAIL, showPixels, toPixels } from "./sprite";

/** How many tiles a row of the sheet holds. */
const SHEET_COLUMNS = 16;

/** The upper left corner of a tile on its sheet, by its turn. */
function placeOnSheet(index: number): Vector {
	return { x: (index % SHEET_COLUMNS) * CELL, y: Math.floor(index / SHEET_COLUMNS) * CELL };
}

/** A sheet as numbers, with the names of its tiles in their order on it. */
export interface PaintedSheet {
	names: string[];
	pixels: Pixels;
}

/** Paints a whole sheet, joining equal pixels of a row so it takes a fraction of the fills. */
export async function paintSheet(tiles: TileSet, palette: Palette): Promise<PaintedSheet> {
	let paints = Object.fromEntries(
		Object.entries(palette).map(([key, paint]) => [key, color(paint)]),
	);
	let entries = Object.entries(tiles);
	let rows = Math.ceil(entries.length / SHEET_COLUMNS);
	let canvas = new Canvas(SHEET_COLUMNS * CELL, rows * CELL);
	entries.forEach(([, grid], index) => {
		let { x, y } = placeOnSheet(index);
		grid.forEach((row, line) => {
			for (let { 0: run, index: start } of row.matchAll(/([^.])\1*/g)) {
				let paint = paints[run[0]!];
				if (paint !== undefined) canvas.fillRect(x + start, y + line, run.length, 1, paint);
			}
		});
	});
	return { names: entries.map(([name]) => name), pixels: unwrap(await toPixels(canvas)) };
}

/** The tiles of one place in one set of colors, ready to draw. */
export class Tilesheet {
	#picture: Picture;
	#places: ReadonlyMap<string, Vector>;

	/** Keeps where each tile is on the sheet. */
	private constructor(picture: Picture, places: ReadonlyMap<string, Vector>) {
		this.#picture = picture;
		this.#places = places;
	}

	/** Makes the sheet that was painted, on this thread or on another. */
	static from({ names, pixels }: PaintedSheet): Tilesheet {
		let places = names.map((name, index) => [name, placeOnSheet(index)] as const);
		return new Tilesheet(showPixels(pixels), new Map(places));
	}

	/** Paints a sheet and makes it. */
	static async create(tiles: TileSet, palette: Palette): Promise<Tilesheet> {
		return Tilesheet.from(await paintSheet(tiles, palette));
	}

	/** Whether the sheet has a tile. */
	has(tile: string): boolean {
		return this.#places.has(tile);
	}

	/** Draws a tile where its placement says. */
	draw(context: CanvasRenderingContext2D, { tile, x, y }: Placement): void {
		let from = this.#places.get(tile);
		if (from === undefined) return;
		context.drawImage(this.#picture, from.x, from.y, CELL, CELL, x, y, TILE, TILE);
	}
}

/** A room ready to draw: its ground, what stands on it, and where its walls shine. */
export interface RoomPicture {
	sheet: Tilesheet;
	ground: Picture;
	pillars: ReadonlyArray<Placement>;
	veins: ReadonlyArray<Vector>;
}

/** Puts tiles together in a picture the size of a room, which is a screen unless it is told otherwise. */
function assemble(
	sheet: Tilesheet,
	tiles: ReadonlyArray<Placement>,
	{ over, size = SCREEN }: { over?: Picture; size?: { width: number; height: number } } = {},
): Picture {
	let picture = document.createElement("canvas");
	picture.width = size.width * DETAIL;
	picture.height = size.height * DETAIL;
	let context = picture.getContext("2d")!;
	context.imageSmoothingEnabled = false;
	context.scale(DETAIL, DETAIL);
	for (let tile of tiles) sheet.draw(context, tile);
	if (over !== undefined) context.drawImage(over, 0, 0, SCREEN.width, SCREEN.height);
	return picture;
}

/** Puts a room together, with its furniture when it has any. */
export function assembleRoom(
	sheet: Tilesheet,
	room: Room,
	place: Place,
	furniture?: Picture,
): RoomPicture {
	let { ground, pillars, veins } = layRoom(room, place);
	let { columns, rows } = extentOf(room);
	return {
		sheet,
		ground: assemble(sheet, ground, {
			over: furniture,
			size: { width: columns * TILE, height: rows * TILE },
		}),
		pillars,
		veins: veins.map(({ x, y }) => ({ x: x + TILE / 2, y: y + TILE / 2 })),
	};
}

/** Puts together the stone past the rooms, one screen of it that repeats. */
export function assembleSurroundings(sheet: Tilesheet, seed: number): Picture {
	return assemble(sheet, laySurroundings(ROOM.columns, ROOM.rows, seed));
}

/** A ring of light: how far it reaches, in units, and how strong it is. */
export type Ring = readonly [radius: number, strength: number];

/**
 * A light as flat rings from its center outward, each one weaker, the way a palette would do it. Its
 * center is the middle of the picture, and past its last ring it is clear.
 */
export async function paintLight(rings: ReadonlyArray<Ring>, tint = "#ffffff"): Promise<Pixels> {
	let edge = rings.at(-1)![0] * DETAIL;
	let radius = edge + 1;
	let paint = color(tint);
	let start = 0;
	let stops = rings.flatMap(([end, strength]): [number, ReturnType<typeof color>][] => {
		let from = start;
		start = (end * DETAIL) / radius;
		return [
			[from, withAlpha(paint, strength)],
			[start, withAlpha(paint, strength)],
		];
	});
	stops.push([1, withAlpha(paint, 0)]);
	let canvas = new Canvas(edge * 2, edge * 2);
	let light = radialGradient({ center: [edge, edge], radius, stops });
	canvas.fillRect(0, 0, edge * 2, edge * 2, light);
	return unwrap(await toPixels(canvas));
}

/** Paints a light and makes its picture. */
export async function renderLight(rings: ReadonlyArray<Ring>, tint?: string): Promise<Picture> {
	return showPixels(await paintLight(rings, tint));
}
