/**
 * How the pictures travel to the browser: each figure in a sheet of its own and the dungeon in another, with
 * an index that says where each picture is. Two equal pictures take one place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art";

import type { ClassId, Direction, FigureId, PieceId, Pose } from "~/app/services/game/types";

import type { IconId } from "./types";

/** A sheet of pictures, which is also the name of its file. */
export type SheetId = FigureId | "dungeon";

/** Where a picture is in its sheet and where its anchor is inside it. */
export type Frame = readonly [
	x: number,
	y: number,
	width: number,
	height: number,
	anchorX: number,
	anchorY: number,
];

/** Where every picture of the game is. `F` is what stands for a picture: its place, or the drawing itself. */
export interface Index<F = Frame> {
	/** After how many tiles, on each side, the ground repeats; its pictures go row by row. */
	pattern: number;
	floor: readonly F[];
	rock: Record<"tall" | "low" | "buried", readonly F[]>;
	pieces: Record<PieceId, Record<"ready" | "spent", F>>;
	/** By level, from empty to full, and then by frame. */
	core: readonly (readonly F[])[];
	entrance: F;
	stairs: Record<"down" | "up", F>;
	animas: Record<ClassId, readonly F[]>;
	belongings: Record<"gold" | "gear", F>;
	icons: Record<IconId, F>;
	figures: Record<FigureId, Record<Pose, Record<Direction, readonly F[]>>>;
}

/** The empty pixels between two pictures. */
const SPACE = 1;

/** The narrowest and widest a sheet may be. */
const WIDTHS = [256, 320, 384, 448, 512, 640, 768] as const;

/** Places drawings in rows of a sheet, tallest first, and answers the height it takes. */
function arrange(
	drawings: Bitmap[],
	width: number,
): { places: Map<Bitmap, Frame>; height: number } {
	let places = new Map<Bitmap, Frame>();
	let [x, y, row] = [0, 0, 0];
	for (let drawing of drawings.toSorted((a, b) => b.height - a.height || b.width - a.width)) {
		if (x + drawing.width > width) [x, y, row] = [0, y + row + SPACE, 0];
		places.set(drawing, [x, y, drawing.width, drawing.height, drawing.anchor.x, drawing.anchor.y]);
		x += drawing.width + SPACE;
		row = Math.max(row, drawing.height);
	}
	return { places, height: y + row };
}

/** What makes two drawings the same picture. */
function signature(drawing: Bitmap): string {
	let { anchor, height, width } = drawing;
	return [width, height, anchor.x, anchor.y, drawing.toImage().data.join(",")].join(" ");
}

/** Packs drawings in the smallest sheet found, and answers the place of each one. */
export function pack(drawings: Bitmap[]): { sheet: Bitmap.Pixels; places: Map<Bitmap, Frame> } {
	let unique = new Map<string, Bitmap>();
	let same = new Map<Bitmap, Bitmap>();
	for (let drawing of drawings) {
		let key = signature(drawing);
		let first = unique.get(key) ?? drawing;
		unique.set(key, first);
		same.set(drawing, first);
	}
	let widest = Math.max(...drawings.map((drawing) => drawing.width));
	let options = WIDTHS.filter((width) => width >= widest).map((width) => ({
		width,
		...arrange([...unique.values()], width),
	}));
	let best = options.reduce((a, b) => (b.width * b.height < a.width * a.height ? b : a));
	let places = new Map<Bitmap, Frame>();
	for (let [drawing, first] of same) {
		let place = best.places.get(first);
		if (place !== undefined) places.set(drawing, place);
	}
	let pieces = Array.from(best.places, ([bitmap, [x, y]]) => ({
		bitmap,
		x: x + bitmap.anchor.x,
		y: y + bitmap.anchor.y,
	}));
	return { sheet: Bitmap.compose(best, pieces), places };
}
