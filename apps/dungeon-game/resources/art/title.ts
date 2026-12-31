/**
 * The drawings of the title screen: the game's name in gold letters over a sword, and the night it is
 * set in, with the city far away and the mouth of the dungeon close by. The night goes on past the
 * screen as far as a window needs, and every pixel keeps its place whatever the window's size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Font } from "@sdxc/pixel-art/font";
import { createRandom } from "@sdxc/random";
import { Canvas, color } from "@sdxc/raster";

import { SCREEN } from "~/app/services/game/floor";

import type { Grid } from "./sprite";

import { runsOf } from "./paths";
import { grain } from "./sketch";
import { VEIN } from "./title/vein";

/** Where the things that move stand on the screen, in pixels from its top left corner. */
export const TITLE_SPOTS = {
	/** The feet of the character, on the path to the dungeon. */
	hero: { x: 231, y: 182 },
	/** The feet of the fires at both sides of the entrance. */
	fires: [
		{ x: 209, y: 161 },
		{ x: 297, y: 161 },
	],
	/** The middle of the light inside the entrance. */
	entrance: { x: 253, y: 140 },
} as const;

/** The row where the ground meets the sky. */
const HORIZON = 128;

/** The letters of the game's name. */
const LOGO_LETTERS: Readonly<Record<string, Grid>> = {
	D: [
		"########..",
		".##...###.",
		".##....##.",
		".##.....##",
		".##.....##",
		".##.....##",
		".##.....##",
		".##.....##",
		".##.....##",
		".##.....##",
		".##....##.",
		".##...###.",
		"########..",
	],
	U: [
		"####..####",
		".##....##.",
		".##....##.",
		".##....##.",
		".##....##.",
		".##....##.",
		".##....##.",
		".##....##.",
		".##....##.",
		".##....##.",
		".##....##.",
		"..##..##..",
		"...####...",
	],
	N: [
		"###...####",
		".###...##.",
		".###...##.",
		".####..##.",
		".####..##.",
		".##.##.##.",
		".##.##.##.",
		".##.##.##.",
		".##..####.",
		".##..####.",
		".##...###.",
		".##...###.",
		"####...##.",
	],
	G: [
		"..######.#",
		".##....###",
		"##......##",
		"##.......#",
		"##........",
		"##........",
		"##...#####",
		"##.....##.",
		"##.....##.",
		"##.....##.",
		"##.....##.",
		".##...###.",
		"..#####.#.",
	],
	E: [
		"##########",
		".##.....##",
		".##......#",
		".##.......",
		".##...#...",
		".##..##...",
		".######...",
		".##..##...",
		".##...#...",
		".##.......",
		".##......#",
		".##.....##",
		"##########",
	],
	O: [
		"...####...",
		".##....##.",
		".##....##.",
		"##......##",
		"##......##",
		"##......##",
		"##......##",
		"##......##",
		"##......##",
		"##......##",
		".##....##.",
		".##....##.",
		"...####...",
	],
	A: [
		"....##....",
		"....##....",
		"...####...",
		"...#.##...",
		"...#.##...",
		"..##..##..",
		"..#...##..",
		"..######..",
		".##....##.",
		".#.....##.",
		".#.....##.",
		"##......##",
		"####..####",
	],
	M: [
		"###....###",
		".##....##.",
		".###..###.",
		".###..###.",
		".########.",
		".#.####.#.",
		".#.####.#.",
		".#..##..#.",
		".#..##..#.",
		".#......#.",
		".#......#.",
		".#......#.",
		"###....###",
	],
};

/** The letters of the game's name as bitmaps, which stand on the foot of their last row. */
const LOGO_BITMAPS = Object.entries(LOGO_LETTERS).map(([letter, rows]) => {
	let anchor = { x: 0, y: rows.length };
	let palettes = { default: { ink: "#ffffff" } };
	return [letter, Bitmap.parse(rows, { palettes, keys: { "#": "ink" }, anchor })] as const;
});

/** Doubles a drawing and rounds the corners its diagonals leave, so large letters have no stairs. */
function double(drawing: Bitmap<"ink">): Bitmap<"ink"> {
	return drawing.scale(2).paint((x, y, color) => {
		let [column, row] = [x >> 1, y >> 1];
		let [up, down] = [drawing.get(column, row - 1), drawing.get(column, row + 1)];
		let [left, right] = [drawing.get(column - 1, row), drawing.get(column + 1, row)];
		if (up === down || left === right) return color;
		let [over, beside] = [y % 2 === 0 ? up : down, x % 2 === 0 ? left : right];
		return over === beside ? over : color;
	});
}

