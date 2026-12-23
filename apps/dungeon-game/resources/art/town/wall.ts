/**
 * The stone wall around the town as 32 by 32 tiles, seen from the south and from above as the houses
 * are: the tall outer face of its lower side, the way along its top between two battlements, round
 * towers with pointed roofs, and the house over the closed gate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { flip } from "../sprite";

/** How many pixels a stretch of wall goes on for before it repeats. */
const REPEAT = TILE * 4;

/** The heights of the wall along the bottom, from the back of its top down to the ground. */
const BOTTOM = { parapet: 18, way: 38, teeth: 56, corbel: 68, height: TILE * 5 } as const;

/** The keys of the stone from light to dark. */
const STONE = ["R", "U", "V", "W", "X", "Y", "T"] as const;

/** A key of the stone by how dark it is; what falls outside takes the nearest one. */
function stone(shade: number): string {
	return STONE[Math.max(0, Math.min(STONE.length - 1, Math.round(shade)))]!;
}

/** Large worn stones in courses, by how dark they are around a middle tone, or null in a joint. */
function blockAt(x: number, y: number, around: number, salt = 0): number | null {
	let course = Math.floor(y / 12);
	let line = y - course * 12;
	let shift = Math.floor(grain(course, 7, 161 + salt) * 8) * 4;
	let along = (((x + shift) % around) + around) % around;
	let start = 0;
	let index = 0;
	while (start < around) {
		let width = 20 + Math.floor(grain(index, course, 162 + salt) * 4) * 4;
		if (around - start - width < 18) width = around - start;
		if (along < start + width) {
			let left = along - start;
			let right = start + width - 1 - along;
			if (line === 11 || right === 0) return null;
			let isCorner = (left < 1 || right < 2) && (line < 1 || line > 9);
			if (isCorner && grain(index, course, 163) > 0.35) return null;
			let tone = band(
				grain(index, course, 164 + salt),
				[
					[0.28, "a"],
					[0.8, "b"],
				],
				"c",
			);
			let base = { a: 2.4, b: 3, c: 3.7 }[tone]!;
			if (line === 0 || left === 0) return base - 1;
			if (line === 10 || right === 1) return base + 1;
			return grain(x >> 1, y, 165) > 0.95 ? base + 1 : base;
		}
		start += width;
		index++;
	}
	return null;
}

/** The outer face of the wall at a pixel, with its slits, its moss and the damp at its foot. */
function faceAt(x: number, y: number, foot: number): string {
	let block = blockAt(x, y, REPEAT);
	let toFoot = foot - y;
	let moss = toFoot - grain(x >> 2, 3, 166) * 5;
	if (moss < 0 && grain(x >> 1, y >> 1, 167) > 0.3) {
		return band(
			grain(x >> 1, y, 168),
			[
				[0.3, "K"],
				[0.75, "L"],
			],
			"M",
		);
	}
	if (block === null) return "T";
	return stone(block + (toFoot < 26 ? 0.8 : 0));
}

/** The paving of the way along the top of the wall. */
function wayAt(x: number, y: number): string {
	let row = Math.floor(y / 11);
	let along = (x + row * 13) % 32;
	if (y % 11 === 0 || along === 0) return "W";
	if (y % 11 === 1 || along === 1) return "U";
	return grain(x >> 1, y >> 1, 169) > 0.93 ? "W" : "V";
}

/** Whether a tooth of the battlements stands at a place along the wall, and how far in it is. */
function toothAt(along: number): number | null {
	let place = ((along % 32) + 32) % 32;
	return place < 20 ? place : null;
}

