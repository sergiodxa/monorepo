/**
 * The doors of a stratum, which shut a doorway in any of the four walls and sink into the floor to
 * open, and the seal over the one a boss guards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { TILE as UNITS } from "~/app/services/game/floor";

import type { Placement } from "../layout";
import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { flip } from "../sprite";

import type { Kit } from "./kit";
import type { StratumId } from "./stratum";

/** The moments of a door, from shut to almost open. Shut ones are solid. */
export const DOOR_FRAMES = 3;

/** The moments of the seal's light, from dim to bright. */
export const SEAL_FRAMES = 3;

/** The surface of a door at a pixel of its front, two tiles wide and two high. */
export type Leaf = (x: number, y: number) => string;

/** What the doors of a place are made of: their surface, and their light, middle and dark tones with their metal. */
export interface DoorLook {
	leaf: Leaf;
	/** Whether the surface is a small pattern that repeats, which a leaning door shows less of instead of squeezed. */
	repeats?: boolean;
	colors: Palette;
}

/** The boards and bands of each of the two leaves of a wooden door, by the distance from where they meet. */
const boards: Leaf = (x, y) => {
	let from = x < 32 ? 31 - x : x - 32;
	if (from === 0) return "0";
	let ring = Math.hypot(from - 8, y - 35);
	if (ring < 6.5 && ring > 3) return ring > 5.4 || ring < 3.9 ? "0" : "w";
	if (Math.abs(from - 8) < 3 && y > 25 && y < 31) return y === 26 ? "w" : "i";
	if ((y > 7 && y < 17) || (y > 45 && y < 55)) {
		let line = (y - 8) % 38;
		if (line === 0 || line === 8) return "0";
		if (from % 10 === 5 && line > 2 && line < 5) return "w";
		return line < 4 ? "i" : "k";
	}
	if (from < 4) return from === 3 ? "0" : "h";
	let across = (from - 4) % 9;
	if (across === 8) return "0";
	if (across === 0) return "h";
	return grain(x >> 1, y >> 3, 151) < 0.2 ? "d" : "m";
};

/** Roots that crossed over each other until nothing passes. */
const roots: Leaf = (x, y) => {
	let strands = [
		{ off: ((x + y * 0.8 + Math.sin(y / 7) * 3 + 64) % 16) - 8, over: ((y >> 4) + 1) % 2 === 0 },
		{ off: ((x - y * 0.7 + Math.sin(y / 9 + 2) * 3 + 128) % 18) - 9, over: (y >> 4) % 2 === 0 },
	];
	for (let { off } of strands.sort((one, other) => Number(other.over) - Number(one.over))) {
		if (Math.abs(off) > 4) continue;
		if (Math.abs(off) > 3) return "0";
		return band(
			off,
			[
				[-1.4, "h"],
				[1.4, "m"],
			],
			"d",
		);
	}
	return "0";
};

/** Two leaves of stone with a great wave carved across both. */
const waves: Leaf = (x, y) => {
	if (x === 31 || x === 32) return "0";
	let inset = Math.min(x, y - 2, 63 - x, 62 - y);
	if (inset < 1) return "h";
	if (inset < 4) return inset === 3 ? "k" : "m";
	let far = Math.hypot(x - 31.5, y - 32);
	let ring = Math.abs(far - 19);
	if (ring < 1) return "k";
	if (ring < 3) return "w";
	if (far < 18) {
		let turn = Math.atan2(y - 32, x - 31.5) + far * 0.22;
		return Math.sin(turn * 3) > 0 ? "i" : "k";
	}
	return grain(x >> 1, y >> 1, 152) < 0.08 ? "d" : "m";
};

/** Two riveted leaves of iron, held shut by a wheel of copper with the heat of the forge in its hub. */
const vault: Leaf = (x, y) => {
	let from = x < 32 ? 31 - x : x - 32;
	let [across, down] = [x - 31.5, y - 32];
	let far = Math.hypot(across, down);
	if (far < 4) return far < 2.6 ? "e" : "r";
	if (far < 5.5) return "0";
	let isLit = across + down < 0;
	if (far < 17.5 && far > 12) {
		if (far > 16.4 || far < 13) return "0";
		return isLit ? "c" : "m";
	}
	if (far < 12) {
		let off = Math.min(Math.abs(across + down), Math.abs(across - down)) / Math.SQRT2;
		if (off < 1.6) return isLit ? "c" : "m";
		if (off < 2.7) return "0";
	}
	if (from === 0) return "0";
	let edge = Math.min(from - 1, 31 - from, y - 1, 62 - y);
	if (edge < 0) return "0";
	if (edge < 7) {
		if (edge === 6) return "0";
		let [alongX, alongY] = [Math.abs(from - 16) % 11, Math.abs(y - 32) % 12];
		let isRivet = Math.min(y - 1, 62 - y) < 7 ? alongX < 2 : alongY < 2;
		if (isRivet && (edge === 2 || edge === 3)) return edge === 2 ? "w" : "0";
		return edge === 0 ? "h" : "i";
	}
	if (edge === 7) return "h";
	return grain(x >> 1, y >> 1, 153) < 0.08 ? "i" : "k";
};

