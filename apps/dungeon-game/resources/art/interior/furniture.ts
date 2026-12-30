/**
 * The furniture of the better homes, the bank and the workshop, on one sheet with the pieces of the
 * buildings that already trade and with the ones of the character's first room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "../item";
import type { Kit } from "../strata/kit";
import type { TileSet } from "../tiles";

import { CHEST, PLANT, RUG, SHELVES } from "../home";
import { BED } from "../item";
import { band, grain, Sketch, TILE } from "../sketch";
import { joinKits } from "../strata/kit";
import { TOWN_PALETTE } from "../town/palette";
import { ground, outline } from "../town/props";
import { SERVICE_TILES } from "../town/services";

import { SUNBEAM_COLORS } from "./church";
import { beam, HOUSEHOLD_TILES } from "./household";
import { INTERIOR_TILES } from "./tiles";

/** A wide bed with posts, a carved headboard with gold, and a quilt with a border. */
function drawGrandBed(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	beam(sketch, 8, 14, 80, 20);
	sketch.each((x, y) => {
		let top = 14 - Math.sqrt(Math.max(0, 1 - ((x - 47.5) / 34) ** 2)) * 10;
		if (x < 14 || x > 81 || y < top || y > 14) return null;
		return y < top + 2 ? "u" : "F";
	});
	sketch.fill(18, 18, 60, 2, "v").fill(18, 20, 60, 1, "w");
	sketch.fill(12, 28, 72, 58, "R").fill(12, 28, 72, 1, "g");
	for (let left of [18, 50]) {
		sketch
			.fill(left, 30, 28, 13, "V")
			.fill(left, 30, 27, 11, "g")
			.fill(left + 3, 36, 20, 1, "U");
	}
	sketch.each((x, y) => {
		if (x < 12 || x > 83 || y < 46 || y > 85) return null;
		if (y < 51) return y === 50 ? "V" : "U";
		let inset = Math.min(x - 12, 83 - x, y - 51, 85 - y);
		if (inset < 3) return inset === 2 ? "w" : "v";
		let away = Math.abs(((x - 48 + 160) % 16) - 8) + Math.abs(((y - 52) % 16) - 8);
		if (away < 2) return "u";
		if (away > 7 && away < 9) return "4";
		return x > 74 || y > 80 ? "4" : "3";
	});
	beam(sketch, 8, 84, 80, 8);
	for (let left of [6, 84]) {
		beam(sketch, left, 8, 6, 84);
		sketch.fill(left, 5, 6, 4, "v").fill(left, 5, 6, 1, "u");
	}
	return ground(outline(sketch), 48, 91, 46, 4);
}

/** The door of the vault: a wheel of steel in a round frame with bolts. */
function drawVault(): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => {
		let [across, down] = [x - 31.5, y - 31.5];
		let far = Math.hypot(across, down);
		let light = (across + down) / (far + 1);
		if (far > 31) return null;
		if (far > 30 || (far > 23 && far < 24.4)) return "0";
		if (far > 24) {
			let turn = ((Math.atan2(down, across) / Math.PI) * 6 + 12) % 1;
			if (Math.abs(turn - 0.5) < 0.16 && Math.abs(far - 27) < 2) return far > 27.8 ? "w" : "u";
			return band(
				light,
				[
					[-0.4, "6"],
					[0.6, "7"],
				],
				"8",
			);
		}
		let turn = Math.atan2(down, across);
		if (far < 4) return far < 2.6 ? "u" : "w";
		if (Math.abs(far - 12) < 1.7) return Math.abs(far - 12) < 0.9 ? "v" : "w";
		if (far < 15 && Math.abs(Math.sin(turn * 2)) * far < 1.6) return "v";
		return band(
			light + (grain(x >> 1, y >> 1, 242) - 0.5) * 0.3,
			[
				[-0.5, "U"],
				[0.2, "V"],
				[0.8, "W"],
			],
			"X",
		);
	});
}

/** The bars over the bank's counter, one tile wide, with an arch to pass money through. */
function drawGrille(hasWindow: boolean): Sketch {
	return new Sketch(TILE, TILE).each((x, y) => {
		if (y < 2) return "0";
		if (y < 6) return y === 2 ? "u" : "v";
		if (y === 6) return "0";
		if (hasWindow) {
			let arch = Math.hypot(x - 15.5, Math.min(0, y - 22));
			if (arch < 11) return null;
			if (arch < 12.4) return "v";
		}
		if (x % 8 === 3) return "u";
		return x % 8 === 4 ? "w" : null;
	});
}

