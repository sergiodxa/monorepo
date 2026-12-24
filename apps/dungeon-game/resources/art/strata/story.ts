/**
 * What tells the story below without a word being said: a name carved in a wall, a note on the floor,
 * barricades that face down, crystal that beats slowly, and the great door of floor 75.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { outline } from "../town/props";

import type { Kit } from "./kit";

import { rekey } from "./texture";

/** How many moments the great door has: three while it is shut, by its light, and three as it opens. */
export const ABYSS_DOOR = { shut: 3, opening: 3, columns: 4, rows: 3 } as const;

/** The colors of the marks. The carved ones are clear, so they show over the stone of any stratum. */
const COLORS: Palette = {
	0: "#14101c",
	_: "#0a081877",
	x: "#0a0814b8",
	y: "#ffffff66",
	z: "#ffe6a8d8",
	p: "#f4e8c8",
	P: "#d0bc90",
	q: "#94805c",
	i: "#5c4a48",
	r: "#a83438",
	h: "#c08a58",
	w: "#946444",
	W: "#6c4632",
	k: "#4a2e28",
	n: "#b4b8c8",
	N: "#686c80",
	a: "#8c86a8",
	b: "#625c80",
	c: "#443e60",
	d: "#2c2644",
	e: "#1a1430",
	1: "#fff0ff",
	2: "#e07cff",
	3: "#8c34d0",
	4: "#4c1c80",
	v: "#0c0618",
	V: "#241040",
};

/** The strokes of a signature cut with a blade, too worn to tell whose it was. */
const NAME: Grid = [
	"x...x...x....x..x.x.....xx....x..",
	"x..x...x.x...x..x.x....x..x..x...",
	"x.x...x...x..xx.x.x.......x.x....",
	"xx....x......x.xx.xxx....x..xx...",
	"x.x...x...x..x..x.x.....x...x.x..",
	"x..x...x.x......x.x....x....x..x.",
	"x...x...x....x..x.xxxx.xxxx.x...x",
];

/** A name carved in the far wall, two tiles wide, with the marks of days counted under it. */
function drawCarving(isLit: boolean): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	let cut = (x: number, y: number) => {
		sketch.fill(x + 1, y + 1, 1, 1, "y").fill(x, y, 1, 1, isLit ? "z" : "x");
	};
	for (let [y, row] of NAME.entries()) {
		for (let [x, key] of Array.from(row).entries()) if (key === "x") cut(x + 15, y + 4);
	}
	for (let count = 0; count < 9; count++) {
		if (count % 5 === 4) {
			for (let step = 0; step < 15; step++) cut(16 + step, 25 - Math.floor(step / 2));
			continue;
		}
		let x = 18 + count * 3 + (count > 4 ? 6 : 0);
		for (let y = 17; y < 26 - (count % 2); y++) cut(x, y);
	}
	return sketch;
}

/** A sheet with writing on the floor, held by a stone, with a drop of blood on a corner. */
function drawNote(): Grid {
	let sketch = new Sketch();
	sketch.each((x, y) => {
		let [across, down] = [x - 16 + (y - 16) * 0.24, y - 16 - (x - 16) * 0.2];
		if (Math.abs(across) > 8.6 || Math.abs(down) > 10.4) return null;
		if (across > 5 && down < -7 && across - down > 13.6) return null;
		if (Math.abs(across) > 7.6 || Math.abs(down) > 9.4) return across > 7 || down > 9 ? "q" : "P";
		if (across > 3 && down > 5) return Math.hypot(across - 5, down - 7) < 2.4 ? "r" : "p";
		let line = Math.round(down + 8);
		let isLine = line % 3 === 0 && line > 0 && line < 15 && Math.abs(across) < 6;
		return isLine && grain(x >> 1, line, 221) < 0.8 ? "i" : "p";
	});
	outline(sketch);
	sketch.each((x, y) => {
		let far = Math.hypot((x - 9) / 4.4, (y - 7) / 3.6);
		if (far > 1.25) return null;
		if (far > 1) return "0";
		return x + y < 14 ? "n" : "N";
	});
	return sketch.each((x, y) => (y > 26 && y < 29 && x > 9 && x < 24 ? "_" : null)).tile();
}