/** The letters of the game's name, a number of pixels apart. */
export function logoFont(
	gap: number,
	grow: (letter: Bitmap<"ink">) => Bitmap<"ink"> = (letter) => letter,
): Font {
	let letters = LOGO_BITMAPS.map(([letter, bitmap]) => [letter, grow(bitmap)]);
	return new Font(Object.fromEntries(letters), { gap });
}

/** The color of the first band a share falls in; the last one takes everything above. */
function pick(
	share: number,
	...bands: ReadonlyArray<readonly [upTo: number, paint: string]>
): string {
	return (bands.find(([upTo]) => share < upTo) ?? bands.at(-1)!)[1];
}

/** Fills one pixel. */
export type Dot = (x: number, y: number, paint: string) => void;

/** Paints a word in metal: light from above, a dark edge all around and a deep shadow under it. */
export function engrave(
	dot: Dot,
	word: Bitmap<any, any>,
	left: number,
	top: number,
	metal: readonly string[],
	shadow = 3,
): void {
	let solid = (x: number, y: number) => word.get(x, y) !== null;
	let filled = Array.from({ length: word.pixelCount }, (_, index) => ({
		x: index % word.width,
		y: Math.floor(index / word.width),
	})).filter(({ x, y }) => solid(x, y));
	let each = (visit: (x: number, y: number) => void) => {
		for (let { x, y } of filled) visit(left + x, top + y);
	};
	each((x, y) => {
		for (let depth = 1; depth <= shadow; depth++) {
			for (let side = -1; side <= 1; side++) dot(x + side, y + depth + 1, "#3a1030");
		}
	});
	each((x, y) => {
		for (let row = -1; row <= 1; row++) {
			for (let side = -1; side <= 1; side++) dot(x + side, y + row, "#1a0c1c");
		}
	});
	let [shine, light, middle, dark, edge] = metal as [string, string, string, string, string];
	each((x, y) => {
		let share = (y - top) / word.height;
		let own = pick(share, [0.42, light], [0.72, middle], [1, dark]);
		if (!solid(x - left, y - top - 1)) own = shine;
		else if (!solid(x - left, y - top + 1) || !solid(x - left + 1, y - top)) own = edge;
		dot(x, y, own);
	});
}

/** The metal of the first word of the name, from its shine to its edge. */
export const GOLD = ["#fffbd8", "#ffdf6a", "#f4a93a", "#d8702c", "#9c4424"] as const;
const SILVER = ["#ffffff", "#d3e2f4", "#a4b8d8", "#7488b4", "#4c5c8c"] as const;

/** The sword behind the name, point down, one row for each pixel from its pommel to its point. */
function drawSword(dot: Dot, middle: number, top: number, bottom: number): void {
	let edge = "#0f0c1c";
	let row = (y: number, half: number, paint: (x: number) => string) => {
		for (let x = -half; x <= half; x++) {
			dot(middle + x, y, Math.abs(x) === half ? edge : paint(x));
		}
	};
	let guard = top + 17;
	for (let y = top; y <= bottom; y++) {
		let toPoint = bottom - y;
		if (y < top + 6) {
			row(y, [2, 3, 4, 4, 4, 3][y - top]!, (x) => {
				if (y === top) return edge;
				return x < 0 ? "#ff8a78" : "#c8303c";
			});
		} else if (y < guard) {
			row(y, 3, (x) => {
				if ((y - top) % 4 === 1) return "#2a3c8c";
				return x < 0 ? "#6c8cf0" : "#4460c4";
			});
		} else if (y < guard + GUARD_WIDTHS.length) {
			let depth = y - guard;
			row(y, GUARD_WIDTHS[depth]!, (x) => {
				if (depth === 0) return edge;
				if (Math.abs(x) <= 2) return depth <= 2 ? "#8ff0ff" : "#3c9cd8";
				return pick(depth, [2, "#fff0a8"], [4, "#f0b040"], [9, "#a86428"]);
			});
		} else {
			row(y, Math.min(5, Math.ceil(toPoint / 2)), (x) => {
				if (x === 0) return "#7c90b8";
				return x < 0 ? "#f4faff" : "#b4c6e0";
			});
		}
	}
}

