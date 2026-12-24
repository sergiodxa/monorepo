/**
 * What the safe places of the dungeon, the yards of the homes, the bank and the workshop add to the
 * tiles of the town: signs, a stall for trips, a tent with its beds, a lift and a dummy to practice on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";

import { ground, outline, PROP_TILES } from "./props";

/** What each new sign shows, on a board like the ones of the town. */
const EMBLEMS = {
	bank: [
		"...0000...",
		"..0uuuu0..",
		".0uvvvvw0.",
		".0uv00vw0.",
		".0uv00vw0.",
		".0uvvvvw0.",
		"..0wwww0..",
		"...0000...",
	],
	inn: [
		"..........",
		".0......0.",
		".0.000..0.",
		".00RRR000.",
		".0yyyyyy0.",
		".0yyyyyy0.",
		".00000000.",
		".0......0.",
	],
	workshop: [
		"..000000..",
		".06677770.",
		".07777880.",
		"..000F00..",
		"....EF0...",
		"....EF0...",
		"....EF0...",
		"....000...",
	],
	lift: [
		"....00....",
		"...0uv0...",
		"..0uvvw0..",
		".000vw000.",
		"...0vw0...",
		"...0vw0...",
		"...0vw0...",
		"...0000...",
	],
} as const satisfies Record<string, Grid>;

/** A place with a sign of its own. */
export type ServiceSign = keyof typeof EMBLEMS;

/** A board that hangs from an iron arm, with an emblem on it. */
function drawSign(emblem: Grid): Grid {
	return new Sketch()
		.fill(3, 2, 26, 3, "0")
		.fill(4, 3, 24, 1, "7")
		.fill(8, 5, 1, 4, "0")
		.fill(23, 5, 1, 4, "0")
		.fill(5, 8, 22, 19, "0")
		.fill(6, 9, 20, 17, "E")
		.fill(7, 10, 18, 15, "B")
		.fill(7, 10, 18, 1, "A")
		.stamp(emblem, 11, 13)
		.tile();
}

/** Boards as they show on something small. */
function woodAt(x: number, y: number, salt: number): string {
	return grain(x >> 3, y >> 1, salt) < 0.2 ? "G" : "F";
}

/** The stall of whoever sells trips: a red awning, and maps where the other one has fruit. */
function drawTravelStall(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	for (let row = 0; row < 3; row++) {
		for (let column = 0; column < 3; column++) {
			let tile = PROP_TILES[`stall-${column}-${row}`];
			if (tile === undefined) continue;
			let red = tile.map((line) =>
				line.replace(/[αβγδε]/g, (key) => "12345"["αβγδε".indexOf(key)]!),
			);
			sketch.stamp(red, column * TILE, row * TILE);
		}
	}
	let map = [
		"000000000000000000000000",
		"0ABBBBBBBBBBBBBBBBBBBBC0",
		"0BBbbbBBBBBFFBBBBByByBC0",
		"0BbbccbBBFFBBFFBBBByBBC0",
		"0BBbcbBBFBBBBBBFFByByBC0",
		"0BBBBBFFBBBqqqBBBFBBBBC0",
		"0BBBBBBBBqqqrqqBBBBBBBC0",
		"0CCCCCCCCCCCCCCCCCCCCCC0",
		"000000000000000000000000",
	];
	sketch.fill(6, 48, 84, 12, "G").fill(6, 48, 84, 1, "H");
	sketch.stamp(map, 36, 50);
	for (let left of [9, 14, 19, 66, 71, 76, 81]) {
		sketch.fill(left, 49, 5, 11, "0").fill(left + 1, 50, 3, 9, "B");
		sketch.fill(left + 1, 50, 1, 9, "A").fill(left + 1, 54, 3, 1, left % 2 === 0 ? "3" : "γ");
	}
	return sketch;
}