/** One tile of a barricade, two high: beams tied together, and stakes that point down the floor. */
function drawBarricade(end: "w" | "m" | "e"): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	let [from, to] = [end === "w" ? 4 : 0, end === "e" ? TILE - 5 : TILE - 1];
	sketch.each((x, y) => (y > 55 && y < 62 && x >= from && x <= to ? "_" : null));
	let beam = (top: number, slope: number, salt: number) => {
		sketch.each((x, y) => {
			let line = y - top - Math.round(Math.sin((x / TILE) * Math.PI * 2) * slope);
			if (x < from || x > to || line < 0 || line > 8) return null;
			if (line === 0 || line === 8 || x === from - 1 || (end !== "m" && (x === from || x === to))) {
				if (line === 0 || line === 8 || (end === "w" && x === from)) return "0";
				if (end === "e" && x === to) return "0";
			}
			if (line === 1) return "h";
			if (line > 5) return "W";
			return grain(x >> 2, line, salt) < 0.2 ? "W" : "w";
		});
	};
	beam(18, 0, 222);
	beam(36, 0, 223);
	for (let [index, left] of [2, 12, 22].entries()) {
		if ((end === "w" && index === 0) || (end === "e" && index === 2)) continue;
		let [top, tip] = [8 + ((index * 5) % 7), 57 + ((index * 3) % 5)];
		sketch.each((x, y) => {
			let across = x - left;
			let half = y > tip - 9 ? Math.max(0, (tip - y) / 9) * 4 : 4;
			let off = Math.abs(across - 4);
			if (y < top || y > tip || off > half + 0.5) return null;
			if (off > half - 0.5 || y === top || y >= tip - 1) return "0";
			if (y < top + 4) return "h";
			if (y > tip - 9) return across < 4 ? "p" : "P";
			return band(
				across,
				[
					[2.5, "h"],
					[5, "w"],
				],
				"W",
			);
		});
		for (let y of [21, 24, 39, 42]) sketch.fill(left, y, 8, 1, "P").fill(left, y + 1, 8, 1, "q");
	}
	return sketch;
}

/** Whether the writing on the great door takes a pixel: each ring has a letter at every step around it. */
function isRune(turn: number, far: number, radius: number): boolean {
	let step = Math.floor(((turn + Math.PI) / (Math.PI * 2)) * 22);
	let within = (((turn + Math.PI) / (Math.PI * 2)) * 22) % 1;
	let line = Math.floor(far - radius);
	return (
		within > 0.2 &&
		within < 0.8 &&
		line >= 0 &&
		line < 5 &&
		grain(step * 7 + line, Math.floor(within * 4), 224) < 0.55
	);
}

/** The inside of the Abyss: a violet dark with far lights and a slow whirl. */
function abyssAt(x: number, y: number): string {
	let [across, down] = [x - 63.5, y - 54];
	let far = Math.hypot(across, down * 1.1);
	let whirl = Math.sin(Math.atan2(down, across) * 2 + far * 0.16);
	if (grain(x, y, 225) < 0.012) return "1";
	if (grain(x, y, 226) < 0.02) return "2";
	if (far < 9) return "2";
	if (far < 15) return whirl > 0 ? "2" : "3";
	if (whirl > 0.72) return far < 32 ? "3" : "4";
	return whirl > 0.2 ? "V" : "v";
}