/** Half the width of the sword's guard, row by row. */
const GUARD_WIDTHS = [18, 20, 20, 19, 14, 8, 6] as const;

/** The game's name with its sword, on an empty screen. */
export function drawLogo(): Canvas {
	let canvas = new Canvas(SCREEN.width, SCREEN.height);
	let dot: Dot = (x, y, paint) => canvas.fillRect(x, y, 1, 1, color(paint));
	let name = logoFont(3, double).write("DUNGEON");
	let small = logoFont(8);
	let [ga, me] = [small.write("GA"), small.write("ME")];
	let left = Math.round((SCREEN.width - name.width) / 2);
	drawSword(dot, SCREEN.width / 2, 2, 100);
	engrave(dot, name, left, 32, GOLD);
	engrave(dot, ga, SCREEN.width / 2 - 10 - ga.width, 67, SILVER);
	engrave(dot, me, SCREEN.width / 2 + 11, 67, SILVER);
	return canvas;
}

/** The sky, from the top of the screen to the ground. */
const NIGHT = [
	"#0b0a26",
	"#0f1034",
	"#141844",
	"#1b2456",
	"#273668",
	"#38497a",
	"#51608c",
] as const;

/** The sky above the screen, which goes on darkening for a window taller than it. */
const DEEP_NIGHT = ["#0b0a26", "#08071e", "#060517"] as const;

/** How many rows each of the deeper tones takes to arrive. */
const DEEP_ROWS = 90;

/** A number between 0 and 1 that a pixel compares with, to mix two flat colors without a gradient. */
function weave(x: number, y: number): number {
	return (
		([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)]! + 0.5) / 16
	);
}

