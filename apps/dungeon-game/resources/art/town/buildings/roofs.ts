/**
 * The roofs in every color: the slope toward the street, the gables with what is behind them, and a roof seen along
 * its ridge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";
import type { RoofColor } from "../palette";

import { Sketch, TILE, band, grain } from "../../sketch";
import { flip } from "../../sprite";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import type { WallKind } from "./surfaces";

import { drawGableWall } from "./gable-wall";
import { shingleAt, tint } from "./shingles";
import { WALL_KINDS, surfaceAt } from "./surfaces";

/** A piece of a roof that slopes toward the street: its ridge, its middle or its eaves. */
function drawSlope(level: "ridge" | "field" | "eaves", side: "w" | "m" | "e"): string[] {
	let sketch = new Sketch().each(shingleAt);
	if (level === "ridge") {
		sketch.fill(0, 0, TILE, 1, "0").fill(0, 1, TILE, 1, "1").fill(0, 2, TILE, 4, "2");
		sketch.fill(0, 6, TILE, 2, "4").fill(0, 8, TILE, 1, "5");
		for (let x of [7, 15, 23, 31]) sketch.fill(x, 1, 1, 7, "4");
	}
	if (level === "eaves") {
		sketch.fill(0, 25, TILE, 1, "5").fill(0, 26, TILE, 1, "E").fill(0, 27, TILE, 2, "F");
		sketch.fill(0, 29, TILE, 2, "H").fill(0, 31, TILE, 1, "0");
	}
	if (side !== "m") {
		sketch.fill(0, 0, 1, TILE, "0").fill(1, 0, 1, TILE, "1").fill(2, 0, 2, TILE, "2");
		sketch.fill(4, 0, 1, TILE, "4").fill(5, 0, 1, TILE, "5");
		if (level === "ridge") sketch.fill(0, 0, 5, 1, "0");
		if (level === "eaves") sketch.fill(0, 31, 5, 1, "0");
	}
	return side === "e" ? flip(sketch.tile()) : sketch.tile();
}

/** How high the line of a gable is over the bottom of its tile, by its column. */
const GABLE_LINES = {
	rise: (x: number) => x + 1,
	fall: (x: number) => TILE - x,
	peak: (x: number) => Math.min(x + 1, TILE - x),
} as const;

/** A piece of the sloping line of a gable. */
export type GableLine = keyof typeof GABLE_LINES;

/**
 * The wall under a gable, with the edge of its roof over it and the roof going back behind. In timber,
 * the posts end against that edge, cut at its angle, and the lowest piece has the beam of the front.
 */
function drawGable(line: GableLine, kind: WallKind, isLowest = false): string[] {
	let wall = drawGableWall(isLowest);
	return new Sketch()
		.each((x, y) => {
			let above = y - (TILE - GABLE_LINES[line](x));
			let isLeft = line === "rise" || (line === "peak" && x < TILE / 2);
			if (above >= 11) return kind === "timber" ? wall[y]![x]! : surfaceAt(kind, x, y);
			if (above >= 9) return kind === "timber" ? "D" : "X";
			if (above >= 8) return "0";
			if (above >= 0) return edgeAt(above, isLeft);
			return sideAt(x, y, isLeft);
		})
		.tile();
}

/** The part of a gable's edge that hangs over the tile below its line, with nothing around it. */
function drawLip(line: GableLine): string[] {
	return new Sketch()
		.each((x, y) => {
			let above = y + GABLE_LINES[line](x);
			let isLeft = line === "rise" || (line === "peak" && x < TILE / 2);
			if (above >= 11) return null;
			if (above >= 9) return "_";
			return above >= 8 ? "0" : edgeAt(above, isLeft);
		})
		.tile();
}

/** The edge of a roof over a gable, by the pixels under its line: tiles first, then their board. */
function edgeAt(above: number, isLeft: boolean): string {
	if (above < 1) return "5";
	if (above >= 6) return isLeft ? "F" : "G";
	if (above >= 5) return "H";
	let tones = isLeft ? ["1", "2", "3"] : ["2", "3", "4"];
	return tones[Math.min(2, above >> 1)]!;
}

/** The tiles of a roof seen along its ridge: lit on the left slope, in the shade on the right. */
function sideAt(x: number, y: number, isLeft: boolean): string {
	let along = isLeft ? x : TILE - 1 - x;
	let row = Math.floor(along / 8);
	let line = 7 - (along % 8);
	let across = (y + (row % 2) * 4) % 8;
	if (line === 0) return isLeft ? "4" : "5";
	if (across === 7) return isLeft ? "4" : "5";
	if (line === 6 && isLeft) return "2";
	let tile = grain(Math.floor((y + (row % 2) * 4) / 8) % 4, row, 82);
	return band(tile, isLeft ? [[0.2, "2"]] : [[0.2, "3"]], isLeft ? "3" : "4");
}

/** The far end of a roof seen along its ridge, whose line repeats the one of its gable. */
function drawBack(line: GableLine): string[] {
	return new Sketch()
		.each((x, y) => {
			let above = y - (TILE - GABLE_LINES[line](x));
			let isLeft = line === "rise" || (line === "peak" && x < TILE / 2);
			if (above < 0) return null;
			if (above < 1) return "0";
			if (above < 3) return isLeft ? "1" : "2";
			return above < 4 ? "4" : sideAt(x, y, isLeft);
		})
		.tile();
}

/** The straight edge of a roof seen along its ridge, over the side of the house. */
function drawRidgeSide(isLeft: boolean): string[] {
	return new Sketch().each((x, y) => sideAt(x, y, isLeft)).tile();
}

/** The pieces of a roof of a color, by their place on it. */
function drawRoof(color: RoofColor): Record<string, Grid> {
	let tiles: Record<string, Grid> = {};
	for (let level of ["ridge", "field", "eaves"] as const) {
		for (let side of ["w", "m", "e"] as const) {
			tiles[`roof-${color}-${level}-${side}`] = tint(drawSlope(level, side), color);
		}
	}
	tiles[`roof-${color}-left`] = tint(drawRidgeSide(true), color);
	let both = new Sketch().each((x, y) => sideAt(x, y, x < TILE / 2)).tile();
	tiles[`roof-${color}-both`] = tint(both, color);
	tiles[`roof-${color}-right`] = tint(drawRidgeSide(false), color);
	for (let line of Object.keys(GABLE_LINES) as GableLine[]) {
		tiles[`lip-${color}-${line}`] = tint(drawLip(line), color);
		tiles[`back-${color}-${line}`] = tint(drawBack(line), color);
		for (let kind of WALL_KINDS) {
			tiles[`gable-${color}-${kind}-${line}`] = tint(drawGable(line, kind), color);
		}
		tiles[`gable-low-${color}-${line}`] = tint(drawGable(line, "timber", true), color);
	}
	return tiles;
}

/** The pieces of the roofs of each color. */
export const ROOF_PIECES: Readonly<Record<RoofColor, Family>> = {
	red: familyOf(drawRoof("red"), TOWN_PALETTE),
	blue: familyOf(drawRoof("blue"), TOWN_PALETTE),
	green: familyOf(drawRoof("green"), TOWN_PALETTE),
	slate: familyOf(drawRoof("slate"), TOWN_PALETTE),
};
