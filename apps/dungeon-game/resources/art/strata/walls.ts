/**
 * Builds the walls of a stratum from what they are made of: every edge and corner that a room can
 * show, where the far wall turns, and the frame of a doorway. The names are the ones a room asks for,
 * so any floor of the game takes the look of any stratum.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";
import type { Opening } from "../tiles";

import { Sketch, TILE } from "../sketch";
import { flip } from "../sprite";
import { cornerName, wallName } from "../tiles/names";

/** How wide the face of a side wall is, from the floor to its top. */
export const SIDE = 18;

/** What the walls of a stratum are made of. */
export interface Skin {
	/** The far wall, two tiles high. Its first and last columns are the same in every variant. */
	face: () => Sketch;
	/** The face of a side wall, by the pixels from the floor, under 18, and the place along it. */
	side: (distance: number, along: number) => string;
	/** The top edge of a wall, from the room outward; past it is the dark. */
	trim: (distance: number, along: number) => string | null;
	/** How far the top edge moves back and forth. It is 0 at both ends of a tile. */
	sway?: (along: number) => number;
	/** The keys that stand for the lit ones on the wall nearest the viewer, in shadow. */
	dimmed: Readonly<Record<string, string>>;
	/** The frame of a doorway by the pixels from the opening, or null past it. */
	jamb: (across: number, y: number) => string | null;
	/** What is past the walls. */
	beyond: string;
}

/** Names the two tiles of something a wall high. */
export function halves(name: string, sketch: Sketch): Record<string, Grid> {
	return { [`${name}-upper`]: sketch.tile(0), [`${name}-lower`]: sketch.tile(1) };
}

/** One open side or corner: how far a pixel is from it, and how deep the wall's face is each way. */
interface Rim {
	across: number;
	down: number;
	depth: readonly [across: number, down: number];
	isNear: boolean;
}

/** A tile of wall from its open sides: the face nearest the floor, its top edge and the dark. */
function drawWall(skin: Skin, rimsOf: (x: number, y: number) => Rim[]): Grid {
	return new Sketch()
		.each((x, y) => {
			let edge = { past: Infinity, along: 0 };
			let face: { distance: number; along: number; isNear: boolean } | null = null;
			for (let { across, depth, down, isNear } of rimsOf(x, y)) {
				let isSide = across >= down;
				let along = isSide ? y : x;
				let isCorner = across >= 0 && down >= 0;
				let past = isSide ? across - depth[0] : down - depth[1];
				if (isCorner) past = Math.max(across - depth[0], down - depth[1]);
				else if ((isSide ? depth[0] : depth[1]) > 0) past += skin.sway?.(along) ?? 0;
				if (past < edge.past) edge = { past, along };
				let distance = Math.max(across, down);
				if (past >= 0 || (face !== null && face.distance <= distance)) continue;
				face = { distance, along, isNear: isNear && !isSide };
			}
			if (face === null) return skin.trim(Math.floor(edge.past), edge.along) ?? skin.beyond;
			let key = skin.side(Math.min(SIDE - 1, face.distance), face.along);
			return face.isNear ? (skin.dimmed[key] ?? key) : key;
		})
		.tile();
}

/** Where the far wall meets a side wall, along a crease from its top down to the floor's corner. */
function drawTurn(skin: Skin): Sketch {
	let edge = TILE - SIDE;
	return skin.face().each((x, y) => {
		let crease = Math.floor(edge + (SIDE * y) / (TILE * 2));
		if (x < edge) return skin.trim(edge - 1 - x, y % TILE) ?? skin.beyond;
		if (x === crease) return "0";
		return x < crease ? skin.side(Math.min(SIDE - 1, TILE - 1 - x), y % TILE) : null;
	});
}

/** Every edge and corner a wall can show. */
export function drawWalls(skin: Skin): Record<string, Grid> {
	let tiles: Record<string, Grid> = {};
	let last = TILE - 1;
	let depthOf = (opening: Opening) => (opening === 2 ? SIDE : 0);
	let openings: Opening[] = [0, 1, 2];
	let combinations = openings.flatMap((north) =>
		openings.flatMap((east) =>
			([0, 1] as const).flatMap((south) =>
				openings.map((west) => [north, east, south, west] as const),
			),
		),
	);
	for (let sides of combinations) {
		let [north, east, south, west] = sides;
		if (sides.every((side) => side === 0)) continue;
		tiles[wallName(sides)] = drawWall(skin, (x, y) => {
			let rims: Rim[] = [];
			if (north) rims.push({ across: -1, down: y, depth: [0, depthOf(north)], isNear: true });
			if (east) rims.push({ across: last - x, down: -1, depth: [depthOf(east), 0], isNear: false });
			if (south) rims.push({ across: -1, down: last - y, depth: [0, 0], isNear: false });
			if (west) rims.push({ across: x, down: -1, depth: [depthOf(west), 0], isNear: false });
			return rims;
		});
	}
	for (let mask = 1; mask < 16; mask++) {
		let [ne, nw, se, sw] = [8, 4, 2, 1].map((bit) => (mask & bit) > 0) as [
			boolean,
			boolean,
			boolean,
			boolean,
		];
		tiles[cornerName([ne, nw, se, sw])] = drawWall(skin, (x, y) => {
			let rims: Rim[] = [];
			if (ne) rims.push({ across: last - x, down: y, depth: [SIDE, SIDE], isNear: true });
			if (nw) rims.push({ across: x, down: y, depth: [SIDE, SIDE], isNear: true });
			if (se) rims.push({ across: last - x, down: last - y, depth: [SIDE, 0], isNear: false });
			if (sw) rims.push({ across: x, down: last - y, depth: [SIDE, 0], isNear: false });
			return rims;
		});
	}
	let turn = drawTurn(skin);
	let jamb = skin.face().each(skin.jamb);
	for (let half of [0, 1]) {
		let name = half === 0 ? "upper" : "lower";
		tiles[`turn-w-${name}`] = turn.tile(half);
		tiles[`turn-e-${name}`] = flip(turn.tile(half));
		tiles[`jamb-w-${name}`] = jamb.tile(half);
		tiles[`jamb-e-${name}`] = flip(jamb.tile(half));
	}
	return tiles;
}
