/**
 * The furniture of the Guild, the smith and the shop as 32 by 32 tiles: counters that go from wall to
 * wall, cases, the forge, and what hangs from the walls. Every piece uses the colors of the town, and
 * the pieces of the church join them on one sheet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Fullness } from "../home";
import type { Grid } from "../sprite";
import type { TileSet } from "../tiles";

import { FULLNESS } from "../home";
import { band, grain, Sketch, TILE } from "../sketch";
import { carveForge } from "../town/forge";
import { ground, outline, PROP_TILES } from "../town/props";

import { BOARD_TILES } from "./board";
import { CHURCH_TILES } from "./church";

/** The three buildings with a counter inside. */
export type Trade = "guild" | "smith" | "shop";

/** Wood as it shows on a piece of furniture, with boards along or across it. */
function woodAt(x: number, y: number, salt: number, isDark = false): string {
	let isGrain = grain(x >> 3, y, salt) < 0.16;
	if (isDark) return isGrain ? "H" : "G";
	return isGrain ? "G" : "F";
}

/** The front of a counter, under its top: cloth with a fringe, dressed stone or boards. */
function frontAt(trade: Trade, x: number, y: number): string {
	if (trade === "guild") {
		let isFrame = y > 57 || x % 32 < 2 || x % 32 > 29;
		if (isFrame) return woodAt(x, y, 201);
		if (y < 40 || y > 54) return "v";
		let far = Math.abs((x % 32) - 15.5) + Math.abs(y - 47);
		if (far < 4) return "u";
		return far < 6 ? "w" : band(y, [[43, "β"]], "γ");
	}
	if (trade === "smith") {
		let line = (y - 36) % 9;
		let along = (x + (Math.floor((y - 36) / 9) % 2) * 8) % 16;
		if (line === 8 || along === 15) return "Y";
		return line === 0 || along === 0 ? "V" : band(grain(x, y, 202), [[0.08, "X"]], "W");
	}
	if (y > 57) return "G";
	if (x % 8 === 7) return "H";
	return x % 8 === 0 ? "E" : woodAt(x, y, 203);
}

/** One tile of a counter, two high: its top, seen from above, and its front down to the floor. */
function drawCounter(trade: Trade): Sketch {
	return new Sketch(TILE * 2, TILE).each((x, y) => {
		if (y < 13 || y > 63) return null;
		if (y === 13 || y === 35 || y === 63) return "0";
		if (y < 32)
			return y === 14
				? "e"
				: woodAt(x, y >> 1, 204)
						.replace("F", "E")
						.replace("G", "F");
		if (y < 35) return y === 32 ? "E" : "G";
		if (y < 38) return trade === "smith" ? "Y" : "H";
		return frontAt(trade, x, y);
	});
}

/** How wide the leaves of a counter that go back to the wall are, in pixels. */
const LEAF = 22;

/** The dark line that ends a counter away from the walls, for its two rows. */
function drawEnd(x: number): Sketch {
	return new Sketch().fill(x, 0, 1, TILE, "0");
}

/** The leaf of a counter that goes back to the wall, as high as the counter, seen from above. */
function drawReturn(isLeft: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = isLeft ? x : TILE - 1 - x;
			if (across >= LEAF) return null;
			if (across === 0 || across === LEAF - 1) return "0";
			if (across === 1) return "e";
			if (across === LEAF - 2) return "G";
			return grain(across >> 1, y >> 3, 204) < 0.16 ? "F" : "E";
		})
		.tile();
}

/** The corner where a leaf meets the front of its counter, joined at an angle. */
function drawJoint(isLeft: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = isLeft ? x : TILE - 1 - x;
			if (across < 1 || across > LEAF - 2 || y < 13 || y > 31) return null;
			let bend = across + y - (LEAF + 11);
			if (Math.abs(bend) < 1) return "G";
			if (bend > 0) return null;
			if (across === 1) return "e";
			return grain(across >> 1, y >> 3, 204) < 0.16 ? "F" : "E";
		})
		.tile();
}