/** The top and the outer face of the wall along the bottom, whose back starts at a height. */
function bottomAt(x: number, y: number, height: number): string {
	let { corbel, parapet, teeth, way } = BOTTOM;
	let tooth = toothAt(x + 26);
	if (y < parapet) {
		if (tooth === null) {
			if (y < 7) return ".";
			if (y === 7) return "0";
			if (y < 10) return "U";
			return y === parapet - 1 ? "0" : "X";
		}
		if (y === 0 || tooth === 0 || tooth === 19) return "0";
		if (y < 7) return tooth < 3 || y < 2 ? "R" : "U";
		if (y === 7) return "Y";
		if (y === parapet - 1) return "0";
		return tooth > 16 ? "Y" : "X";
	}
	if (y < parapet + 4) return "Y";
	if (tooth !== null && y >= way && y < teeth) {
		if (y === way || tooth === 0 || tooth === 19) return "0";
		if (y < way + 8) return tooth < 3 || y < way + 2 ? "R" : "U";
		if (y === way + 8) return "V";
		return tooth > 16 ? "Y" : "W";
	}
	if (y < teeth - 8) return wayAt(x, y);
	if (y < teeth)
		return y === teeth - 8
			? "Y"
			: band(
					y - teeth + 8,
					[
						[3, "U"],
						[4, "V"],
					],
					"W",
				);
	if (y < teeth + 5) return y === teeth ? "U" : (y === teeth + 4 && "T") || "V";
	if (y < corbel + 4) {
		let step = (x + 4) % 16;
		if (step < 8) {
			let round = y > corbel ? Math.abs(step - 3.5) > 7 - (y - corbel) * 1.5 : false;
			if (!round) return step === 0 || step === 7 ? "0" : (step < 3 && "U") || "W";
		}
		return y < corbel - 2 ? "0" : "T";
	}
	if (y < corbel + 9) return y < corbel + 7 ? "T" : faceShade(x, y, height);
	return y === height - 1 ? "0" : faceAt(x, y, height);
}

/** The outer face where the battlements leave it in the shade. */
function faceShade(x: number, y: number, height: number): string {
	let block = blockAt(x, y, REPEAT);
	return block === null || y > height ? "T" : stone(block + 1.4);
}

/** A slit to shoot from, in a frame of lighter stones. */
function carveSlit(sketch: Sketch, x: number, y: number): void {
	sketch
		.fill(x - 5, y - 3, 12, 28, "Y")
		.fill(x - 4, y - 2, 10, 26, "V")
		.fill(x - 4, y - 2, 10, 1, "U");
	sketch
		.fill(x - 1, y, 4, 22, "0")
		.fill(x - 3, y + 8, 8, 4, "0")
		.fill(x - 1, y, 1, 22, "Y");
}

/** The wall along the bottom, four tiles long, with a slit in it. */
function drawBottom(): Sketch {
	let sketch = new Sketch(BOTTOM.height, REPEAT);
	sketch.each((x, y) => bottomAt(x, y, BOTTOM.height));
	carveSlit(sketch, 63, 92);
	return sketch;
}

/** A tooth of a side wall seen from above, by the pixel from its back corner. */
function sideTooth(across: number, down: number, width: number): string | null {
	if (across < 0 || across >= width || down < 0 || down >= 24) return null;
	if (across === 0 || across === width - 1 || down === 0 || down === 23) return "0";
	if (down < 15) return across < 3 || down < 2 ? "R" : "U";
	if (down === 15) return "V";
	return across > width - 4 ? "Y" : "X";
}

/** The top of the wall on the left, two tiles across and four long: a way between two battlements. */
function drawSide(): Sketch {
	return new Sketch(REPEAT, TILE * 2).each((x, y) => {
		if (x === 63) return "0";
		let down = y % 32;
		let outer = sideTooth(x, down, 17);
		let inner = sideTooth(x - 46, down, 17);
		if (outer !== null) return outer;
		if (inner !== null) return inner;
		if (x < 15)
			return x === 0
				? "0"
				: band(
						x,
						[
							[2, "U"],
							[11, "W"],
							[14, "X"],
						],
						"Y",
					);
		if (x > 47)
			return band(
				x,
				[
					[50, "Y"],
					[59, "W"],
				],
				"X",
			);
		if (x < 20) return "Y";
		return wayAt(y + 8, x - 20);
	});
}