/** Piles of coins, with one that rolled away. */
function drawCoins(): Sketch {
	let sketch = new Sketch();
	for (let [left, count] of [
		[4, 4],
		[13, 6],
		[22, 3],
	] as const) {
		for (let coin = 0; coin < count; coin++) {
			let y = 25 - coin * 3;
			sketch
				.fill(left - 1, y - 1, 9, 5, "0")
				.fill(left, y, 7, 3, "v")
				.fill(left, y, 7, 1, "u")
				.fill(left + 5, y + 1, 2, 2, "w");
		}
	}
	return sketch;
}

/** A bench with a vise, a plan and a piece half made. */
function drawWorkbench(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 3);
	for (let left of [8, 80]) beam(sketch, left, 34, 8, 26);
	beam(sketch, 12, 48, 72, 5);
	beam(sketch, 3, 16, 90, 14);
	sketch.fill(3, 30, 90, 6, "G").fill(3, 30, 90, 1, "H");
	sketch.fill(12, 18, 24, 10, "P").fill(12, 18, 24, 1, "N");
	for (let [x, y, width, height] of [
		[16, 21, 14, 1],
		[16, 21, 1, 5],
		[29, 21, 1, 5],
		[20, 24, 7, 1],
	] as const) {
		sketch.fill(x, y, width, height, "N");
	}
	sketch
		.fill(44, 14, 18, 11, "7")
		.fill(44, 14, 18, 2, "6")
		.fill(47, 11, 12, 4, "7")
		.fill(47, 11, 12, 1, "g")
		.fill(51, 17, 4, 5, "v");
	sketch
		.fill(74, 12, 14, 7, "8")
		.fill(74, 12, 14, 2, "7")
		.fill(78, 19, 6, 9, "8")
		.fill(86, 21, 5, 2, "6");
	sketch.fill(65, 24, 7, 2, "D").fill(68, 19, 2, 5, "D");
	return ground(outline(sketch), 48, 60, 45, 4);
}

/** Tools that hang on the wall: a hammer, a saw, tongs and a square. */
function drawTools(): Sketch {
	let sketch = new Sketch(TILE, TILE * 3);
	beam(sketch, 2, 3, 92, 4);
	sketch.fill(9, 7, 13, 6, "7").fill(9, 7, 13, 1, "g").fill(14, 13, 3, 16, "E");
	sketch.each((x, y) => {
		if (x > 28 && x < 52 && y > 8 && y < 17 - (x - 28) * 0.14) return y === 9 ? "g" : "6";
		return x > 28 && x < 50 && y === Math.floor(17 - (x - 28) * 0.14) && x % 2 === 0 ? "6" : null;
	});
	sketch.fill(52, 7, 6, 12, "F").fill(54, 10, 2, 5, ".");
	for (let step = 0; step < 20; step++) {
		let away = Math.round(Math.sin((step / 19) * Math.PI) * 3);
		sketch.fill(66 - away, 8 + step, 2, 1, "7").fill(69 + away, 8 + step, 2, 1, "6");
	}
	sketch.fill(79, 8, 3, 19, "v").fill(79, 24, 13, 3, "v").fill(79, 8, 1, 19, "u");
	return outline(sketch);
}

/** Armor half made on its stand. */
function drawArmorStand(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch
		.fill(14, 8, 4, 48, "F")
		.fill(14, 8, 1, 48, "E")
		.fill(7, 55, 18, 4, "F")
		.fill(7, 55, 18, 1, "E");
	sketch.fill(12, 5, 8, 5, "D");
	sketch.each((x, y) => {
		let across = x - 15.5;
		let half = y < 24 ? 12 : 12 - (y - 24) * 0.22;
		if (y < 14 || y > 42 || Math.abs(across) > half || (y < 18 && Math.abs(across) < 4))
			return null;
		if (y === 36 || y === 37) return "G";
		if (y > 37) return x % 5 === 0 ? "8" : "7";
		return band(
			across / half + (y - 26) * 0.02,
			[
				[-0.5, "g"],
				[0, "6"],
				[0.6, "7"],
			],
			"8",
		);
	});
	return ground(outline(sketch), 16, 58, 13, 4);
}

