/**
 * Where a surface goes over another one: its rim along each side and around each corner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import type { TileSide } from "./sides";
import type { Surface } from "./surfaces";

import { CORNERS, SIDES } from "./sides";
import { cobbleAt, grassAt } from "./surfaces";

/** How deep a surface goes over the next one along an edge; both ends agree, so edges join. */
function depthAt(along: number): number {
	let turn = (along / TILE) * Math.PI * 2;
	return 5 + Math.round(Math.sin(turn + 0.6) * 1.3 + Math.sin(turn * 3 + 1.9) * 1.2);
}

/** How far a pixel is inside a surface that comes from some sides; below zero it is outside. */
type Reach = (x: number, y: number) => number;

/** What an edge shows by how far a pixel is outside of the surface and the side it is on. */
type Rim = (past: number, side: TileSide) => string | null;

/** Draws the part of a surface that goes over a tile, and what it leaves on its rim. */
function drawEdge(surface: Surface, rim: Rim, side: TileSide, reach: Reach): string[] {
	return new Sketch()
		.each((x, y) => {
			let inside = reach(x, y);
			return inside > 0 ? surface(x, y) : rim(-inside, side);
		})
		.tile();
}

/**
 * The twelve edges of a surface that goes over another one: along each side, around each corner where
 * two sides meet, and the point where it only touches a corner.
 */
export function edgesOf(name: string, surface: Surface, rim: Rim): Record<string, Grid> {
	let tiles: Record<string, Grid> = {};
	for (let [side, distance] of Object.entries(SIDES) as [TileSide, Reach][]) {
		let along = (x: number, y: number) => (side === "n" || side === "s" ? x : y);
		tiles[`${name}-${side}`] = drawEdge(
			surface,
			rim,
			side,
			(x, y) => depthAt(along(x, y)) - distance(x, y),
		);
	}
	for (let [first, second] of CORNERS) {
		let around: Reach = (x, y) => {
			let [across, down] = [SIDES[second](x, y), SIDES[first](x, y)];
			let sides = Math.max(depthAt(x) - down, depthAt(y) - across);
			if (across > 14 || down > 14) return sides;
			return Math.max(sides, Math.round(Math.hypot(14 - across, 14 - down) - 9));
		};
		let touch: Reach = (x, y) =>
			Math.round(6.5 - Math.hypot(SIDES[second](x, y), SIDES[first](x, y)));
		tiles[`${name}-${first}${second}`] = drawEdge(surface, rim, first, around);
		tiles[`${name}-dot-${first}${second}`] = drawEdge(surface, rim, first, touch);
	}
	return tiles;
}

/** The rim of grass: a dark line, and its shadow where the light comes from behind it. */
function grassRim(past: number, side: TileSide): string | null {
	if (past < 1) return "K";
	return past < 3 && (side === "n" || side === "w") ? "_" : null;
}

/** The rim of a paved street: the side of its last stones. */
function stoneRim(past: number, side: TileSide): string | null {
	if (past < 1) return "n";
	return past < 2 && side !== "s" ? "i" : null;
}

/** The bank of the water: earth under the grass, deeper on the far side, and foam below. */
function bankRim(past: number, side: TileSide): string | null {
	let deep = side === "n" ? 8 : 2;
	if (past < 1) return "K";
	if (past < deep) return past < 3 ? "h" : "i";
	if (past < deep + 1) return "t";
	return past < deep + 2 ? "p" : null;
}

/** The edges of the grass over a street and over the water, and of a street over the grass. */
export const EDGES: Family = familyOf(
	{
		...edgesOf("turf", grassAt, grassRim),
		...edgesOf("bank", grassAt, bankRim),
		...edgesOf("kerb", cobbleAt, stoneRim),
	},
	TOWN_PALETTE,
);