/** A tent open to the front, with a bed on each side of the pole and a lantern inside. */
function drawTent(): Sketch {
	let [width, height] = [TILE * 3, TILE * 3];
	let sketch = new Sketch(height, width);
	sketch.each((x, y) => {
		let across = Math.abs(x - 47.5);
		let half = 5 + (y - 14) * 0.62;
		if (y < 14 || y > 88 || across > half) return null;
		let opening = (y - 34) * 0.6;
		if (across < opening - 1) return y > 70 ? "H" : "9";
		if (across < opening + 2) return "D";
		let fold = Math.sin(across * 0.5 + y * 0.05) * 0.5 + (x < 48 ? -0.4 : 0.4);
		if (y > 84) return "D";
		return band(
			fold,
			[
				[-0.5, "A"],
				[0.1, "B"],
				[0.6, "C"],
			],
			"D",
		);
	});
	sketch.fill(46, 4, 4, 14, "F").fill(46, 4, 1, 14, "E");
	for (let [left, isRed] of [
		[23, true],
		[52, false],
	] as const) {
		sketch
			.fill(left, 68, 21, 18, "0")
			.fill(left + 1, 69, 19, 5, "R")
			.fill(left + 1, 73, 19, 1, "V");
		sketch
			.fill(left + 1, 74, 19, 11, isRed ? "2" : "β")
			.fill(left + 1, 74, 19, 1, isRed ? "1" : "α");
		sketch.fill(left + 1, 82, 19, 3, isRed ? "4" : "δ");
	}
	sketch
		.fill(47, 32, 1, 10, "7")
		.fill(44, 42, 7, 9, "0")
		.fill(45, 43, 5, 7, "u")
		.fill(46, 44, 2, 4, "g");
	return ground(outline(sketch), 48, 88, 46, 7);
}

/** A bedroll on the floor, with its pillow. */
function drawBedroll(isRed: boolean): Sketch {
	let [light, body, dark] = isRed ? ["1", "2", "4"] : ["ζ", "η", "ι"];
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.fill(5, 6, 22, 52, "0").fill(6, 7, 20, 13, "D").fill(6, 20, 20, 36, body!);
	sketch.fill(8, 8, 16, 9, "R").fill(8, 15, 16, 2, "V").fill(6, 20, 20, 3, light!);
	for (let y of [31, 42]) sketch.fill(6, y, 20, 1, dark!);
	sketch.fill(24, 23, 2, 33, dark!).fill(6, 54, 20, 2, dark!);
	return ground(sketch, 16, 57, 15, 5);
}

/** A lift up to the surface: a frame of beams, a wheel with its ropes and a platform with a rail. */
function drawLift(): Sketch {
	let sketch = new Sketch(TILE * 4, TILE * 3);
	let beam = (left: number, top: number, width: number, height: number) => {
		sketch.each((x, y) => {
			if (x < left || x >= left + width || y < top || y >= top + height) return null;
			if (x === left || y === top) return "E";
			return x === left + width - 1 || y === top + height - 1 ? "G" : woodAt(x, y, 211);
		});
	};
	sketch.fill(16, 24, 64, 76, "9");
	sketch.each((x, y) => (x > 15 && x < 80 && y > 24 && y < 100 && y % 12 === 0 ? "8" : null));
	for (let x of [38, 57]) sketch.fill(x, 18, 1, 80, "D");
	beam(8, 14, 8, 104);
	beam(80, 14, 8, 104);
	beam(4, 10, 88, 8);
	sketch.each((x, y) => {
		let far = Math.hypot(x - 47.5, y - 17.5);
		if (far > 13) return null;
		if (far > 11.4 || far < 2) return "0";
		if (far > 8.6) return y < 16 ? "6" : "7";
		return Math.abs(Math.sin(Math.atan2(y - 17.5, x - 47.5) * 3)) < 0.3 ? "7" : "0";
	});
	beam(14, 96, 68, 7);
	sketch.fill(14, 103, 68, 10, "G");
	for (let x = 14; x < 82; x += 11) sketch.fill(x, 103, 1, 10, "H");
	for (let x of [16, 76]) beam(x, 72, 4, 26);
	for (let x of [16, 60]) beam(x, 78, 20, 4);
	return ground(outline(sketch), 48, 117, 46, 7);
}

/**
 * How far to the right the dummy leans in each of its drawings: still, hit toward the right and coming
 * back from there, and the same two toward the left. Each side is drawn, so its light stays in place.
 */
const DUMMY_LEANS = [0, 7, -3, -7, 3] as const;

/** How many drawings the dummy has. */
export const DUMMY_FRAMES = DUMMY_LEANS.length;

/** The drawings of the dummy when it is hit and when it comes back, by where the blow pushes it. */
const SWAYS = { right: [1, 2], left: [3, 4], along: [4, 2] } as const;

