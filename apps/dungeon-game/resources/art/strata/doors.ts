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
	colors: Palette;
}

/** Boards held by bands of iron. */
const boards: Leaf = (x, y) => {
	if ((y > 9 && y < 17) || (y > 43 && y < 51)) {
		let line = (y - 10) % 34;
		if (line === 0 || line === 6) return "0";
		if (x % 12 === 6 && line === 3) return "w";
		return line < 3 ? "i" : "k";
	}
	let across = x % 10;
	if (across === 9) return "0";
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

/** A shutter of iron slats with the heat of the other side between them. */
const shutter: Leaf = (x, y) => {
	let line = y % 10;
	let rail = Math.min(x, 63 - x);
	if (rail === 4) return "0";
	if (rail < 4) return line === 4 ? "w" : "m";
	if (line === 9) return Math.abs(x - 31.5) < 20 ? "e" : "r";
	if (line === 8) return "0";
	if (line === 0) return "w";
	if (line < 3) return "h";
	return line < 6 ? "i" : "k";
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
	forge: shutter,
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

/** A door in a side wall, seen from its edge: a tile wide and two high. */
function drawEdge(leaf: Leaf, sunk: number): Sketch {
	let top = 14;
	return new Sketch(TILE * 2, TILE).each((x, y) => {
		let across = x - 2;
		if (across < 0 || across > 20 - sunk) return null;
		if (across === 0 || across === 20 - sunk || y === 0 || y === 63) return "0";
		if (across > top - sunk) return across === top - sunk + 1 ? "0" : leaf(2, y);
		return leaf(Math.min(62, across * 3 + 2), y);
	});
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
export function drawDoors({ colors, leaf }: DoorLook): Kit {
	let tiles: Record<string, Grid> = {};
	for (let frame = 0; frame < DOOR_FRAMES; frame++) {
		Object.assign(tiles, drawFront(leaf, frame * 21).cut(`door-up-${frame}`));
		let edge = drawEdge(leaf, frame * 5);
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

/** Puts a door, or the seal over it, in a wall of a room of the dungeon. */
export function layDoor(
	kind: "door" | "seal",
	side: keyof typeof DOOR_PLACES,
	frame: number,
): Placement[] {
	let { column, columns, row, rows } = DOOR_PLACES[side];
	let places: Vector[] = Array.from({ length: columns * rows }, (_, index) => ({
		x: index % columns,
		y: Math.floor(index / columns),
	}));
	return places.map(({ x, y }) => ({
		tile: `${kind}-${side}-${frame}-${x}-${y}`,
		x: (column + x) * UNITS,
		y: (row + y) * UNITS,
	}));
}