/** What makes a round tower: its width at the body, and where its head, its eaves and its tip are. */
interface TowerShape {
	width: number;
	height: number;
	/** The middle of the tower across the drawing. */
	middle: number;
	half: number;
	tip: number;
	eaves: number;
	head: number;
}

const TOWER: TowerShape = {
	width: TILE * 4,
	height: TILE * 10,
	middle: 64,
	half: 41,
	tip: 26,
	eaves: 136,
	head: 170,
};

/** How dark a round surface is by how far across it a pixel is, from -1 to 1, lit from the left. */
function roundShade(across: number): number {
	let limits = [-0.62, -0.1, 0.3, 0.62, 0.84];
	let tones = [1, 0, 1, 2, 3, 4];
	if (across < -0.86) return 2;
	return tones[limits.filter((limit) => across >= limit).length]!;
}

/** A round tower with its head and its blue pointed roof. */
function drawTower(shape: TowerShape = TOWER): Sketch {
	let { eaves, half, head, height, middle, tip, width } = shape;
	let sketch = new Sketch(height, width);
	let roofHalf = half + 13;
	sketch.each((x, y) => {
		let off = x - middle + 0.5;
		let share = (y - tip) / (eaves - tip);
		let reach = roofHalf * (share * 0.82 + share ** 3 * 0.18);
		let sag = (radius: number, depth: number) =>
			Math.sqrt(Math.max(0, 1 - (off / radius) ** 2)) * depth;
		let hem = eaves + sag(roofHalf, 15);
		if (y >= tip && Math.abs(off) <= (y > eaves ? roofHalf : reach) && y <= hem) {
			if (Math.abs(off) > (y > eaves ? roofHalf : reach) - 1.2 || y > hem - 1.2) return "0";
			if (y > hem - 4) return off < 0 ? "v" : "w";
			if (y > hem - 5) return "ε";
			let across = off / Math.max(1, y > eaves ? roofHalf : reach);
			let tone = roundShade(across);
			let level = y - sag(roofHalf, 15) * Math.max(0, share);
			let row = Math.floor(level / 9);
			let line = level - row * 9;
			let turn = Math.asin(Math.max(-1, Math.min(1, across))) * 5 + (row % 2) * 0.5;
			let place = turn - Math.floor(turn);
			if (line < 1.2) tone += 1.2;
			else if (place < 0.1) tone += 1;
			else if (line > 6 && place < 0.55) tone -= 0.6;
			return ["α", "β", "γ", "δ", "ε"][Math.max(0, Math.min(4, Math.round(tone + 0.6)))]!;
		}
		let wide = half + 7;
		let headFoot = head + sag(wide, 12);
		if (y > eaves && y <= headFoot && Math.abs(off) <= wide) {
			if (Math.abs(off) > wide - 1.2 || y > headFoot - 1.2) return "0";
			let across = off / wide;
			let shade = roundShade(across) + 1.2;
			let under = y - eaves - sag(wide, 15);
			if (under < 6) return "T";
			if (y > headFoot - 5) return stone(shade - 0.6);
			let block = blockAt(
				Math.round(Math.asin(across) * 44 + 200),
				Math.round(y - sag(wide, 12)),
				128,
				3,
			);
			return block === null ? "T" : stone(block + shade - 2);
		}
		let foot = height - 13 + sag(half, 12);
		if (y > head && y <= foot && Math.abs(off) <= half) {
			if (Math.abs(off) > half - 1.2 || y > foot - 1.2) return "0";
			let across = off / half;
			let shade = roundShade(across);
			let under = y - head - sag(half + 7, 12);
			if (under < 5) return "T";
			let turn = Math.round(Math.asin(across) * 40 + 200);
			let toFoot = foot - y;
			if (toFoot < 5 + grain(x >> 2, 5, 166) * 15 && grain(x >> 1, y >> 1, 167) > 0.3) {
				return band(
					grain(x >> 1, y, 168) + shade * 0.12,
					[
						[0.35, "K"],
						[0.8, "L"],
					],
					"M",
				);
			}
			let block = blockAt(turn, Math.round(y - sag(half, 12)), 128, 5);
			if (block === null) return "T";
			return stone(block + shade - 1 + (under < 9 ? 1.4 : 0));
		}
		return null;
	});
	sketch
		.fill(middle - 1, tip - 22, 2, 26, "0")
		.fill(middle - 2, tip - 24, 4, 4, "0")
		.fill(middle - 1, tip - 23, 2, 2, "u");
	sketch.stamp(
		[
			"0000.......",
			"0δγγ000000.",
			"0δγβββββγ0.",
			"0δγβββγγ0..",
			"0δγββββγγ0.",
			"0δγγ000000.",
			"0000.......",
		],
		middle + 1,
		tip - 18,
	);
	for (let [x, y] of [
		[-14, head + 24],
		[16, head + 72],
	] as const)
		carveSlit(sketch, middle + x, y + 10);
	carveWindow(sketch, middle, eaves + 22);
	return sketch;
}