/** The window, two tiles wide, with the sky over the roofs of the town. */
function drawWindow(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2)
		.fill(12, 1, 40, 28, "0")
		.fill(13, 2, 38, 26, "F")
		.fill(13, 2, 38, 1, "E")
		.fill(15, 4, 34, 21, "0");
	for (let left of [16, 33]) {
		sketch.each((x, y) => {
			let across = x - left;
			if (across < 0 || across > 14 || y < 5 || y > 23) return null;
			let roof = 15 + Math.abs(((across + left) % 11) - 5);
			if (y >= roof) return (across + left) % 22 < 11 ? "2" : "3";
			let isCloud = Math.hypot((across - 7) / 5, (y - 9) / 2) < 1;
			if (isCloud) return "g";
			return band(
				y,
				[
					[8, "q"],
					[13, "O"],
				],
				"p",
			);
		});
	}
	return sketch
		.fill(15, 14, 34, 1, "F")
		.fill(10, 26, 44, 1, "E")
		.fill(10, 27, 44, 2, "F")
		.fill(10, 29, 44, 1, "0");
}

/** A long banner of the Guild with a sword, one tile wide and two high. */
function drawBanner(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		let across = Math.abs(x - 15.5);
		if (y < 5 || across > 11 || y > 50 - across * 0.8) return null;
		let isTrim = across > 9 || y > 47 - across * 0.8;
		if (isTrim) return "v";
		return band(
			x + ((y >> 2) % 2),
			[
				[10, "β"],
				[20, "γ"],
			],
			"δ",
		);
	});
	sketch.fill(3, 2, 26, 4, "F").fill(3, 2, 26, 1, "E").fill(1, 1, 3, 6, "v").fill(28, 1, 3, 6, "v");
	sketch
		.fill(14, 13, 4, 17, "g")
		.fill(16, 13, 2, 17, "U")
		.fill(15, 11, 2, 2, "g")
		.fill(10, 30, 12, 3, "v")
		.fill(14, 33, 4, 6, "w")
		.fill(14, 39, 4, 3, "u");
	return outline(sketch);
}

/** The crest over the Guild's counter: a shield before two crossed swords, two tiles by two. */
function drawCrest(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	for (let side of [1, -1]) {
		sketch.each((x, y) => {
			let across = (x - 31.5) * side;
			let away = across - (32 - y);
			if (y < 5 || y > 58 || Math.abs(away) > 2.6) return null;
			if (y > 50) return "w";
			return away < 0 ? "g" : "V";
		});
		sketch.each((x, y) => {
			let across = (x - 31.5) * side;
			let along = across + (32 - y);
			return Math.abs(across - (32 - y) + 0) < 8 && Math.abs(along + 34) < 3 ? "v" : null;
		});
	}
	sketch.each((x, y) => {
		let across = Math.abs(x - 31.5);
		let half = y < 34 ? 17 : 17 - ((y - 34) / 18) ** 2 * 17;
		if (y < 12 || y > 52 || across > half) return null;
		if (across > half - 3 || y < 15) return "v";
		let isQuarter = x < 32 === y < 32;
		return isQuarter ? "γ" : "B";
	});
	sketch.fill(28, 28, 8, 8, "u").fill(30, 30, 4, 4, "v");
	return outline(sketch);
}

/** What stands on a board of a case, from its lower left corner. */
type Goods = (sketch: Sketch, left: number, foot: number, width: number, salt: number) => void;

/** A case with three boards, as wide as asked and three tiles high. */
function drawCase(columns: number, goods: Goods, salt = 0): Sketch {
	let width = columns * TILE;
	let sketch = new Sketch(TILE * 3, width);
	sketch
		.each((x, y) => (x > 1 && x < width - 2 && y > 7 && y < 94 ? woodAt(y, x, 206) : null))
		.fill(0, 5, width, 5, "F")
		.fill(0, 5, width, 1, "e")
		.fill(0, 9, width, 1, "G");
	for (let [index, top] of [13, 38, 63].entries()) {
		sketch.fill(5, top, width - 10, 21, "H").fill(5, top, width - 10, 2, "0");
		sketch.fill(4, top + 21, width - 8, 3, "E").fill(4, top + 23, width - 8, 1, "G");
		goods(sketch, 7, top + 21, width - 14, index + salt);
	}
	sketch.fill(3, 88, width - 6, 6, "G").fill(3, 88, width - 6, 1, "0");
	return outline(sketch);
}

