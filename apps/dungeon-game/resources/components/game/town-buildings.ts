/**
 * The pieces every building of the town is put together from, as 32 by 32 tiles: walls, roofs in several
 * colors, gables, doors, windows, chimneys and what tells one trade from another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "./sprite";
import type { TileSet } from "./tiles";
import type { RoofColor } from "./town-palette";

import { band, grain, Sketch, TILE } from "./sketch";
import { flip } from "./sprite";
import { carveForge } from "./town-forge";
import { ashlarAt } from "./town-ground";
import { ROOFS } from "./town-palette";

/** What the front of a building is made of. */
export type WallKind = "timber" | "stone" | "white";

const WALL_KINDS: ReadonlyArray<WallKind> = ["timber", "stone", "white"];

/** Lighter stone for the church, from the keys of the plain one. */
const WHITEN: Readonly<Record<string, string>> = { U: "R", V: "A", W: "B", X: "C", Y: "D" };

/** A wall's surface at a pixel, without its frame. */
function surfaceAt(kind: WallKind, x: number, y: number): string {
	if (kind === "stone") return ashlarAt(x, y);
	if (kind === "white") return WHITEN[ashlarAt(x, y)]!;
	return band(
		grain(x >> 1, y, 71),
		[
			[0.05, "A"],
			[0.1, "C"],
		],
		"B",
	);
}

/** Where a piece of wall is: under the eaves, in the middle or on the ground. */
type Level = "top" | "middle" | "base";

/** A beam, lit on its upper left side. */
function drawBeam(sketch: Sketch, x: number, y: number, width: number, height: number): Sketch {
	sketch.fill(x, y, width, height, "F");
	if (width > height)
		return sketch.fill(x, y, width, 1, "E").fill(x, y + height - 1, width, 1, "H");
	return sketch.fill(x, y, 1, height, "E").fill(x + width - 1, y, 1, height, "H");
}

/** What the keys of each material turn into in the shade of the eaves. */
const SHADED: Readonly<Record<WallKind, Readonly<Record<string, string>>>> = {
	timber: { A: "C", B: "C", C: "D" },
	stone: { U: "W", V: "X", W: "X", X: "Y", Y: "T" },
	white: { R: "C", A: "C", B: "D", C: "D", D: "X" },
};

/** The light, middle, dark and joint keys of the corner stones of each material. */
const QUOINS = { stone: ["U", "V", "X", "Y"], white: ["U", "V", "W", "Y"] } as const;

