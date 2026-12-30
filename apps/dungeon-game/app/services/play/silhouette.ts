/**
 * The outline of a room as a map draws it, at whatever size a room has there. The walls all around are left out, so a
 * room that is a whole rectangle fills its place, and any other shows where its rock comes in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room } from "~/app/services/game/types";

/** A stretch of floor on one row of the drawing. */
export interface Stretch {
	x: number;
	y: number;
	width: number;
}

/** The colors a room has on the map: its floor, its lit edge above and to the left, and its dark one. */
export type Tone = "fill" | "lit" | "shade";

/** What is around the floor of a room of one screen or several: a wall on three sides, and a taller one behind. */
const WALLS = { side: 1, far: 3, near: 1 } as const;

/**
 * The floor of a room in a drawing of some pixels, `.` where there is any and `#` where its rock comes in; null for a
 * room that fills it all.
 */
export function silhouetteOf(
	{ tiles }: Pick<Room, "tiles">,
	{ height, width }: { width: number; height: number },
): string[] | null {
	let inside = tiles.slice(WALLS.far, -WALLS.near).map((row) => row.slice(WALLS.side, -WALLS.side));
	if (inside.every((row) => !row.includes("#"))) return null;
	let columns = inside[0]!.length;
	return Array.from({ length: height }, (_, y) => {
		let row = inside[Math.floor(((y + 0.5) / height) * inside.length)]!;
		return Array.from({ length: width }, (__, x) =>
			row[Math.floor(((x + 0.5) / width) * columns)] === "#" ? "#" : ".",
		).join("");
	});
}

/** The color of a pixel of a drawing, by which of the pixels around it are floor. */
function toneOf(drawing: ReadonlyArray<string>, x: number, y: number): Tone | null {
	let isFloor = (column: number, row: number) => drawing[row]?.[column] === ".";
	if (!isFloor(x, y)) return null;
	if (!isFloor(x + 1, y) || !isFloor(x, y + 1)) return "shade";
	return isFloor(x - 1, y) && isFloor(x, y - 1) ? "fill" : "lit";
}

/** The stretches of each color of a drawing. */
export function stretchesOf(drawing: ReadonlyArray<string>): Record<Tone, Stretch[]> {
	let stretches: Record<Tone, Stretch[]> = { fill: [], lit: [], shade: [] };
	for (let [y, line] of drawing.entries()) {
		let last: Tone | null = null;
		for (let x = 0; x < line.length; x++) {
			let tone = toneOf(drawing, x, y);
			if (tone !== null && tone === last) stretches[tone].at(-1)!.width++;
			else if (tone !== null) stretches[tone].push({ x, y, width: 1 });
			last = tone;
		}
	}
	return stretches;
}

/** How many pixels of the drawing there are in one of the small map, which is drawn at the detail of the places. */
const FINE = 2;

/** The parts of a room of the small map, from its upper left corner. */
export interface Traced {
	/** The floor with a pixel more all around, which goes under every room. */
	edge: Path2D;
	floor: Path2D;
	/** The upper edge of the floor. */
	lit: Path2D;
}

/** The rooms already traced, which are the same on every frame. */
const TRACED = new WeakMap<ReadonlyArray<string>, Traced | null>();

/** Traces a room for the small map once, or answers null for one that fills its place. */
export function trace(
	room: Pick<Room, "tiles">,
	{ height, width }: { width: number; height: number },
): Traced | null {
	let known = TRACED.get(room.tiles);
	if (known !== undefined) return known;
	let drawing = silhouetteOf(room, { width: width * FINE, height: height * FINE });
	let traced = drawing === null ? null : traceDrawing(drawing);
	TRACED.set(room.tiles, traced);
	return traced;
}

/** Traces the floor of a drawing, its border and its upper edge. */
function traceDrawing(drawing: ReadonlyArray<string>): Traced {
	let traced: Traced = { edge: new Path2D(), floor: new Path2D(), lit: new Path2D() };
	let step = 1 / FINE;
	for (let [y, line] of drawing.entries()) {
		for (let { 0: run, index } of line.matchAll(/\.+/g)) {
			let [left, top, wide] = [index * step, y * step, run.length * step];
			traced.floor.rect(left, top, wide, step);
			traced.edge.rect(left - 1, top - 1, wide + 2, step + 2);
		}
		for (let x = 0; x < line.length; x++) {
			let isUpper = line[x] === "." && drawing[y - 1]?.[x] !== ".";
			if (isUpper) traced.lit.rect(x * step, y * step, step, step);
		}
	}
	return traced;
}