/** A small arched window in the head of a tower. */
function carveWindow(sketch: Sketch, middle: number, y: number): void {
	sketch.each((x, line) => {
		let off = Math.abs(x - middle + 0.5);
		let down = line - y;
		if (down < 0 || down > 20) return null;
		let reach = down < 7 ? Math.sqrt(49 - (7 - down) ** 2) : 7;
		if (off > reach) return null;
		if (off > reach - 1.5 || down > 18) return "V";
		if (off > reach - 2.5 || down > 17) return "0";
		return off < 1 || down === 10 ? "0" : (down < 7 && "N") || "O";
	});
}

/** The size of the gatehouse, and where its battlements are over the ones of the wall. */
const GATE = { width: TILE * 8, height: TILE * 7, top: 14, side: 14 } as const;

/** The house over the gate, eight tiles wide and seven high: battlements, banners and the closed doors. */
function drawGatehouse(): Sketch {
	let { height, side, top, width } = GATE;
	let sketch = new Sketch(height, width);
	sketch.each((x, y) => {
		if (x < side || x >= width - side || y < top) return null;
		let key = bottomAt(x + 10, y - top, height - top);
		if (key === ".") return null;
		return x === side || x === width - side - 1 ? "0" : key;
	});
	let middle = width / 2;
	let spring = height - 62;
	sketch.each((x, y) => {
		let far = Math.hypot(x - middle + 0.5, Math.min(0, y - spring) * 1.05);
		if (y < spring - 60 || far > 57) return null;
		if (far > 56) return "0";
		if (far > 44) {
			let turn =
				y < spring ? (Math.atan2(spring - y, x - middle + 0.5) / Math.PI) * 11 : (y - spring) / 13;
			let part = turn - Math.floor(turn);
			if (part < 0.09) return "T";
			let isKey = y < spring && Math.floor(turn) === 5;
			if (isKey) return far > 54 ? "u" : "v";
			return stone((x < middle ? 1.4 : 2.4) + (far > 54 ? -1 : 0) + (far < 46 ? 1.6 : 0));
		}
		if (far > 43) return "0";
		if (far > 36) return y < spring && far > 39 ? "T" : (x < middle && "Y") || "T";
		if (far > 35) return "0";
		return doorAt(x - middle, y - spring);
	});
	sketch
		.fill(middle - 58, height - 7, 116, 7, "0")
		.fill(middle - 57, height - 6, 114, 5, "V")
		.fill(middle - 57, height - 6, 114, 1, "R");
	for (let x of [middle - 76, middle + 60]) drawBanner(sketch, x, top + 74);
	drawCrest(sketch, middle, top + 58);
	return sketch;
}