/** The posts between two tiles of a timber wall: half of one on each side. */
function drawPosts(sketch: Sketch): Sketch {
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

/** A piece of the wall inside of a timber gable. The lowest one ends in the beam that crosses the front. */
function drawGableWall(isLowest: boolean): string[] {
	let sketch = drawPosts(new Sketch().each((x, y) => surfaceAt("timber", x, y)));
	return (isLowest ? drawBeam(sketch, 0, 27, TILE, 5) : sketch).tile();
}

/** A diagonal brace, from the outer post of a gable to the foot of the one further in. */
function drawBrace(): string[] {
	return new Sketch()
		.each((x, y) => {
			let off = x - y;
			if (off < 0 || off > 5 || y > 26 || x < 2 || x > 29) return null;
			return band(
				off,
				[
					[1, "H"],
					[4, "F"],
				],
				"E",
			);
		})
		.tile();
}

/** Rows of rounded roof tiles, each row over the joints of the one below; keys go from 1 to 5. */
function shingleAt(x: number, y: number): string {
	let row = Math.floor(y / 8);
	let along = (x + (row % 2) * 4) % 8;
	let line = y % 8;
	let tile = grain(Math.floor((x + (row % 2) * 4) / 8) % 4, row % 4, 81);
	if (line === 0) return "5";
	if (line === 1) return "4";
	if (line === 7) return along === 0 || along === 7 ? "5" : "3";
	if (along === 7) return "4";
	if (line === 6 || along === 0) return "2";
	if (line === 5 && along < 4) return "1";
	return band(
		tile,
		[
			[0.18, "4"],
			[0.8, "3"],
		],
		"2",
	);
}

/** Writes the generic keys of a roof with the ones of a color. */
function tint(grid: Grid, color: RoofColor): string[] {
	let ramp = Array.from(ROOFS[color]);
	return grid.map((row) => row.replace(/[1-5]/g, (key) => ramp[Number(key) - 1]!));
}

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

/** Every roof piece in every color. */
function drawRoofs(): Record<string, Grid> {
	let tiles: Record<string, Grid> = {};
	for (let color of Object.keys(ROOFS) as RoofColor[]) {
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
		Object.assign(tiles, tintAll(drawDormer().cut(`dormer-${color}`), color));
		Object.assign(tiles, tintAll(drawSpire().cut(`spire-${color}`), color));
	}
	return tiles;
}

/** Writes a color of roof in a group of tiles. */
function tintAll(tiles: TileSet, color: RoofColor): Record<string, Grid> {
	return Object.fromEntries(Object.entries(tiles).map(([name, grid]) => [name, tint(grid, color)]));
}

/** A small window that comes out of a roof, two tiles by two. */
function drawDormer(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch.each((x, y) => {
		let far = Math.abs(x - 31.5);
		let above = y - (12 + far);
		if (far < 17 && above >= 9 && y < 54) return far > 16 ? "0" : surfaceAt("timber", x, y);
		if (far > 23 || above < 0) return null;
		if (above < 1 || (above >= 8 && above < 9)) return "0";
		if (above < 8)
			return band(
				above,
				[
					[3, x < 32 ? "1" : "2"],
					[6, x < 32 ? "2" : "3"],
				],
				x < 32 ? "3" : "4",
			);
		return null;
	});
	sketch.fill(15, 53, 34, 1, "0").fill(16, 54, 34, 3, "_");
	drawPanes(sketch, 25, 32, 14, 15);
	return sketch;
}

/** A pointed roof over a tower two tiles wide, three high. */
function drawSpire(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	return sketch.each((x, y) => {
		let half = ((y - 6) / 84) * 32;
		let across = x - 31.5;
		if (y < 6) return Math.abs(across) < 2 ? "v" : null;
		if (y > 90)
			return Math.abs(across) < 31
				? band(
						y,
						[
							[92, "F"],
							[94, "H"],
						],
						"0",
					)
				: null;
		if (Math.abs(across) > half) return null;
		if (Math.abs(across) > half - 1.3) return "0";
		let share = (across + half) / (half * 2);
		if (Math.abs(share - 0.55) < 0.03) return "1";
		let key = shingleAt(x, y);
		if (share < 0.55) return key;
		return String(Math.min(5, Number(key) + 1));
	});
}

/** Panes of glass in a dark frame, with the sky on their upper corner. */
function drawPanes(sketch: Sketch, x: number, y: number, width: number, height: number): Sketch {
	sketch
		.fill(x - 3, y - 3, width + 6, height + 6, "0")
		.fill(x - 2, y - 2, width + 4, height + 4, "F");
	sketch.fill(x - 2, y - 2, width + 4, 1, "E").fill(x - 1, y - 1, width + 2, height + 2, "0");
	for (let row = 0; row < height; row++) {
		for (let column = 0; column < width; column++) {
			let paint = band(
				column + row,
				[
					[5, "N"],
					[11, "O"],
				],
				"P",
			);
			sketch.fill(x + column, y + row, 1, 1, paint);
		}
	}
	sketch
		.fill(x + (width >> 1) - 1, y, 2, height, "F")
		.fill(x, y + (height >> 1) - 1, width, 2, "F");
	return sketch
		.fill(x - 3, y + height + 2, width + 6, 1, "E")
		.fill(x - 3, y + height + 3, width + 6, 1, "G");
}

/** A window of a house, with shutters or with a box of flowers. */
function drawWindow(style: "plain" | "shutters" | "flowers"): string[] {
	let sketch = drawPanes(new Sketch(), 9, 6, 14, 14);
	if (style === "shutters") {
		for (let x of [1, 26]) {
			sketch.fill(x, 4, 5, 19, "0").fill(x + 1, 5, 3, 17, "θ");
			for (let y = 6; y < 21; y += 3) sketch.fill(x + 1, y, 3, 1, "η");
		}
	}
	if (style === "flowers") {
		sketch.fill(5, 22, 22, 7, "0").fill(6, 24, 20, 4, "F").fill(6, 24, 20, 1, "E");
		sketch.each((x, y) => {
			if (x < 6 || x > 25 || y < 19 || y > 23 || grain(x >> 1, y >> 1, 83) < 0.2) return null;
			return band(
				grain(x >> 1, y >> 1, 84),
				[
					[0.25, "Q"],
					[0.4, "u"],
					[0.7, "J"],
				],
				"K",
			);
		});
	}
	return sketch.tile();
}

/** A door of planks, one tile wide and two high. */
function drawDoor(lintel: "timber" | "stone"): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	let frame = lintel === "stone" ? "UVX" : "EFG";
	sketch.fill(2, 13, 28, 49, "0").fill(3, 14, 26, 47, frame[1]!).fill(3, 14, 26, 1, frame[0]!);
	sketch.fill(3, 14, 1, 47, frame[0]!).fill(28, 14, 1, 47, frame[2]!).fill(6, 17, 20, 44, "0");
	for (let plank = 0; plank < 3; plank++) {
		let x = 7 + plank * 6;
		sketch
			.fill(x, 18, 6, 43, "F")
			.fill(x, 18, 1, 43, "E")
			.fill(x + 5, 18, 1, 43, "H");
	}
	for (let y of [24, 50]) sketch.fill(7, y, 14, 3, "8").fill(7, y, 14, 1, "7");
	sketch.fill(21, 38, 3, 4, "0").fill(21, 38, 2, 3, "u");
	sketch
		.fill(12, 28, 8, 7, "0")
		.fill(13, 29, 6, 5, "w")
		.fill(13, 29, 3, 3, "v")
		.fill(15, 28, 1, 7, "0");
	return sketch.fill(1, 60, 30, 3, "V").fill(1, 60, 30, 1, "U").fill(0, 63, TILE, 1, "0");
}