/** The great door: a frame of dark stone and two leaves with rings of writing around a crystal eye. */
function drawAbyssDoor(light: number, open: number): Sketch {
	let [width, height] = [TILE * ABYSS_DOOR.columns, TILE * ABYSS_DOOR.rows];
	let gap = open * 21;
	return new Sketch(height, width).each((x, y) => {
		let across = Math.abs(x - 63.5);
		let arch = y < 48 ? Math.hypot(across, y - 48) : across;
		let isPast = arch > 63.5 || (y < 48 && arch > 48 + 14);
		if (isPast) return null;
		if (arch > 46) {
			if (arch > 61.5 || arch < 47.5) return "0";
			if (y > 88) return y === 89 ? "a" : band(y, [[93, "b"]], "c");
			let step = y < 48 ? Math.atan2(48 - y, x - 63.5) * 9 : y / 8;
			if (((step % 2) + 2) % 2 < 0.22) return "0";
			if (light > 0 && Math.abs(arch - 54) < 1.6 && ((step % 2) + 2) % 2 > 0.8)
				return light === 2 ? "2" : "3";
			return band(
				arch - 47 + (x > 63 ? 5 : 0),
				[
					[4, "a"],
					[11, "b"],
				],
				"c",
			);
		}
		if (y > 93) return "0";
		if (across < gap) return abyssAt(x, y);
		let from = across - gap;
		if (from < 1.2) return open > 0 ? "2" : "0";
		if (open > 0 && from < 2.4) return "3";
		let [cx, cy] = [across - gap, y - 54];
		let far = Math.hypot(cx, cy);
		if (far < 13) {
			if (far > 11.4) return "0";
			let eye = cx * 1.9 + Math.abs(cy);
			if (eye < 9.6) return light === 2 || eye < 4 ? "1" : "2";
			return light > 0 ? "3" : "4";
		}
		let turn = Math.atan2(cy, x < 64 ? -cx : cx);
		for (let radius of [17, 29]) {
			if (Math.abs(far - radius + 2) < 0.7 || Math.abs(far - radius - 7) < 0.7) return "0";
			if (far >= radius && isRune(turn, far, radius)) return ["4", "3", "2"][light]!;
		}
		if (arch > 43) return "d";
		if (y % 24 === 23) return "e";
		return grain(x >> 1, y >> 1, 227) < 0.12 ? "e" : band(far, [[27, "c"]], "d");
	});
}

/** The crystal of a stratum while it is awake, to draw over the still one as strongly as it beats. */
export function wakeVeins(tiles: TileSet): TileSet {
	return Object.fromEntries(
		Object.entries(tiles)
			.filter(([name]) => /^vein-\d+$/.test(name))
			.map(([name, grid]) => [
				`${name}-awake`,
				rekey(
					grid.map((row) => row.replace(/[^123]/g, ".")),
					{ 1: "1", 2: "1", 3: "2" },
				),
			]),
	);
}

/** How awake the crystal is, from 0 to 1, at a moment of a beat that lasts some seconds. */
export function beatOf(time: number, every: number): number {
	let phase = (((time % every) + every) % every) / every;
	let swell = Math.max(0, Math.sin(phase * Math.PI * 2));
	return swell * swell * (3 - 2 * swell);
}

/** Draws the marks of the story. */
export function drawStory(): Kit {
	let tiles: Record<string, Grid> = {
		...drawCarving(false).cut("carving"),
		...drawCarving(true).cut("carving-lit"),
		note: drawNote(),
	};
	for (let end of ["w", "m", "e"] as const) {
		let sketch = drawBarricade(end);
		tiles[`barricade-${end}-upper`] = sketch.tile(0);
		tiles[`barricade-${end}-lower`] = sketch.tile(1);
	}
	for (let light = 0; light < ABYSS_DOOR.shut; light++) {
		Object.assign(tiles, drawAbyssDoor(light, 0).cut(`abyss-door-shut-${light}`));
	}
	for (let step = 0; step < ABYSS_DOOR.opening; step++) {
		Object.assign(tiles, drawAbyssDoor(2, (step + 1) / 1.5).cut(`abyss-door-open-${step}`));
	}
	return { tiles, palette: COLORS };
}
