/**
 * How the pictures travel to the browser: each figure in a sheet of its own and the dungeon in another, with
 * an index that says where each picture is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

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
