/**
 * The contract of the art: the pictures the screen asks for, by what they show. Every picture is drawn at one
 * art pixel for each pixel, and the screen enlarges it by whole numbers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ClassId, Direction, FigureId, PieceId, Pose } from "~/app/services/game/types";

/** The width and height of the diamond of one tile, in art pixels. */
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

/** A part of an image, ready for `drawImage`. */
export interface Picture {
	image: CanvasImageSource;
	x: number;
	y: number;
	width: number;
	height: number;
	/** The point inside the picture that goes over the center of the tile, or under the feet of a figure. */
	anchorX: number;
	anchorY: number;
}

/** A sign of the panels: a tool, something in the dungeon, or something that is counted. */
export type IconId =
	| FigureId
	| PieceId
	| "dig"
	| "fill"
	| "remove"
	| "ether"
	| "anima"
	| "groups"
	| "killed"
	| "escaped"
	| "lost"
	| "gold"
	| "gear"
	| "entrance"
	| "deepen"
	| "floors"
	| "traps"
	| "rooms"
	| "monsters"
	| "empty";

/** Every drawing of the game. Asking is cheap: the pictures are ready once the art has loaded. */
export interface Art {
	/** A dug tile; the place picks among a few variants, so the ground does not repeat. */
	floor(x: number, y: number): Picture;
	/**
	 * A block of rock. `tall` stands behind a dug tile, `low` is cut so it never hides what is behind it, and
	 * `buried` touches no dug tile and shows only its dark top.
	 */
	rock(x: number, y: number, height: "tall" | "low" | "buried"): Picture;
	/** A piece on its tile. A trap that just went off or is rearming, and an empty chest, look so. */
	piece(id: PieceId, state: "ready" | "spent"): Picture;
	/** The core, by how full it is from 0 to 1. */
	core(fullness: number, frame: number): Picture;
	entrance(): Picture;
	/**
	 * The stairs between two floors. `down` lies flat where the core was, so a figure is drawn over it; `up` is
	 * where people arrive on a lower floor and stands on the edge `x = 0`, as the entrance does.
	 */
	stairs(to: "down" | "up"): Picture;
	/** `frame` counts up by itself and wraps, so any whole number works. */
	figure(id: FigureId, pose: Pose, direction: Direction, frame: number): Picture;
	anima(id: ClassId, frame: number): Picture;
	belongings(kind: "gold" | "gear"): Picture;
	/** Flat and square, all of one size, to be enlarged by a whole number. */
	icon(id: IconId): Picture;
}

/** How many frames of a figure's pose are shown in a second. */
export const FRAMES_PER_SECOND: Record<Pose, number> = {
	stand: 2,
	walk: 10,
	attack: 12,
	hurt: 8,
	work: 6,
};