/** The oak leaves of the gate, and the iron grille lowered over their upper half. */
function doorAt(x: number, y: number): string {
	let grille = y < 22;
	let bar = (((x + 64) % 12) + 12) % 12;
	let cross = (((y + 60) % 12) + 12) % 12;
	if (grille && bar <= 3) {
		if (bar === 3) return "0";
		return bar === 0 ? "6" : "7";
	}
	if (y >= 22 && y < 28 && bar < 4) {
		let point = y - 22;
		if (bar >= point / 2 && bar < 4 - point / 2) return bar < 2 ? "6" : "7";
	}
	if (grille && y < 20 && cross < 4) return cross === 3 ? "0" : (cross === 0 && "6") || "7";
	if (x === 0 || x === -1) return "0";
	if (y > 34 && y < 42) {
		if (y === 35 || y === 41) return "0";
		return (((x + 60) % 10) + 10) % 10 === 4 ? "6" : (y === 36 && "7") || "8";
	}
	if (Math.hypot(Math.abs(x) - 7, y - 48) < 4.2)
		return Math.hypot(Math.abs(x) - 7, y - 48) < 2 ? "0" : "u";
	let plank = (((x + 60) % 9) + 9) % 9;
	if (plank === 0) return "H";
	let wood = grain((x + 60) >> 1, (y + 70) >> 4, 170) > 0.8 ? "G" : "F";
	if (y < 26) return plank === 1 ? "F" : (wood === "F" && "G") || "H";
	return plank === 1 ? "E" : wood;
}

/** A long blue banner of the town with a golden tower. */
function drawBanner(sketch: Sketch, left: number, top: number): void {
	sketch
		.fill(left - 2, top, 22, 4, "0")
		.fill(left - 1, top + 1, 20, 2, "w")
		.fill(left - 1, top + 1, 20, 1, "u");
	sketch.each((x, y) => {
		let [across, down] = [x - left, y - top - 4];
		if (across < 0 || across > 17 || down < 0) return null;
		let end = 58 - Math.abs(across - 8.5);
		if (down > end) return null;
		if (across === 0 || across === 17 || down > end - 1) return "0";
		if (across < 3 || across > 14 || down > end - 3) return across < 9 ? "u" : "v";
		if (down < 3) return "ε";
		return band(
			(across + (down >> 4)) % 6,
			[
				[2, "β"],
				[5, "γ"],
			],
			"δ",
		);
	});
	sketch.stamp(
		["u.uu.u", "uuuuuv", ".uuuv.", ".u00v.", ".uuuv.", ".uuuv.", ".u00v.", "uu00vv", "uuuuvv"],
		left + 6,
		top + 22,
	);
}

/** The arms of the town over the arch. */
function drawCrest(sketch: Sketch, middle: number, top: number): void {
	sketch.each((x, y) => {
		let across = x - middle + 0.5;
		let down = y - top;
		if (down < 0 || down > 28) return null;
		let reach = down < 15 ? 12 : 12 * Math.sqrt(Math.max(0, 1 - ((down - 15) / 14) ** 2));
		if (Math.abs(across) > reach) return null;
		if (Math.abs(across) > reach - 1.2 || down < 1 || down > 27) return "0";
		if (Math.abs(across) > reach - 3 || down < 3) return across < 0 ? "u" : "v";
		return across < 0 === down < 14 ? "β" : "R";
	});
}

/** A torch in its iron ring, and apart from it the flame it has at night. */
function drawTorch(): string[] {
	return new Sketch()
		.fill(14, 14, 5, 15, "0")
		.fill(15, 15, 3, 13, "F")
		.fill(15, 15, 1, 13, "E")
		.fill(12, 18, 9, 4, "0")
		.fill(13, 19, 7, 2, "7")
		.tile();
}

/** The flame of a torch. */
function drawFlame(): string[] {
	let flame = [
		"....0....",
		"...0y0...",
		"..0yx0...",
		"..0xux0..",
		".0yxuxy0.",
		".0xuuux0.",
		".0xuAux0.",
		"..0xuu0..",
		"...000...",
	];
	return new Sketch().stamp(flame, 12, 5).tile();
}