/** The way into a great building: two leaves under a stone arch, three tiles by three. */
function drawPortal(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	sketch.each((x, y) => {
		let far = Math.hypot(x - 47.5, Math.min(0, y - 48));
		if (far > 33) return null;
		if (far > 32) return "0";
		if (far > 23) {
			let along = y < 48 ? (Math.atan2(48 - y, x - 47.5) / Math.PI) * 9 : ((y - 48) / 10) % 1;
			if (along % 1 < 0.09) return "Y";
			return band(
				far,
				[
					[24.5, "X"],
					[30, y < 48 || x < 48 ? "U" : "V"],
				],
				"W",
			);
		}
		if (far > 22 || x === 47 || x === 48) return "0";
		let isBand = (y > 48 && y < 52) || (y > 78 && y < 82);
		if (isBand) return y === 49 || y === 79 ? "7" : "8";
		return band(
			(x + 2) % 6,
			[
				[1, "H"],
				[2, "E"],
			],
			"F",
		);
	});
	for (let x of [42, 50]) sketch.fill(x, 62, 4, 6, "0").fill(x + 1, 63, 2, 4, "u");
	sketch
		.fill(42, 13, 12, 12, "0")
		.fill(43, 14, 10, 10, "v")
		.fill(43, 14, 10, 2, "u")
		.fill(46, 17, 4, 4, "w");
	sketch.fill(12, 91, 72, 4, "V").fill(12, 91, 72, 1, "U").fill(12, 95, 72, 1, "0");
	return sketch;
}

/** The narrow colored window of the church in its frame of stone, one tile wide and two high. */
function drawStained(): Sketch {
	return new Sketch(TILE * 2, TILE).each((x, y) => {
		let far = Math.hypot(x - 15.5, Math.min(0, y - 17));
		let isSill = y > 53;
		if (far > (isSill ? 14 : 12) || y > 59) return null;
		if (far > (isSill ? 13 : 11) || y === 59) return "0";
		if (isSill)
			return band(
				y,
				[
					[55, "U"],
					[58, "V"],
				],
				"X",
			);
		if (far > 7.5 || y > 51) {
			let along = y < 17 ? (Math.atan2(17 - y, x - 15.5) / Math.PI) * 5 : ((y - 17) / 9) % 1;
			if ((along + 1) % 1 < 0.12) return "Y";
			if (far < 8.6) return "X";
			return x < 16 ? "U" : "V";
		}
		if (far > 6.5 || y === 51) return "0";
		let lead = (x + y) % 8 === 0 || (x - y + 64) % 8 === 0;
		if (lead) return "8";
		let cell = grain(Math.floor((x + y) / 8), Math.floor((x - y + 64) / 8), 85);
		let isLit = (x + y) % 8 < 4;
		if (cell < 0.28) return isLit ? "2" : "3";
		if (cell < 0.52) return isLit ? "u" : "v";
		return cell < 0.76 ? "β" : "γ";
	});
}

