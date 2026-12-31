/**
 * The rule that draws the walls of the caves and of a home: every edge and corner a room can show, where the far
 * wall turns, and the frame of a doorway.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { Sketch, TILE, grain } from "../sketch";

import type { Opening } from "./names";

import { cornerName, wallName } from "./names";

/** How wide the face of a side wall is, from the floor to its trim. */
const SIDE_FACE = 18;

/** How dark keys stand in for the lit ones on the wall nearest the viewer, whose face is in shadow. */
const DIMMED: Palette = { G: "H", H: "I", I: "J" };

/** The two tiles of something a wall high. */
export function pair(name: string, sketch: Sketch): Record<string, Grid> {
	return { [`${name}-upper`]: sketch.tile(0), [`${name}-lower`]: sketch.tile(1) };
}

/** What tells a stone wall from one of plaster and wood. */
export interface Skin {
	face: () => Sketch;
	side: (distance: number, along: number) => string;
	/** The keys of the trim, from the room outward. */
	trim: string;
	/**
	 * What goes on around an end of the wall that is open to the south, from the floor: how much of its face,
	 * and how much of that its trim shares, so one band runs under both.
	 */
	skirting: Readonly<{ face: number; trim: number }>;
}

/**
 * Where the far wall meets a side wall: the crease runs from the corner of the trim down to the
 * corner of the floor, so the room opens toward the viewer.
 */
export function drawTurn(skin: Skin, east: boolean): Sketch {
	let face = skin.face();
	let edge = TILE - SIDE_FACE;
	return face.each((x, y) => {
		let across = east ? TILE - 1 - x : x;
		let crease = Math.floor(edge + (SIDE_FACE * y) / (TILE * 2));
		if (across < edge) return skin.trim[edge - 1 - across] ?? "X";
		if (across === crease) return "0";
		if (across < crease) return skin.side(Math.min(SIDE_FACE - 1, TILE - 1 - across), y);
		return across === crease + 1 && y > 6 && y < 48 ? "D" : null;
	});
}

/** The frame of a doorway in the far wall, on the side it opens to. */
export function drawJamb(skin: Skin, east: boolean): Sketch {
	let column = (across: number, y: number) => {
		let isWide = (y > 2 && y < 15) || y > 48;
		if (across > (isWide ? 15 : 13)) return null;
		if (y === 2 || y === 15 || y === 48 || y === 63) return "0";
		if (isWide && across > 0 && across < 15) {
			if (y === 3 || y === 49) return "T";
			if (y === 14 || y === 62) return "V";
		}
		if (!isWide && y % 16 === 0) return across === 0 || across === 13 ? "0" : "V";
		if (!isWide && (y === 16 || y === 17)) return across === 0 || across === 13 ? "0" : "V";
		return (isWide ? "0TTTTUUUUUUUVVV0" : "0TTTUUUUUUVVV0")[across]!;
	};
	return skin.face().each((x, y) => column(east ? TILE - 1 - x : x, y));
}

/** One side or corner of a wall tile: how far a pixel is from the open, and how deep the face is. */
interface Rim {
	across: number;
	down: number;
	/** The depth of the face each way; a doorway has none, only the trim. */
	depth: readonly [across: number, down: number];
	dim: boolean;
}

/** The top of a wall from its open sides: the face nearest the floor, its trim, and stone past it. */
function drawWall(skin: Skin, rimsOf: (x: number, y: number) => Rim[]): string[] {
	return new Sketch()
		.each((x, y) => {
			let trim = Infinity;
			let face: { distance: number; along: number; dim: boolean } | null = null;
			let end = Infinity;
			for (let { across, depth, dim, down } of rimsOf(x, y)) {
				if (across < 0 && depth[1] === 0) end = down;
				let past = Math.max(across - depth[0], down - depth[1]);
				trim = Math.min(trim, past);
				let distance = Math.max(across, down);
				if (past >= 0 || (face !== null && face.distance <= distance)) continue;
				let isSide = across >= down;
				face = { distance, along: isSide ? y : x, dim: dim && !isSide };
			}
			if (face === null) return skin.trim[end < skin.skirting.trim ? end : trim] ?? "X";
			if (end < Math.min(skin.skirting.face, face.distance)) return skin.side(end, x);
			let key = skin.side(face.distance, face.along);
			return face.dim ? (DIMMED[key] ?? key) : key;
		})
		.tile();
}

/** Every edge and corner a wall can show, so any room finds its tile. */
export function drawWalls(skin: Skin): Record<string, Grid> {
	let walls: Record<string, Grid> = {};
	let last = TILE - 1;
	let depthOf = (opening: Opening) => (opening === 2 ? SIDE_FACE : 0);
	let openings: Opening[] = [0, 1, 2];
	for (let north of openings) {
		for (let east of openings) {
			for (let south of [0, 1] as const) {
				for (let west of openings) {
					let sides = [north, east, south, west] as const;
					if (sides.every((side) => side === 0)) continue;
					walls[wallName(sides)] = drawWall(skin, (x, y) => {
						let rims: Rim[] = [];
						if (north) rims.push({ across: -1, down: y, depth: [0, depthOf(north)], dim: true });
						if (east)
							rims.push({ across: last - x, down: -1, depth: [depthOf(east), 0], dim: false });
						if (south) rims.push({ across: -1, down: last - y, depth: [0, 0], dim: false });
						if (west) rims.push({ across: x, down: -1, depth: [depthOf(west), 0], dim: false });
						return rims;
					});
				}
			}
		}
	}
	for (let mask = 1; mask < 16; mask++) {
		let corners = [8, 4, 2, 1].map((bit) => (mask & bit) > 0) as [
			boolean,
			boolean,
			boolean,
			boolean,
		];
		walls[cornerName(corners)] = drawWall(skin, (x, y) => {
			let [ne, nw, se, sw] = corners;
			let rims: Rim[] = [];
			let far = [SIDE_FACE, SIDE_FACE] as const;
			let near = [SIDE_FACE, 0] as const;
			if (ne) rims.push({ across: last - x, down: y, depth: far, dim: true });
			if (nw) rims.push({ across: x, down: y, depth: far, dim: true });
			if (se) rims.push({ across: last - x, down: last - y, depth: near, dim: false });
			if (sw) rims.push({ across: x, down: last - y, depth: near, dim: false });
			return rims;
		});
	}
	return walls;
}

/** The stone past the walls, which goes on to the edges of the window. */
export const CAPS: TileSet = {
	"cap-0": new Sketch().each((x, y) => (grain(x, y, 40) > 0.994 ? "Y" : "X")).tile(),
	"cap-1": new Sketch()
		.fill(0, 0, TILE, TILE, "X")
		.stamp(["..YYYYYY....", ".Y......YY..", "ZZZ.....ZZZZ", "...ZZZZZ...."], 5, 8)
		.stamp([".YYY.", "ZZZZZ"], 21, 22)
		.tile(),
	"cap-2": new Sketch()
		.fill(0, 0, TILE, TILE, "X")
		.stamp([".....YYYY", "..YYY....", ".YZZZZZZZ", "ZZ......."], 11, 18)
		.stamp(["YY.", "ZZZ"], 6, 6)
		.tile(),
	"cap-3": new Sketch()
		.fill(0, 0, TILE, TILE, "X")
		.stamp(["Z......", "YZ.....", ".YZZ...", "...YZ..", "....YZ.", "....YZ.", ".....YZ"], 8, 11)
		.stamp(["YYY.", ".ZZZ"], 20, 6)
		.tile(),
};