/** How far the night goes past each side of the screen, in pixels of the drawing. */
export interface Margins {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

/** A finished drawing, as the bytes an `ImageData` takes. */
export interface Pixels {
	width: number;
	height: number;
	data: Uint8ClampedArray<ArrayBuffer>;
}

/** Fills a rectangle of pixels. */
type Fill = (x: number, y: number, width: number, height: number, paint: string) => void;

/**
 * The night, the city and the way into the dungeon, with as much country around them as the margins
 * ask for. A place looks the same whatever the margins, so a window that grows only uncovers more.
 */
export function drawNight(margins: Margins): Pixels {
	let width = margins.left + SCREEN.width + margins.right;
	let height = margins.top + SCREEN.height + margins.bottom;
	let data = new Uint8ClampedArray(width * height * 4);
	let paints = new Map<string, number>();
	let pixels = new DataView(data.buffer);
	let fill: Fill = (x, y, wide, tall, paint) => {
		let value = paints.get(paint) ?? Number.parseInt(`${paint.slice(1)}ff`, 16);
		paints.set(paint, value);
		let from = Math.max(0, x + margins.left);
		let to = Math.min(width, x + margins.left + wide);
		let last = Math.min(height, y + margins.top + tall);
		for (let row = Math.max(0, y + margins.top); row < last; row++) {
			for (let column = from; column < to; column++) {
				pixels.setUint32((row * width + column) * 4, value);
			}
		}
	};
	let random = createRandom(7);
	drawSky(fill, margins);
	for (let star = 0; star < 90; star++) {
		let y = random.int(2, 100);
		fill(random.int(0, 319), y, 1, 1, random.pick(STARLIGHT));
	}
	drawFarStars(fill, margins);
	drawMoon(fill);
	drawHills(fill, margins);
	drawCity(fill);
	drawGround(fill, random.int(0, 999), margins);
	drawEntrance(fill);
	return { width, height, data };
}

/** The colors of a star. */
const STARLIGHT = ["#8c98d0", "#c8d4ff", "#5c68a8"] as const;

/** Fills the sky down to the ground, mixing each tone with the next one. */
function drawSky(fill: Fill, { left, right, top }: Margins): void {
	for (let y = -top; y < HORIZON; y++) {
		let tones: readonly string[] = y < 0 ? DEEP_NIGHT : NIGHT;
		let tone = y < 0 ? -y / DEEP_ROWS : (y / HORIZON) ** 1.3 * (NIGHT.length - 1);
		for (let x = -left; x < SCREEN.width + right; x++) {
			let step = Math.floor(tone) + (tone % 1 > weave(x, y) ? 1 : 0);
			fill(x, y, 1, 1, tones[Math.min(tones.length - 1, step)]!);
		}
	}
}

/** Whether a place is past the screen, where the country is scattered by its position alone. */
function isPast(x: number, y: number): boolean {
	return x < 0 || y < 0 || x >= SCREEN.width || y >= SCREEN.height;
}

/** A place that something was scattered on, and a number from 0 to 1 to vary it with. */
interface Spot {
	x: number;
	y: number;
	luck: number;
}

/**
 * Scatters places past the screen: the country is cut in cells, and each one decides by itself
 * whether it holds a place and where, so none of them moves when the margins change.
 */
function scatter(margins: Margins, cell: number, share: number, salt: number): Spot[] {
	let spots: Spot[] = [];
	for (
		let row = Math.floor(-margins.top / cell);
		row * cell < SCREEN.height + margins.bottom;
		row++
	) {
		let column = Math.floor(-margins.left / cell);
		for (; column * cell < SCREEN.width + margins.right; column++) {
			if (grain(column, row, salt) > share) continue;
			let x = Math.floor((column + grain(column, row, salt + 1)) * cell);
			let y = Math.floor((row + grain(column, row, salt + 2)) * cell);
			if (isPast(x, y)) spots.push({ x, y, luck: grain(column, row, salt + 3) });
		}
	}
	return spots;
}

/** The stars past the screen: many faint ones and a few in pairs. */
function drawFarStars(fill: Fill, margins: Margins): void {
	for (let { luck, x, y } of [...scatter(margins, 23, 0.8, 11), ...scatter(margins, 37, 0.7, 21)]) {
		if (y > 100) continue;
		fill(x, y, 1, 1, STARLIGHT[Math.floor(luck * STARLIGHT.length)]!);
		if (luck > 0.93) fill(x + 2, y + 1, 1, 1, STARLIGHT[2]);
	}
}

/** The places past the screen where a star shines now and then. */
export function findSparkles(margins: Margins): Spot[] {
	return scatter(margins, 71, 0.6, 31).filter(({ y }) => y < 88);
}

/** The full moon, over the city. */
function drawMoon(fill: Fill): void {
	for (let y = -13; y <= 13; y++) {
		for (let x = -13; x <= 13; x++) {
			let far = Math.hypot(x, y);
			if (far > 13.2) continue;
			let dark = Math.hypot(x + 4, y + 3) > 12.5;
			fill(38 + x, 40 + y, 1, 1, dark ? "#c9c4dc" : "#f6f0dc");
		}
	}
	let craters = [
		[33, 36, 4, 3],
		[41, 43, 5, 3],
		[36, 47, 2, 2],
		[43, 34, 2, 2],
	] as const;
	for (let [x, y, width, height] of craters) fill(x, y, width, height, "#dcd4cc");
}

/** A line that rises and falls between 0 and 1 without a period, a turn every so many pixels. */
function wander(x: number, reach: number, salt: number): number {
	let from = Math.floor(x / reach);
	let share = x / reach - from;
	let ease = share * share * (3 - 2 * share);
	return grain(from, 0, salt) * (1 - ease) + grain(from + 1, 0, salt) * ease;
}

/**
 * Two rows of mountains between the sky and the ground. Past the screen they grow into peaks of
 * their own, little by little, so the line never breaks nor repeats.
 */
function drawHills(fill: Fill, { left, right }: Margins): void {
	for (let x = -left; x < SCREEN.width + right; x++) {
		let past = Math.min(1, Math.max(0, -x, x - SCREEN.width + 1) / 70);
		let peak = wander(x, 47, 41) * 24 + wander(x, 13, 42) * 6 - 12;
		let foot = wander(x, 39, 43) * 12 + wander(x, 11, 44) * 3 - 7;
		let far = 104 + Math.sin(x / 23) * 7 + Math.sin(x / 9 + 2) * 3 - peak * past;
		let near = 116 + Math.sin(x / 31 + 1) * 6 + Math.sin(x / 7) * 1.5 - foot * past;
		fill(x, Math.round(far), 1, HORIZON - Math.round(far), "#2c3a68");
		fill(x, Math.round(near), 1, HORIZON - Math.round(near), "#1d2850");
	}
}

/** The colors of one material by night: toward the moon, away from it, and in its folds. */
type Tones = readonly [light: string, dark: string, fold: string];

const PLASTER: Tones = ["#8d90bd", "#4d5388", "#3a3f6e"];
const STONE: Tones = ["#a3a6cc", "#5c6296", "#454a7a"];
const CLAY: Tones = ["#a8587a", "#6e3a62", "#542c50"];
const SLATE: Tones = ["#5878b8", "#37508c", "#2a3c70"];

/** The dark edge around each building, and the light in its windows. */
const CITY_EDGE = "#12132e";
const CITY_LIGHT = "#ffd070";

/** The pixels of one building, by their place, before its edge is drawn around them. */
class Building {
	#dots = new Map<string, readonly [x: number, y: number, paint: string]>();