/** The round window over the way into the church. */
function drawRose(): string[] {
	return new Sketch()
		.each((x, y) => {
			let [across, down] = [x - 15.5, y - 15.5];
			let far = Math.hypot(across, down);
			if (far > 15) return null;
			if (far > 14 || (far > 11 && far <= 12)) return "0";
			if (far > 12) return across + down < 0 ? "R" : "C";
			if (far < 3) return "u";
			let petal = Math.floor((((Math.atan2(down, across) / Math.PI + 1) * 8 + 0.5) % 8) * 2) / 2;
			if (far < 4 || ((petal * 2) % 2 === 1 && far > 9)) return "0";
			return Math.floor(petal) % 2 === 0 ? band(far, [[7, "β"]], "γ") : band(far, [[7, "2"]], "3");
		})
		.tile();
}

/** A brick chimney, one tile wide and two high. */
function drawChimney(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		if (x < 7 || x > 24 || y < 10 || y > 54) return null;
		if (x === 7 || x === 24 || y === 54) return "0";
		let row = Math.floor(y / 5);
		if (y % 5 === 4 || (x + (row % 2) * 4) % 8 === 7) return "5";
		return x > 19
			? "4"
			: band(grain(Math.floor((x + (row % 2) * 4) / 8), row, 86), [[0.35, "2"]], "3");
	});
	sketch
		.fill(5, 6, 22, 8, "0")
		.fill(6, 7, 20, 6, "W")
		.fill(6, 7, 20, 2, "U")
		.fill(6, 12, 20, 1, "X");
	return sketch.fill(10, 8, 12, 2, "9");
}

/** A long banner of the Guild, one tile wide and two high: a sword on blue. */
function drawBanner(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		if (x < 6 || x > 25 || y < 6) return null;
		let end = 58 - Math.abs(x - 15.5) * 0.8;
		if (y > end + 1) return null;
		if (x === 6 || x === 25 || y > end) return "0";
		if (x < 9 || x > 22 || y > end - 3) return x < 16 ? "u" : "v";
		return band((x + 2) % 7, [[2, "δ"]], "γ");
	});
	sketch.fill(3, 4, 26, 4, "0").fill(4, 5, 24, 2, "v").fill(4, 5, 24, 1, "u");
	sketch.stamp(
		[
			"...00...",
			"..0gg0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"00000000",
			"0uuuuvv0",
			"00000000",
			"..0ww0..",
			"..0ww0..",
			"..0uv0..",
			"...00...",
		],
		12,
		20,
	);
	return sketch;
}

/** The emblem of each trade, drawn on its hanging sign. */
const EMBLEMS = {
	smith: [
		"............",
		"00000000000.",
		"0666666666o0",
		".0777777770.",
		"..00077000..",
		"....0770....",
		"....0770....",
		"..00777700..",
		"..07777770..",
		"..00000000..",
	],
	shop: [
		"....0000....",
		"....0ww0....",
		"....0NN0....",
		"...0N..N0...",
		"..0N3333N0..",
		".0N233333N0.",
		".0N223333N0.",
		".0N333333N0.",
		"..0N3333N0..",
		"...000000...",
	],
	home: [
		"............",
		".000....000.",
		"0QQ30..03330",
		"0Q3333333330",
		"0333333333.0",
		".03333333 0.",
		"..0333330...",
		"...03330....",
		"....030.....",
		".....0......",
	],
} as const;