/** A block of ice with a star of frost in the middle. */
const frost: Leaf = (x, y) => {
	let [across, down] = [x - 31.5, y - 32];
	let far = Math.hypot(across, down);
	let turn = Math.atan2(down, across);
	let arm = Math.abs(Math.sin(turn * 3)) * far;
	if (far < 25 && arm < 1.4) return "w";
	if (far < 22 && Math.abs((far % 7) - 3) < 1 && arm < 5) return "h";
	let facet = (x * 0.7 + y + 40) % 23;
	if (facet < 1.4) return "h";
	if (Math.min(x, y, 63 - x, 63 - y) < 2) return "h";
	return facet < 11 ? "m" : "d";
};

const LEAVES: Readonly<Record<StratumId, Leaf>> = {
	caves: boards,
	forest: roots,
	ruins: waves,
	forge: vault,
	frozen: frost,
};

/** The colors of each door: its light, middle and dark tones, its metal and its brightest point. */
const COLORS: Readonly<Record<StratumId, Palette>> = {
	caves: {
		0: "#14111d",
		h: "#b07c50",
		m: "#8a5c3c",
		d: "#64402f",
		i: "#9aa0b8",
		k: "#5c6078",
		w: "#e0e4f0",
	},
	forest: { 0: "#0c1213", h: "#c89868", m: "#946a4a", d: "#5c4034" },
	ruins: {
		0: "#14111d",
		h: "#fff2d0",
		m: "#b8a07c",
		d: "#8a7258",
		i: "#4c98a0",
		k: "#2c5c68",
		w: "#e8c068",
	},
	forge: {
		0: "#120e14",
		h: "#8c8896",
		c: "#eebc74",
		m: "#be7e4c",
		i: "#646070",
		k: "#45424f",
		w: "#c4c0cc",
		e: "#ffb040",
		r: "#d0502c",
	},
	frozen: { 0: "#10162c", h: "#d0f0ff", m: "#7cb0e0", d: "#5488c4", w: "#ffffff" },
};

/** The front of a door that is some pixels into the floor, with the slot it goes down through. */
function drawFront(leaf: Leaf, sunk: number): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => {
		if (y > 60) return y === 61 ? "0" : "s";
		if (y < sunk) return null;
		if (y === sunk || x === 0 || x === 63) return "0";
		return leaf(x, y - sunk);
	});
}

/**
 * A door in the wall to the right: its whole front lying outward, from its foot at the floor to its top, at half
 * the height since it leans away. It is a tile wide and two high.
 */
function drawLeaning({ leaf, repeats = false }: DoorLook, sunk: number): Sketch {
	let top = TILE - 1 - sunk;
	return new Sketch(TILE * 2, TILE).each((x, y) => {
		if (x > top) return null;
		if (x < 2) return x === 0 ? "s" : "0";
		if (x === top || y === 0 || y === TILE * 2 - 1) return "0";
		if (x === top - 1) return "h";
		return leaf(y, Math.max(0, (top - 1 - x) * (repeats ? 1 : 2)));
	});
}

/** How far a post of a doorway goes along the wall, at most. */
const POST = 16;

/** The post of a doorway of the far wall, without the wall beside it, as lines from its foot to its top. */
function postOf(tiles: TileSet): (string | null)[][] {
	let [post, wall] = ["jamb-w", "face-0"].map((name) =>
		["upper", "lower"].flatMap((half) => tiles[`${name}-${half}`] ?? []),
	) as [string[], string[]];
	return post
		.map((row, y) => {
			let keys = Array.from(row.slice(0, POST));
			let end = Math.max(-1, ...keys.map((key, x) => (key === wall[y]?.[x] ? -1 : x)));
			return keys.map((key, x) => (x > end ? null : key));
		})
		.reverse();
}

/**
 * The posts on both ends of the doorways that are not in the far wall, made from the ones of that wall leaning
 * outward, so every place frames its ways out with its own stone.
 */
export function drawFrames(tiles: TileSet): TileSet {
	let post = postOf(tiles);
	let right = new Sketch(TILE * 4, TILE).each((x, y) => {
		let along = y < TILE ? TILE - 1 - y : y - TILE * 3;
		return along < 0 || along >= POST ? null : (post[x * 2]?.[along] ?? null);
	});
	let grid = right.grid();
	let down = new Sketch(TILE, TILE * 4).each((x, y) => grid[x]![y]!);
	return {
		...right.cut("frame-right"),
		...new Sketch(TILE * 4, TILE).stamp(flip(grid), 0, 0).cut("frame-left"),
		...down.cut("frame-down"),
	};
}