	/** Fills a rectangle of the building. */
	block(x: number, y: number, width: number, height: number, paint: string): void {
		for (let row = y; row < y + height; row++) {
			for (let column = x; column < x + width; column++) {
				this.#dots.set(`${column},${row}`, [column, row, paint]);
			}
		}
	}

	/** Puts the building on the screen, dark all around so it stands out from the ones behind it. */
	raise(fill: Fill): void {
		for (let [x, y] of this.#dots.values()) {
			fill(x - 1, y, 3, 1, CITY_EDGE);
			fill(x, y - 1, 1, 3, CITY_EDGE);
		}
		for (let [x, y, paint] of this.#dots.values()) fill(x, y, 1, 1, paint);
	}
}

/** A house seen from a corner: its pointed front toward the moon and its long roof going away. */
interface House {
	x: number;
	base: number;
	/** Half the width of its front. */
	half: number;
	/** How far its roof goes to the right. */
	long: number;
	wall: number;
	roof: Tones;
}

/** Draws a house with its beams, its rows of tiles and a light inside. */
function drawHouse(fill: Fill, { base, half, long, roof, wall, x }: House): void {
	let house = new Building();
	let eaves = base - wall;
	let front = half * 2 + 1;
	house.block(x, eaves, front, wall, PLASTER[0]);
	house.block(x + front, eaves, long - 1, wall, PLASTER[1]);
	for (let row = 0; row <= half; row++) {
		let y = eaves - 1 - row;
		house.block(x + row, y, front - row * 2, 1, PLASTER[0]);
		house.block(x + front - row, y, long, 1, row % 2 === 0 ? roof[1] : roof[2]);
		house.block(x + row - 1, y, 1, 1, roof[0]);
		house.block(x + front - row, y, 1, 1, roof[0]);
	}
	house.block(x + half, eaves - half - 2, long + 1, 1, roof[0]);
	house.block(x + half, eaves - 2, 1, 2, CITY_LIGHT);
	house.block(x, eaves, front, 1, PLASTER[2]);
	for (let window = x + front + 2; window < x + front + long - 2; window += 4) {
		house.block(window, eaves + 2, 1, 2, CITY_LIGHT);
	}
	house.raise(fill);
}

/** A round tower. */
interface Tower {
	middle: number;
	base: number;
	/** Half its width. */
	half: number;
	height: number;
	/** The height of its pointed roof. */
	spire: number;
}

/** Draws a tower: round, lit from the moon's side, wider at the top and with a steep roof. */
function drawTower(fill: Fill, { base, half, height, middle, spire }: Tower): void {
	let tower = new Building();
	let top = base - height;
	let shade = (x: number) => pick(x / half, [-0.2, STONE[0]], [0.5, STONE[1]], [1, STONE[2]]);
	for (let x = -half; x <= half; x++) tower.block(middle + x, top, 1, height, shade(x));
	for (let x = -half - 1; x <= half + 1; x++) tower.block(middle + x, top, 1, 3, shade(x));
	tower.block(middle - half, top + 3, half * 2 + 1, 1, STONE[2]);
	for (let row = 0; row < spire; row++) {
		let wide = Math.round(((row + 1) / spire) * (half + 2));
		for (let x = -wide; x <= wide; x++) {
			let paint = pick(x / (wide + 1), [-0.15, SLATE[0]], [0.45, SLATE[1]], [1, SLATE[2]]);
			tower.block(middle + x, top - spire + row, 1, 1, paint);
		}
	}
	for (let y = top + 6; y < base - 6; y += 9) tower.block(middle, y, 1, 3, CITY_LIGHT);
	tower.raise(fill);
}

/** The wall around the city, with its battlements, its joints and the gate open. */
function drawWall(fill: Fill, from: number, to: number, base: number): void {
	let wall = new Building();
	let top = base - 9;
	wall.block(from, top, to - from, 9, STONE[1]);
	for (let x = from; x < to; x += 4) wall.block(x, top - 2, 2, 2, STONE[0]);
	wall.block(from, top, to - from, 1, STONE[0]);
	for (let row = 0; row < 3; row++) {
		for (let x = from + 2 + (row % 2) * 4; x < to - 2; x += 8) {
			wall.block(x, top + 2 + row * 2, 3, 1, STONE[2]);
		}
	}
	wall.raise(fill);
	let gate = Math.round((from + to) / 2);
	fill(gate - 4, base - 7, 9, 7, CITY_EDGE);
	fill(gate - 3, base - 8, 7, 1, CITY_EDGE);
	fill(gate - 3, base - 6, 7, 6, "#c8803c");
	fill(gate - 2, base - 7, 5, 1, "#c8803c");
	fill(gate - 1, base - 5, 3, 5, CITY_LIGHT);
}

/** The city on its hill, from the towers at the back to the wall in front. */
function drawCity(fill: Fill): void {
	for (let x = 0; x < 168; x++) {
		let top = Math.round(HORIZON + 3 - 9 * Math.sin((Math.min(x + 8, 168) / 176) * Math.PI));
		fill(x, top, 1, HORIZON + 4 - top, "#1c3a40");
		fill(x, top, 1, 1, "#2c5a50");
	}
	drawTower(fill, { middle: 80, base: 118, half: 5, height: 31, spire: 13 });
	drawTower(fill, { middle: 52, base: 118, half: 3, height: 20, spire: 9 });
	drawTower(fill, { middle: 111, base: 118, half: 3, height: 16, spire: 8 });
	let houses: House[] = [
		{ x: 58, base: 111, half: 3, long: 10, wall: 5, roof: SLATE },
		{ x: 90, base: 110, half: 3, long: 11, wall: 5, roof: CLAY },
		{ x: 35, base: 114, half: 3, long: 9, wall: 5, roof: CLAY },
		{ x: 117, base: 115, half: 3, long: 8, wall: 5, roof: SLATE },
		{ x: 44, base: 119, half: 4, long: 12, wall: 6, roof: CLAY },
		{ x: 68, base: 119, half: 4, long: 13, wall: 6, roof: CLAY },
		{ x: 93, base: 119, half: 4, long: 12, wall: 6, roof: SLATE },
	];
	for (let house of houses) drawHouse(fill, house);
	drawWall(fill, 32, 129, 126);
	for (let middle of [31, 129])
		drawTower(fill, { middle, base: 127, half: 4, height: 15, spire: 8 });
}

/** The middle of the path at a row and half its width: it leaves the entrance and turns to the middle. */
function pathAt(y: number): { middle: number; half: number } {
	let near = Math.min(30, y - 162);
	let past = Math.max(0, y - 192);
	return {
		middle: 253 - near * 1.1 - 60 * (1 - Math.exp(-past / 55)),
		half: 15 + near * 0.55 + 40 * (1 - Math.exp(-past / 73)),
	};
}

/** The meadow in front, with the path that leads to the entrance. */
function drawGround(fill: Fill, seed: number, margins: Margins): void {
	let random = createRandom(seed);
	let bottom = SCREEN.height + margins.bottom;
	for (let y = HORIZON; y < bottom; y++) {
		let share = (y - HORIZON) / (SCREEN.height - HORIZON);
		for (let x = -margins.left; x < SCREEN.width + margins.right; x++) {
			let near = share + (weave(x, y) - 0.5) * 0.25;
			let paint = pick(near, [0.3, "#1c3a40"], [0.65, "#17303a"], [1.7, "#122631"], [3, "#0f202a"]);
			fill(x, y, 1, 1, paint);
		}
	}
	for (let y = 162; y < bottom; y++) {
		let { half, middle } = pathAt(y);
		for (let x = Math.round(middle - half); x < middle + half; x++) {
			let side = Math.abs(x - middle) / half;
			if (side > 0.82 && weave(x, y) < 0.5) continue;
			fill(x, y, 1, 1, weave(x + 1, y + 2) < 0.2 ? "#5b5468" : "#48435a");
		}
	}
	for (let { luck, x, y } of scatter(margins, 15, 0.7, 71)) {
		let { half, middle } = pathAt(y);
		if (y < SCREEN.height || Math.abs(x - middle) > half * 0.75) continue;
		fill(x, y + 1, 2 + Math.round(luck), 1, "#37334a");
		fill(x, y, 1 + Math.round(luck), 1, "#6f6782");
	}
	for (let tuft = 0; tuft < 70; tuft++) {
		let x = random.int(0, 316);
		let y = random.int(HORIZON + 6, SCREEN.height - 5);
		if (x > 180 && x < 285 && y > 150) continue;
		drawTuft(fill, x, y);
	}
	for (let { luck, x, y } of [
		...scatter(margins, 19, 0.75, 51),
		...scatter(margins, 31, 0.6, 61),
	]) {
		if (y < HORIZON + 6) continue;
		let { half, middle } = pathAt(y);
		if (y > 158 && Math.abs(x + 1 - middle) < half + 4) continue;
		drawTuft(fill, x, y);
		if (luck > 0.7) drawTuft(fill, x + 3, y + (luck > 0.85 ? 1 : -1));
	}
}

/** Three blades of grass. */
function drawTuft(fill: Fill, x: number, y: number): void {
	fill(x, y, 1, 3, "#2c5a50");
	fill(x + 1, y - 1, 1, 4, "#3c7460");
	fill(x + 2, y + 1, 1, 2, "#2c5a50");
}

/** The dungeon's mouth: a rocky hill opened by an arch of cut stone, with its veins glowing. */
function drawEntrance(fill: Fill): void {
	let { x: middle } = TITLE_SPOTS.entrance;
	for (let x = -66; x <= 66; x++) {
		let slope = 1 - Math.abs(x / 66) ** 2.4;
		let top = Math.round(
			163 - slope * 66 - Math.sin(x * 0.19) * 2.5 - Math.sin(x * 0.47 + 1) * 1.6,
		);
		for (let y = top; y < 163; y++) {
			let grain =
				weave(x + 200, y) * 0.5 + ((Math.floor((x + 200) / 9) + Math.floor(y / 7)) % 3) * 0.25;
			let paint = pick(grain, [0.3, "#2b2a48"], [0.7, "#353457"], [1, "#403f66"]);
			if (y < top + 2) paint = "#6f6c9a";
			if (y === top) paint = "#120f22";
			fill(middle + x, y, 1, 1, paint);
		}
	}
	let arch = (radius: number, height: number, paint: (x: number, y: number) => string) => {
		for (let x = -radius; x <= radius; x++) {
			let bend = Math.round(Math.sqrt(radius * radius - x * x));
			for (let y = 163 - height - bend; y < 163; y++) fill(middle + x, y, 1, 1, paint(x, y));
		}
	};
	arch(27, 22, () => "#120f22");
	arch(26, 22, (x, y) => {
		let turn = Math.atan2(y - 141, x);
		let joint = y > 141 ? y % 8 === 0 : Math.abs((turn * 8) / Math.PI) % 1 < 0.09;
		if (joint) return "#2f2c4c";
		return x < 0 && y < 150 ? "#a8a4c8" : "#7f7ba6";
	});
	arch(19, 22, () => "#120f22");
	arch(18, 22, (x, y) => {
		let depth = Math.hypot(x / 18, (y - 150) / 34) + (weave(x + 40, y) - 0.5) * 0.3;
		return pick(depth, [0.35, "#2f7fb8"], [0.6, "#1d4c86"], [0.85, "#142a58"], [1, "#0b1230"]);
	});
	for (let step = 0; step < 4; step++) {
		let half = 10 + step * 2;
		fill(middle - half, 151 + step * 3, half * 2 + 1, 1, "#8fd8f0");
		fill(middle - half, 152 + step * 3, half * 2 + 1, 2, step % 2 === 0 ? "#2c5c90" : "#244c7c");
	}
	let veins = [
		[-28, 108],
		[-47, 126],
		[44, 128],
		[30, 106],
		[-12, 101],
	] as const;
	for (let [x, y] of veins) {
		for (let run of runsOf(VEIN)) {
			let paint = VEIN.colors[run.color as keyof typeof VEIN.colors];
			fill(middle + x + run.x, y + run.y, run.width, 1, paint);
		}
	}
}