/** The colors a bottle comes in: its lit side, its liquid and its shade. */
const LIQUIDS = [
	["1", "2", "4"],
	["ζ", "η", "ι"],
	["O", "P", "t"],
	["u", "v", "w"],
	["Q", "3", "5"],
] as const;

/** A bottle, round or tall, by its lower left corner. */
function drawBottle(sketch: Sketch, x: number, foot: number, index: number): void {
	let [light, paint, shade] = LIQUIDS[index % LIQUIDS.length]!;
	let isTall = index % 3 === 1;
	let [width, height] = isTall ? [7, 11] : [9, 8];
	let top = foot - height;
	let middle = x + (width >> 1);
	sketch
		.fill(x, top + 1, width, height - 1, "0")
		.fill(x + 1, top, width - 2, height, "0")
		.fill(x + 1, top + 1, width - 2, height - 2, paint)
		.fill(x + 1, top + 1, width - 2, 2, "N")
		.fill(x + 2, top + 3, 1, height - 5, light)
		.fill(x + width - 2, top + 3, 1, height - 4, shade)
		.fill(middle - 2, top - 4, 5, 5, "0")
		.fill(middle - 1, top - 3, 3, 4, "N")
		.fill(middle - 1, top - 5, 3, 2, "F");
}

/** Bottles side by side. */
const bottles: Goods = (sketch, left, foot, width, salt) => {
	for (let x = left, index = salt * 2; x + 9 <= left + width; x += 11, index++) {
		if (grain(index, salt, 207) < 0.14) continue;
		drawBottle(sketch, x, foot, Math.floor(grain(index, salt, 208) * 15));
	}
};

/** Books and rolls of paper, the ones that are there once a case is this full; a full one has them all. */
const papersAt =
	(fullness: Fullness): Goods =>
	(sketch, left, foot, width, salt) => {
		let covers = ["3", "γ", "θ", "w", "ν"];
		for (let x = left, index = 0; x + 6 <= left + width; index++) {
			let isRolls = grain(index, salt, 209) < 0.25 && x + 13 <= left + width;
			if (fullness < 1 + ((index * 3 + salt) % 4)) {
				x += isRolls ? 13 : 6;
				continue;
			}
			if (isRolls) {
				for (let [across, up] of [
					[0, 6],
					[6, 6],
					[3, 12],
				] as const)
					sketch
						.fill(x + across, foot - up, 6, 6, "0")
						.fill(x + across + 1, foot - up + 1, 4, 4, "B")
						.fill(x + across + 2, foot - up + 2, 2, 2, "D");
				x += 13;
				continue;
			}
			let height = 13 + Math.floor(grain(index, salt, 210) * 5);
			let cover = covers[Math.floor(grain(index, salt, 211) * covers.length)]!;
			sketch
				.fill(x, foot - height, 6, height, "0")
				.fill(x + 1, foot - height + 1, 4, height - 1, cover)
				.fill(x + 1, foot - height + 3, 4, 1, "u")
				.fill(x + 1, foot - 4, 4, 1, "u");
			x += 6;
		}
	};

/** A balance of brass with a crystal on one plate and coins on the other. */
function drawScale(): Grid {
	let sketch = new Sketch()
		.fill(15, 5, 3, 21, "v")
		.fill(15, 5, 1, 21, "u")
		.fill(9, 26, 15, 3, "v")
		.fill(9, 26, 15, 1, "u")
		.fill(4, 7, 25, 2, "v")
		.fill(4, 7, 25, 1, "u")
		.fill(14, 3, 5, 3, "u");
	for (let [x, y] of [
		[1, 19],
		[21, 17],
	] as const) {
		sketch.fill(x, y, 10, 2, "v").fill(x + 1, y + 2, 8, 1, "w");
		for (let line = 0; line < y - 9; line++) {
			let spread = Math.floor((line / (y - 9)) * 4);
			sketch.fill(x + 4 - spread, 9 + line, 1, 1, "w").fill(x + 5 + spread, 9 + line, 1, 1, "w");
		}
	}
	sketch.fill(4, 13, 4, 6, "?").fill(5, 11, 2, 8, "!").fill(5, 11, 1, 6, "g");
	sketch.fill(23, 14, 6, 3, "v").fill(23, 14, 6, 1, "u").fill(24, 12, 4, 2, "u");
	return outline(sketch).tile();
}