/**
 * The drawing of the dummy at a moment: 0 still, 1 just hit and 2 coming back. It leans away from a blow
 * from the side, and only shakes with one from above or below.
 */
export function dummyFrame(moment: 0 | 1 | 2, push: { x: number; y: number } | null): number {
	if (moment === 0) return 0;
	let sway: keyof typeof SWAYS = "along";
	if (push !== null && Math.abs(push.x) >= Math.abs(push.y) && push.x !== 0) {
		sway = push.x > 0 ? "right" : "left";
	}
	return SWAYS[sway][moment - 1]!;
}

/** A dummy of sacks and straw on a post, with a target on its chest. */
function drawDummy(lean: number): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	let at = (x: number, y: number) => x - lean * ((86 - y) / 60);
	sketch.each((x, y) => {
		let across = at(x, y) - 32;
		let light = (width: number) =>
			band(
				across / width,
				[
					[-0.45, "e"],
					[0.3, "f"],
					[0.72, "h"],
				],
				"i",
			);
		if (y > 12 && y < 32 && Math.hypot(across / 9.5, (y - 22) / 10) < 1) {
			return y === 28 || y === 29 ? "3" : light(9.5);
		}
		if (y > 37 && y < 44 && Math.abs(across) < 27) {
			if (Math.abs(across) > 23) return grain(x, y, 212) < 0.5 ? "u" : "v";
			if (Math.abs(across) > 13) return y < 40 ? "E" : "G";
		}
		if (y > 31 && y < 68) {
			let half = 14 - Math.abs(y - 48) * 0.12;
			if (Math.abs(across) < half) {
				let far = Math.hypot(across, y - 49);
				if (far < 2.5) return "3";
				if (far < 5.5) return "A";
				if (far < 8.5) return "3";
				if (y === 34 || y === 65) return "G";
				return light(half);
			}
		}
		if (y > 66 && y < 73 && Math.abs(across) < 12) return grain(x, y >> 1, 213) < 0.5 ? "u" : "v";
		if (y > 67 && y < 88 && Math.abs(across) < 3) return across < -1 ? "E" : "F";
		return null;
	});
	for (let side of [-1, 1]) {
		for (let y of [18, 19]) sketch.fill(Math.round(32 + lean * 1.1 + side * 4), y, 2, 1, "0");
	}
	sketch.fill(18, 86, 28, 4, "F").fill(18, 86, 28, 1, "E");
	return ground(outline(sketch), 32, 89, 20, 5);
}

/** A rack with a sword, an axe and a staff. */
function drawRack(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch
		.fill(6, 22, 52, 5, "F")
		.fill(6, 22, 52, 1, "E")
		.fill(6, 48, 52, 5, "F")
		.fill(6, 48, 52, 1, "E");
	sketch
		.fill(6, 14, 5, 46, "F")
		.fill(6, 14, 1, 46, "E")
		.fill(53, 14, 5, 46, "F")
		.fill(53, 14, 1, 46, "E");
	sketch
		.fill(17, 8, 4, 32, "6")
		.fill(17, 8, 1, 32, "g")
		.fill(14, 40, 10, 3, "v")
		.fill(18, 43, 2, 9, "G");
	sketch
		.fill(31, 8, 2, 44, "G")
		.fill(26, 10, 5, 13, "7")
		.fill(25, 11, 1, 11, "g")
		.fill(33, 12, 3, 7, "7");
	sketch.fill(44, 12, 3, 40, "E").fill(43, 6, 5, 6, "!").fill(44, 6, 2, 2, "g");
	return ground(outline(sketch), 32, 59, 30, 4);
}

/** The new tiles, all in the colors of the town. */
export const SERVICE_TILES: TileSet = {
	...Object.fromEntries(
		Object.entries(EMBLEMS).map(([name, emblem]) => [`sign-${name}`, drawSign(emblem)]),
	),
	...drawTravelStall().cut("stall-travel"),
	...drawTent().cut("tent"),
	...drawBedroll(true).cut("bedroll-0"),
	...drawBedroll(false).cut("bedroll-1"),
	...drawLift().cut("lift"),
	...DUMMY_LEANS.reduce<Record<string, Grid>>(
		(tiles, lean, moment) => Object.assign(tiles, drawDummy(lean).cut(`dummy-${moment}`)),
		{},
	),
	...drawRack().cut("rack"),
};