/** A leaf of the ivy at a pixel. */
function leafAt(x: number, y: number): string {
	return band(
		grain(x, y, 175),
		[
			[0.14, "I"],
			[0.42, "J"],
			[0.75, "K"],
		],
		"L",
	);
}

/** Ivy that hangs from the battlements down the face of the wall, three tiles high. */
function drawIvy(variant: number): Sketch {
	return new Sketch(TILE * 3, TILE).each((x, y) => {
		let end = 26 + variant * 14 + grain((x >> 2) + variant * 9, 1, 173) * 46;
		let sway = Math.sin(y / (9 + variant) + variant * 2) * 3;
		let isBare = Math.abs(x - 16 + sway) > 14 - y / 9;
		if (y > end || isBare || grain(x >> 1, (y >> 1) + variant * 40, 174) > 0.82) return null;
		return leafAt(x, y);
	});
}

/** The middle, the height and the half width of every clump of a patch, in pixels. */
const CLUMPS: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>> = [
	[
		[20, 24, 15],
		[44, 13, 14],
	],
	[[14, 9, 11]],
	[
		[34, 38, 18],
		[16, 17, 13],
		[54, 11, 8],
	],
	[
		[24, 14, 20],
		[50, 7, 11],
	],
];

/** Ivy that climbs from the foot of the wall, two tiles by two. */
function drawClimber(variant: number): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => {
		let up = TILE * 2 - y;
		let grows = CLUMPS[variant]!.some(([middle, height, half]) => {
			let share = Math.abs(x - middle) / half;
			let ragged = grain(x >> 1, variant, 177) * 6;
			return share < 1 && up < height * (1 - share ** 2) + ragged * (1 - share);
		});
		if (!grows || grain(x >> 1, y >> 1, 178 + variant) > 0.86) return null;
		return up < 5 && grain(x, y, 179) > 0.4 ? "M" : leafAt(x, y);
	});
}

/** The shadow of a wall on the ground beside it, wider on the side away from the light. */
function drawShade(width: number): string[] {
	return new Sketch()
		.each((x, y) => (x < width + (grain(0, y >> 3, 176) > 0.5 ? 1 : 0) ? "_" : null))
		.tile();
}

/** The shadow behind the wall along the bottom, on the ground next to its back. */
function drawBehind(): string[] {
	return new Sketch()
		.each((x, y) => (y > 21 - (grain(x >> 3, 0, 180) > 0.5 ? 1 : 0) ? "_" : null))
		.tile();
}

/** A layer of the shade over the way into the gate, with a soft edge. Several make it darker. */
function drawPassage(): string[] {
	return new Sketch().each((x, y) => (y > 5 || (x + y) % 2 === 0 ? "_" : null)).tile();
}

/** Every tile of something that comes in several shapes. */
function variants(count: number, name: string, draw: (variant: number) => Sketch): TileSet {
	return Object.assign(
		{},
		...Array.from({ length: count }, (_, index) => draw(index).cut(`${name}-${index}`)),
	) as TileSet;
}

/** How many shapes of ivy hang from the wall and climb it. */
export const WALL_VARIANTS = { ivy: 3, climber: CLUMPS.length } as const;

/** The tiles of the wall. */
export const WALL_TILES: TileSet = {
	...drawSide().cut("wall-side"),
	...drawBottom().cut("wall-bottom"),
	...drawTower().cut("tower"),
	...drawGatehouse().cut("gatehouse"),
	...variants(WALL_VARIANTS.ivy, "wall-ivy", drawIvy),
	...variants(WALL_VARIANTS.climber, "wall-climber", drawClimber),
	"wall-torch": drawTorch(),
	"lit-wall-torch": drawFlame(),
	"wall-shade": drawShade(20),
	"wall-shade-e": flip(drawShade(8)),
	"wall-behind": drawBehind(),
	"passage-shade": drawPassage(),
};