/** A board hanging from an iron arm. */
function drawSign(trade: keyof typeof EMBLEMS): string[] {
	let sketch = new Sketch();
	sketch.fill(3, 2, 26, 3, "0").fill(4, 3, 24, 1, "7").fill(8, 5, 1, 4, "0").fill(23, 5, 1, 4, "0");
	sketch
		.fill(5, 8, 22, 19, "0")
		.fill(6, 9, 20, 17, "E")
		.fill(7, 10, 18, 15, "B")
		.fill(7, 10, 18, 1, "A");
	return sketch
		.stamp(
			EMBLEMS[trade].map((row) => row.replaceAll(" ", "0")),
			10,
			12,
		)
		.tile();
}

/** A striped awning over a shop's window, two tiles wide. */
function drawAwning(): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		if (x < 1 || x > 62 || y < 4 || y > 27) return null;
		let isRed = Math.floor((x + 1) / 8) % 2 === 0;
		let end = 24 + ((x + 1) % 8 > 0 && (x + 1) % 8 < 7 ? 3 : 0);
		if (y > end) return null;
		if (x === 1 || x === 62 || y === 4 || y === end) return "0";
		if (y > 18) return isRed ? "4" : "C";
		if (y === 18) return isRed ? "5" : "D";
		return y < 8 ? (isRed && "2") || "R" : (isRed && "3") || "A";
	});
}

/** The mouth of the forge, open to the street over its slab, two tiles by two. */
function drawForge(): Sketch {
	let sketch = carveForge(new Sketch(TILE * 2, TILE * 2), {
		middle: 31.5,
		spring: 31,
		foot: 53,
		radius: 22,
		ring: 7,
		depth: 13,
	});
	sketch.fill(1, 54, 62, 9, "0").fill(2, 54, 60, 4, "U").fill(2, 54, 60, 1, "R");
	sketch.fill(2, 58, 60, 4, "W").fill(2, 58, 60, 1, "V");
	for (let x of [16, 32, 47]) sketch.fill(x, 55, 1, 7, "Y");
	return sketch;
}

/** The shade a building leaves on the ground beside it. */
function drawShade(): string[] {
	return new Sketch().each((x, y) => (x < 9 - (y >> 4) ? "_" : null)).tile();
}

/** The ivy that climbs some walls. */
function drawIvy(): string[] {
	return new Sketch()
		.each((x, y) => {
			let reach = 10 + Math.sin(y / 5) * 4 + y / 5;
			if (x < 3 || x > reach || grain(x >> 1, y >> 1, 88) > 0.78) return null;
			return band(
				grain(x, y, 89),
				[
					[0.2, "I"],
					[0.5, "J"],
					[0.8, "K"],
				],
				"L",
			);
		})
		.tile();
}

/** The end of a roof seen along its ridge: a dark line on its outer side, whole or only at the edge. */
function drawRoofEnd(height: number): string[] {
	return new Sketch().fill(0, 0, 1, height, "0").tile();
}

/** The front walls of every material. */
function drawWalls(): Record<string, Grid> {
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

/** The pieces of the buildings. */
export const BUILDING_TILES: TileSet = {
	...drawWalls(),
	...drawRoofs(),
	"gable-wall-low": drawGableWall(true),
	"gable-wall-high": drawGableWall(false),
	"roof-end-w": drawRoofEnd(TILE),
	"roof-end-e": flip(drawRoofEnd(TILE)),
	"roof-end-low-w": drawRoofEnd(8),
	"roof-end-low-e": flip(drawRoofEnd(8)),
	"brace-w": drawBrace(),
	"brace-e": flip(drawBrace()),
	"window-plain": drawWindow("plain"),
	"window-shutters": drawWindow("shutters"),
	"window-flowers": drawWindow("flowers"),
	...drawDoor("timber").cut("door-timber"),
	...drawDoor("stone").cut("door-stone"),
	...drawPortal().cut("portal"),
	...drawStained().cut("stained"),
	rose: drawRose(),
	...drawChimney().cut("chimney"),
	...drawBanner().cut("banner"),
	"sign-smith": drawSign("smith"),
	"sign-shop": drawSign("shop"),
	"sign-home": drawSign("home"),
	...drawAwning().cut("awning"),
	...drawForge().cut("forge"),
	ivy: drawIvy(),
	"shade-e": drawShade(),
};