/** The chair of a barber, of red leather on an iron foot, seen from behind. */
function drawBarberChair(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.fill(8, 54, 16, 5, "7").fill(8, 54, 16, 1, "g").fill(14, 44, 4, 10, "6");
	sketch.fill(3, 34, 26, 10, "4").fill(3, 34, 26, 2, "3");
	for (let left of [2, 26]) sketch.fill(left, 28, 4, 9, "F").fill(left, 28, 4, 1, "E");
	sketch.each((x, y) => {
		if (x < 7 || x > 24 || y < 10 || y > 38 || (y < 12 && (x < 9 || x > 22))) return null;
		if (y < 13) return "2";
		return x < 10 || (x - 7) % 6 === 0 ? "3" : "4";
	});
	sketch.fill(11, 4, 10, 6, "3").fill(11, 4, 10, 1, "2");
	return ground(outline(sketch), 16, 59, 12, 4);
}

/** A mirror in a golden frame. */
function drawMirror(): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		let [across, down] = [(x - 31.5) / 27, (y - 15.5) / 14];
		let far = Math.hypot(across, down);
		if (far > 1) return null;
		if (far > 0.95 || (far > 0.76 && far < 0.8)) return "0";
		if (far >= 0.8) return down < 0 ? "u" : "v";
		let glint = (x + y * 1.4) % 40;
		return glint < 5 || (glint > 9 && glint < 11) ? "g" : "α";
	});
}

/** A large pot of stew on its trivet, with what it smells like. */
function drawPot(): string[] {
	let sketch = new Sketch();
	sketch.each((x, y) => {
		if (y < 13 || y > 28 || Math.hypot((x - 15.5) / 11, (y - 17) / 12) > 1) return null;
		if (y < 16) return y === 13 ? "6" : "v";
		return band(
			(x - 15.5) / 11,
			[
				[-0.5, "6"],
				[0.4, "7"],
			],
			"8",
		);
	});
	sketch.fill(2, 17, 3, 3, "7").fill(27, 17, 3, 3, "7").fill(20, 6, 2, 9, "E");
	return outline(sketch).tile();
}

/** A loom with cloth on it. */
function drawLoom(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	sketch.fill(12, 16, 40, 62, "B");
	sketch.each((x, y) => {
		if (x < 12 || x > 51 || y < 16 || y > 77) return null;
		if (y < 46) return x % 3 === 0 ? "C" : "A";
		let step = (Math.abs(((x - 12) % 12) - 6) + (y % 12)) % 12;
		return band(
			step,
			[
				[3, "u"],
				[7, "2"],
			],
			"3",
		);
	});
	beam(sketch, 6, 8, 52, 7);
	beam(sketch, 6, 76, 52, 7);
	beam(sketch, 6, 8, 6, 82);
	beam(sketch, 52, 8, 6, 82);
	beam(sketch, 4, 43, 56, 4);
	return ground(outline(sketch), 32, 90, 28, 4);
}

/** A drawing of another module as pieces of the sheet. */
function asKit(name: string, { grid, palette }: Drawing): Kit {
	let sketch = new Sketch(grid.length, grid[0]!.length).stamp(grid, 0, 0);
	return { tiles: sketch.cut(name), palette };
}

/** The new pieces that use the colors of the town. */
const PIECES: TileSet = {
	...drawGrandBed().cut("grand-bed"),
	...drawVault().cut("vault"),
	...drawGrille(false).cut("grille"),
	...drawGrille(true).cut("grille-open"),
	...drawCoins().cut("coins"),
	...drawWorkbench().cut("workbench"),
	...drawTools().cut("tools"),
	...drawArmorStand().cut("armor-stand"),
	...drawLoom().cut("loom"),
	...drawBarberChair().cut("barber-chair"),
	...drawMirror().cut("mirror"),
	stew: drawPot(),
};

/** Joins every piece that a home or a building made with them can hold. */
export function createFurniture(): Kit {
	return joinKits(
		{
			tiles: { ...INTERIOR_TILES, ...SERVICE_TILES, ...HOUSEHOLD_TILES, ...PIECES },
			palette: { ...TOWN_PALETTE, ...SUNBEAM_COLORS },
		},
		asKit("bed", BED),
		asKit("chest", CHEST),
		...SHELVES.map((shelf, fullness) => asKit(`shelf-${fullness}`, shelf)),
		asKit("plant", PLANT),
		asKit("rug", RUG),
	);
}
