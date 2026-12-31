/**
 * The front walls of the buildings, in every material, cut so a front can be as wide and as high as it needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { flip } from "../../sprite";
import { familyOf } from "../../tileset";
import { ashlarAt } from "../ground/surfaces";
import { TOWN_PALETTE } from "../palette";

import type { WallKind } from "./surfaces";

import { WALL_KINDS, drawBeam, surfaceAt } from "./surfaces";

/** Where a piece of wall is: under the eaves, in the middle or on the ground. */
type Level = "top" | "middle" | "base";

/** What the keys of each material turn into in the shade of the eaves. */
const SHADED: Readonly<Record<WallKind, Readonly<Record<string, string>>>> = {
	timber: { A: "C", B: "C", C: "D" },
	stone: { U: "W", V: "X", W: "X", X: "Y", Y: "T" },
	white: { R: "C", A: "C", B: "D", C: "D", D: "X" },
};

/** The light, middle, dark and joint keys of the corner stones of each material. */
const QUOINS = { stone: ["U", "V", "X", "Y"], white: ["U", "V", "W", "Y"] } as const;

/** The posts between two tiles of a timber wall: half of one on each side. */
export function drawPosts(sketch: Sketch): Sketch {
	sketch.fill(0, 0, 1, TILE, "F").fill(1, 0, 1, TILE, "H");
	return sketch.fill(30, 0, 1, TILE, "E").fill(31, 0, 1, TILE, "F");
}

/** The long and short stones that close a corner, or null past them. */
function quoinAt(kind: "stone" | "white", x: number, y: number): string | null {
	let [light, middle, dark, joint] = QUOINS[kind];
	let end = Math.floor(y / 8) % 2 === 0 ? 11 : 8;
	let line = y % 8;
	if (x < 3 || x > end) return null;
	if (line === 7 || x === end) return joint;
	if (line === 0 || x === 3) return light;
	return line === 6 || x === end - 1 ? dark : middle;
}

/** A piece of a front wall. The ends leave the eaves a little further out than the wall. */
function drawWall(kind: WallKind, level: Level, side: "w" | "m" | "e"): string[] {
	let sketch = new Sketch().each((x, y) => surfaceAt(kind, x, y));
	if (kind === "timber") {
		if (level === "top") drawBeam(sketch, 0, 28, TILE, 4);
		if (level === "middle") drawBeam(sketch, 0, 28, TILE, 4);
		drawPosts(sketch);
	}
	if (level === "base") {
		sketch.each((x, y) => (y < 22 ? null : ashlarAt(x + 4, y + 2)));
		sketch
			.fill(0, 21, TILE, 1, kind === "timber" ? "H" : "Y")
			.fill(0, 22, TILE, 1, "U")
			.fill(0, 31, TILE, 1, "0");
	}
	if (side !== "m") {
		if (kind === "timber") drawBeam(sketch, 3, 0, 5, level === "base" ? 22 : TILE);
		else sketch.each((x, y) => quoinAt(kind, x, y));
	}
	if (level === "top") {
		let lit = sketch.tile();
		sketch.each((x, y) => (y < 9 ? (SHADED[kind][lit[y]![x]!] ?? null) : null));
		if (kind === "timber") {
			sketch.fill(0, 0, TILE, 7, "F").fill(0, 0, TILE, 3, "G");
			sketch.fill(0, 6, TILE, 1, "H").fill(0, 7, TILE, 1, "D");
		}
	}
	if (side !== "m") {
		sketch.fill(2, 0, 1, TILE, "0").fill(0, 0, 2, TILE, " ");
	}
	let grid = sketch.tile().map((row) => row.replaceAll(" ", "."));
	return side === "e" ? flip(grid) : grid;
}

/** The front walls of every material. */
export function drawWalls(): Record<string, Grid> {
	let tiles: Record<string, Grid> = {};
	for (let kind of WALL_KINDS) {
		tiles[`wall-${kind}-fill`] = new Sketch().each((x, y) => surfaceAt(kind, x, y)).tile();
		for (let level of ["top", "middle", "base"] as const) {
			for (let side of ["w", "m", "e"] as const) {
				tiles[`wall-${kind}-${level}-${side}`] = drawWall(kind, level, side);
			}
		}
	}
	return tiles;
}

/** The walls by their material, their height on the front and their side. */
export const FRONT_WALLS: Family = familyOf(drawWalls(), TOWN_PALETTE);