/** An open ledger with its quill. */
function drawLedger(): Grid {
	let sketch = new Sketch()
		.fill(4, 15, 24, 13, "4")
		.fill(5, 14, 11, 12, "A")
		.fill(16, 14, 11, 12, "B")
		.fill(15, 14, 1, 12, "D");
	for (let y of [17, 20, 23]) sketch.fill(7, y, 7, 1, "D").fill(18, y, 7, 1, "D");
	for (let step = 0; step < 9; step++)
		sketch.fill(22 + (step >> 1), 17 - step, 2 + (step > 3 ? 1 : 0), 1, "R");
	return outline(sketch).tile();
}

/** Three bottles on a tray. */
function drawTray(): Grid {
	let sketch = new Sketch().fill(1, 25, 30, 4, "0").fill(2, 26, 28, 2, "v");
	for (let [index, x] of [3, 12, 21].entries()) drawBottle(sketch, x, 26, index * 3);
	return sketch.tile();
}

/** A return stone on a cushion: a smooth stone with a blue rune. */
function drawStone(): Grid {
	let sketch = new Sketch().each((x, y) => {
		let cushion = Math.hypot((x - 15.5) / 13, (y - 24) / 5);
		let stone = Math.hypot((x - 15.5) / 8, (y - 16) / 7);
		if (stone < 1) return x + y < 27 ? "U" : band(x + y, [[36, "W"]], "X");
		if (cushion >= 1) return null;
		return y < 23 ? "2" : "4";
	});
	sketch
		.fill(15, 11, 2, 10, "!")
		.fill(12, 13, 2, 3, "!")
		.fill(18, 16, 2, 3, "!")
		.fill(13, 15, 6, 1, "?");
	sketch.fill(2, 25, 2, 3, "v").fill(28, 25, 2, 3, "v");
	return outline(sketch).tile();
}

/** A round stool seen from above, by the middle of its seat. */
function drawStool(sketch: Sketch, middle: number, seat: number): void {
	sketch.fill(middle - 5, seat, 3, 9, "0").fill(middle + 3, seat, 3, 9, "0");
	sketch.fill(middle - 4, seat, 1, 8, "F").fill(middle + 4, seat, 1, 8, "G");
	sketch.each((x, y) => {
		let far = Math.hypot((x - middle) / 8, (y - seat) / 5.5);
		let under = Math.hypot((x - middle) / 8, (y - seat - 2) / 5.5);
		if (far > 1) return under <= 1 ? "0" : null;
		if (far > 0.84) return "0";
		if (y - seat < -2) return "e";
		return grain(x >> 2, y, 234) < 0.2 ? "F" : "E";
	});
}

/** A low round table with stools around it, mugs, bread and a candle, two tiles by three. */
function drawTable(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	sketch.each((x, y) => (Math.hypot((x - 32) / 29, (y - 66) / 22) < 1 ? "_" : null));
	for (let x of [15, 49]) drawStool(sketch, x, 36);
	sketch.fill(27, 60, 11, 20, "0").fill(28, 60, 9, 19, "G").fill(28, 60, 3, 19, "F");
	sketch.each((x, y) => {
		let far = Math.hypot((x - 32) / 25, (y - 52) / 17);
		let edge = Math.hypot((x - 32) / 25, (y - 57) / 17);
		if (far > 1) return edge <= 1 ? (edge > 0.95 && "0") || "G" : null;
		if (far > 0.95) return "0";
		if (far > 0.86) return y < 52 ? "e" : "F";
		return (y + 1) % 8 === 0
			? "F"
			: woodAt(x, y >> 1, 212)
					.replace("F", "E")
					.replace("G", "F");
	});
	for (let [x, y] of [
		[14, 44],
		[43, 50],
	] as const) {
		sketch
			.fill(x, y, 8, 10, "0")
			.fill(x + 1, y + 1, 6, 8, "F")
			.fill(x + 1, y + 1, 2, 8, "E");
		sketch
			.fill(x + 1, y + 1, 6, 3, "g")
			.fill(x + 1, y + 6, 6, 1, "6")
			.fill(x + 8, y + 3, 2, 5, "0");
	}
	sketch.each((x, y) => {
		let far = Math.hypot((x - 30) / 8, (y - 59) / 5);
		if (far > 1) return null;
		if (far > 0.82) return "0";
		if (Math.hypot((x - 30) / 5, (y - 58) / 2.8) < 1) return y < 58 ? "f" : "w";
		return "U";
	});
	sketch.fill(30, 37, 5, 11, "0").fill(31, 38, 3, 9, "A").fill(33, 38, 1, 9, "C");
	sketch
		.fill(31, 33, 3, 5, "x")
		.fill(32, 32, 1, 5, "u")
		.fill(28, 47, 9, 3, "0")
		.fill(29, 47, 7, 2, "v");
	for (let x of [13, 51]) drawStool(sketch, x, 77);
	return sketch;
}