/** The seal: chains from the corners to a crystal that holds them. */
function drawSeal(width: number, height: number, moment: number): Sketch {
	let [cx, cy] = [(width - 1) / 2, (height - 1) / 2];
	let sketch = new Sketch(height, width);
	sketch.each((x, y) => {
		for (let side of [1, -1]) {
			let [across, down] = [x - cx, (y - cy) * side];
			let along = (across * width + down * height) / Math.hypot(width, height);
			let off = (across * height - down * width) / Math.hypot(width, height);
			if (Math.abs(off) > 3) continue;
			let isLink = ((along % 8) + 8) % 8 < 5;
			if (isLink) {
				if (Math.abs(off) > 2) return "o";
				if (Math.abs(off) < 0.8 && ((along % 8) + 8) % 8 > 1) return "o";
				return off < 0 ? "c" : "C";
			}
			if (Math.abs(off) < 1) return "C";
		}
		return null;
	});
	let half = Math.min(width, height) * 0.24;
	return sketch.each((x, y) => {
		let [across, down] = [Math.abs(x - cx) * 1.35, Math.abs(y - cy)];
		let far = across + down;
		if (far > half * 1.6 + 1.6) return null;
		if (far > half * 1.6) return "o";
		if (far > half * 1.6 - 1.6) return moment === 2 ? "1" : "2";
		if (x < cx && y < cy) return moment === 0 ? "2" : "1";
		return x < cx || y < cy || moment === 2 ? "2" : "3";
	});
}

const SEAL_COLORS: Palette = {
	o: "#14101e",
	c: "#c8ccdc",
	C: "#74788e",
	1: "#fff4ff",
	2: "#f08cff",
	3: "#9038c8",
};

/** The doors of a stratum. */
export function doorOf(id: StratumId): DoorLook {
	return { leaf: LEAVES[id], colors: COLORS[id] };
}

/** Draws some doors in every wall and at every moment. */
export function drawDoors(look: DoorLook): Kit {
	let { colors, leaf } = look;
	let tiles: Record<string, Grid> = {};
	for (let frame = 0; frame < DOOR_FRAMES; frame++) {
		Object.assign(tiles, drawFront(leaf, frame * 21).cut(`door-up-${frame}`));
		let edge = drawLeaning(look, frame * 10);
		let far = new Sketch(TILE * 2, TILE).stamp(flip(edge.grid()), 0, 0);
		Object.assign(tiles, edge.cut(`door-right-${frame}`), far.cut(`door-left-${frame}`));
		let grid = edge.grid();
		let lying = new Sketch(TILE, TILE * 2).each((x, y) => grid[x]![y]!);
		Object.assign(tiles, lying.cut(`door-down-${frame}`));
	}
	return { tiles, palette: { ...colors, s: "#0a08187a" } };
}

/** Draws the seal for the doors of every wall. It covers a shut door. */
export function drawSeals(): Kit {
	let tiles: Record<string, Grid> = {};
	for (let moment = 0; moment < SEAL_FRAMES; moment++) {
		Object.assign(tiles, drawSeal(TILE * 2, 60, moment).cut(`seal-up-${moment}`));
		Object.assign(tiles, drawSeal(26, TILE * 2, moment).cut(`seal-left-${moment}`));
		Object.assign(tiles, drawSeal(26, TILE * 2, moment).cut(`seal-right-${moment}`));
		Object.assign(tiles, drawSeal(TILE * 2, 26, moment).cut(`seal-down-${moment}`));
	}
	return { tiles, palette: SEAL_COLORS };
}

/** The first column and row of a door in each wall, and its size, in tiles. */
export const DOOR_PLACES = {
	up: { column: 9, row: 1, columns: 2, rows: 2 },
	down: { column: 9, row: 11, columns: 2, rows: 1 },
	left: { column: 0, row: 6, columns: 1, rows: 2 },
	right: { column: 19, row: 6, columns: 1, rows: 2 },
} as const;

/** Where a door of a room of one screen is from its place. */
const UNMOVED: Vector = { x: 0, y: 0 };

/** Puts the posts of a doorway that is not in the far wall, whose own frame has them. */
export function layFrame(side: keyof typeof DOOR_PLACES, moved: Vector = UNMOVED): Placement[] {
	if (side === "up") return [];
	let { column, row } = DOOR_PLACES[side];
	return [0, 3].map((end) => {
		let [x, y] = side === "down" ? [end, 0] : [0, end];
		return {
			tile: `frame-${side}-${x}-${y}`,
			x: (column + x - (side === "down" ? 1 : 0)) * UNITS + moved.x,
			y: (row + y - (side === "down" ? 0 : 1)) * UNITS + moved.y,
		};
	});
}

/** Puts a door, or the seal over it, in a wall of a room of the dungeon, some pixels away from where one of a single screen has it. */
export function layDoor(
	kind: "door" | "seal",
	side: keyof typeof DOOR_PLACES,
	frame: number,
	moved: Vector = UNMOVED,
): Placement[] {
	let { column, columns, row, rows } = DOOR_PLACES[side];
	let places: Vector[] = Array.from({ length: columns * rows }, (_, index) => ({
		x: index % columns,
		y: Math.floor(index / columns),
	}));
	return places.map(({ x, y }) => ({
		tile: `${kind}-${side}-${frame}-${x}-${y}`,
		x: (column + x) * UNITS + moved.x,
		y: (row + y) * UNITS + moved.y,
	}));
}