/**
 * The hearth of the forge, three tiles by four: a hood that comes out from the wall, the hollow with the
 * fire, and the slab that goes on into the room with its shadow.
 */
function drawHearth(): Sketch {
	let stone = (x: number, y: number, shade: number) => {
		let row = Math.floor(y / 10);
		let along = (x + (row % 2) * 9) % 18;
		let tones = ["U", "V", "W", "X", "Y", "T"];
		let tone = 2 + shade;
		if (y % 10 === 9 || along === 17) tone = 4;
		else if (y % 10 === 0 || along === 0) tone--;
		else if (grain(x >> 1, y >> 1, 213) < 0.1) tone++;
		return tones[Math.min(5, tone)]!;
	};
	let sketch = new Sketch(TILE * 4, TILE * 3).each((x, y) => {
		let across = Math.abs(x - 47.5);
		let isRight = x > 47;
		if (y < 30) {
			let half = 24 + (y / 30) * 16;
			let front = half - 7;
			if (across > half) return null;
			if (Math.abs(across - front) < 0.6) return isRight ? "Y" : "R";
			return across > front ? stone(x, y, isRight ? 2 : 1) : stone(x, y, 0);
		}
		if (y < 38 && across < 46)
			return band(
				y,
				[
					[32, "R"],
					[35, "U"],
					[37, "W"],
				],
				"Y",
			);
		if (y > 84 || across > 43) return null;
		return stone(x, y, y < 42 ? 2 : 0);
	});
	carveForge(sketch, { middle: 47.5, spring: 65, foot: 84, radius: 27, ring: 8, depth: 19 });
	sketch
		.fill(2, 85, 92, 9, "U")
		.fill(2, 85, 92, 1, "R")
		.fill(2, 94, 92, 6, "W")
		.fill(2, 94, 92, 1, "V");
	for (let x of [24, 48, 71]) sketch.fill(x, 86, 1, 14, "Y");
	sketch.each((x, y) => {
		let far = Math.hypot((x - 47.5) / 34, (y - 85) / 9);
		return y > 84 && y < 94 && far < 1 && grain(x >> 1, y, 233) < 1.1 - far ? "e" : null;
	});
	outline(sketch);
	return sketch.each((x, y) =>
		y > 100 && y < 107 && x > 3 + (y - 101) && x < 95 - (y >> 6) ? "_" : null,
	);
}

/** An anvil on its stump with a hammer, two tiles by two. */
function drawAnvil(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch.each((x, y) => {
		let across = Math.abs(x - 32);
		if (y > 39 && y < 60 && across < 15) return across > 12 ? "G" : woodAt(y, x, 216);
		return Math.hypot((x - 32) / 15, (y - 39) / 4) < 1 ? "E" : null;
	});
	sketch
		.fill(20, 34, 25, 6, "8")
		.fill(26, 27, 13, 8, "8")
		.fill(26, 27, 4, 8, "7")
		.fill(15, 17, 36, 10, "7")
		.fill(15, 17, 36, 3, "6")
		.fill(48, 21, 3, 6, "8")
		.fill(9, 19, 6, 5, "7")
		.fill(5, 19, 4, 3, "6")
		.fill(20, 34, 25, 1, "7");
	sketch.fill(28, 13, 17, 2, "E").fill(24, 10, 7, 8, "8").fill(24, 10, 7, 2, "6");
	return ground(outline(sketch), 32, 59, 21, 5);
}

/** Three blades hung on a board, two tiles by two. */
function drawBlades(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch
		.fill(3, 8, 58, 5, "F")
		.fill(3, 8, 58, 1, "E")
		.fill(3, 46, 58, 4, "F")
		.fill(3, 46, 58, 1, "E");
	for (let [x, light, shade, length] of [
		[10, "g", "6", 36],
		[29, "U", "7", 40],
		[48, "A", "v", 36],
	] as const) {
		sketch
			.fill(x + 1, 4, 3, 3, "v")
			.fill(x + 1, 7, 3, 6, "4")
			.fill(x - 3, 13, 11, 3, "v")
			.fill(x, 16, 3, length - 4, light)
			.fill(x + 3, 16, 2, length - 4, shade)
			.fill(x + 1, 12 + length, 3, 2, light);
	}
	return outline(sketch);
}

/** A round shield hung on the wall. */
function drawShield(paint: string, light: string): Grid {
	return outline(
		new Sketch().each((x, y) => {
			let far = Math.hypot(x - 15.5, y - 15.5);
			if (far > 13) return null;
			if (far > 10.5) return x + y < 31 ? "6" : "7";
			if (far < 4) return x + y < 30 ? "g" : "6";
			return x + y < 26 ? light : paint;
		}),
	).tile();
}

/** A shield that lies on a counter to be mended, with its hammer beside it. */
function drawLying(): Grid {
	let sketch = new Sketch().each((x, y) => {
		let far = Math.hypot((x - 11) / 10, (y - 25) / 6.5);
		if (far > 1) return null;
		if (far > 0.8) return x + y < 34 ? "6" : "7";
		if (far < 0.3) return "g";
		return x + y < 33 ? "2" : "3";
	});
	sketch.fill(23, 25, 7, 2, "E").fill(28, 22, 3, 7, "7").fill(28, 22, 3, 2, "6");
	return outline(sketch).tile();
}

/** Bunches of herbs drying from a cord. */
function drawHerbs(): Grid {
	let sketch = new Sketch().fill(0, 4, 32, 1, "D");
	for (let [x, paint, light, tip] of [
		[2, "K", "J", "S"],
		[12, "θ", "η", "Q"],
		[22, "K", "I", "u"],
	] as const) {
		sketch.fill(x + 3, 4, 2, 5, "E").each((column, row) => {
			let across = Math.abs(column - x - 3.5);
			if (row < 9 || row > 24 || across > 1 + (row - 9) * 0.25) return null;
			if (row > 20 && grain(column, row, 217) < 0.5) return tip;
			return grain(column, row, 218) < 0.5 ? paint : light;
		});
	}
	return outline(sketch).tile();
}

/** An open sack of grain. */
function drawSack(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		let across = Math.abs(x - 15.5);
		if (y > 27 && y < 37 && Math.hypot(across / 9, (y - 32) / 4) < 1) {
			if (y < 32) return "f";
			return grain(x, y, 219) < 0.4 ? "v" : "u";
		}
		let half = 9 + Math.sin(((y - 32) / 28) * Math.PI) * 4;
		if (y < 32 || y > 60 || across > half) return null;
		if (y < 38) return x < 15 ? "A" : "B";
		return band(
			x + grain(x >> 1, y >> 1, 220) * 3,
			[
				[9, "B"],
				[21, "C"],
			],
			"D",
		);
	});
	return ground(outline(sketch), 16, 60, 14, 4);
}

/** A crate or a barrel full to the top with something. */
function fillTop(name: "crate" | "barrel", pick: (x: number, y: number) => string | null): TileSet {
	let upper = PROP_TILES[`${name}-0-0`];
	let lower = PROP_TILES[`${name}-0-1`]!;
	let sketch = new Sketch(TILE * 2, TILE);
	if (upper !== undefined) sketch.stamp(upper, 0, 0);
	return sketch.stamp(lower, 0, TILE).each(pick).cut(`${name}-full`);
}

/** Coal over a crate, and water in a barrel. */
const FULL: TileSet = {
	...fillTop("crate", (x, y) => {
		let top = 31 - Math.sin(((x - 3) / 26) * Math.PI) * 5 + grain(x >> 2, 0, 221) * 3;
		if (x < 4 || x > 27 || y < top || y > 39) return null;
		return y < top + 1
			? "0"
			: band(
					grain(x >> 1, y >> 1, 222),
					[
						[0.2, "7"],
						[0.5, "8"],
					],
					"9",
				);
	}),
	...fillTop("barrel", (x, y) => {
		if (Math.hypot((x - 15.5) / 11, (y - 33) / 4.5) > 0.75) return null;
		return grain(x >> 1, y, 223) < 0.2 ? "p" : "r";
	}),
};

/** A long carpet that leads to a counter, two tiles wide. */
function drawRunner(part: "n" | "m" | "s"): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		let side = Math.min(x, 63 - x);
		let end = { n: y, m: TILE, s: TILE - 1 - y }[part];
		if (part === "s" && y > 28) return side > 1 && x % 3 !== 0 ? "B" : null;
		let inset = Math.min(side, part === "s" ? end - 3 : end);
		if (inset === 0) return "0";
		if (inset < 3) return "δ";
		if (inset < 5) return "v";
		let far = Math.abs(x - 31.5) + Math.abs((y % 32) - 15.5);
		if (far < 5) return "u";
		if (far < 8) return "ε";
		return grain(x, y, 224) < 0.08 ? "β" : "γ";
	});
}

/** A woven mat before a counter, three tiles by one. */
function drawMat(paint: string, light: string): Sketch {
	return new Sketch(TILE, TILE * 3).each((x, y) => {
		let inset = Math.min(x - 2, 93 - x, y - 3, 28 - y);
		if (inset < 0) return null;
		if (inset === 0) return "0";
		if (inset < 3) return "C";
		return (x + (y >> 2) * 2) % 8 < 2 ? light : paint;
	});
}

/** A lantern on an iron arm, dark by day. */
function drawLantern(isLit: boolean): Grid {
	let sketch = new Sketch()
		.fill(15, 3, 3, 4, "7")
		.fill(12, 7, 9, 2, "7")
		.fill(11, 9, 11, 13, "8")
		.fill(13, 10, 7, 11, isLit ? "v" : "P")
		.fill(14, 12, 5, 8, isLit ? "u" : "O")
		.fill(15, 14, 3, 5, isLit ? "g" : "N")
		.fill(12, 22, 9, 2, "7");
	return outline(sketch).tile();
}

/** Names the three tiles of a carpet's parts by their column. */
function runners(): TileSet {
	let parts = ["n", "m", "s"] as const;
	return Object.assign(
		{},
		...parts.map((part) => drawRunner(part).cut(`runner-${part}`)),
	) as TileSet;
}

/** Every piece of furniture. */
export const INTERIOR_TILES: TileSet = {
	...PROP_TILES,
	...CHURCH_TILES,
	...FULL,
	...BOARD_TILES,
	...drawCounter("guild").cut("counter-guild"),
	...drawCounter("smith").cut("counter-smith"),
	...drawCounter("shop").cut("counter-shop"),
	"end-w": drawEnd(0).tile(),
	"end-e": drawEnd(TILE - 1).tile(),
	"return-w": drawReturn(true),
	"return-e": drawReturn(false),
	"joint-w": drawJoint(true),
	"joint-e": drawJoint(false),
	...drawWindow().cut("window"),
	...drawBanner().cut("banner"),
	...drawCrest().cut("crest"),
	...drawCase(2, papersAt(4)).cut("papers"),
	...Object.assign(
		{},
		...FULLNESS.map((fullness) => drawCase(2, papersAt(fullness)).cut(`bookcase-${fullness}`)),
	),
	...drawCase(3, bottles).cut("bottles"),
	...drawCase(3, bottles, 3).cut("flasks"),
	scale: drawScale(),
	ledger: drawLedger(),
	tray: drawTray(),
	stone: drawStone(),
	...drawTable().cut("table"),
	...drawHearth().cut("hearth"),
	...drawAnvil().cut("anvil"),
	...drawBlades().cut("blades"),
	"shield-wood": drawShield("F", "E"),
	"shield-blue": drawShield("γ", "β"),
	"shield-lying": drawLying(),
	herbs: drawHerbs(),
	...drawSack().cut("sack"),
	...runners(),
	...drawMat("3", "2").cut("mat-red"),
	...drawMat("θ", "η").cut("mat-green"),
	"lantern-out": drawLantern(false),
	"lantern-lit": drawLantern(true),
};
