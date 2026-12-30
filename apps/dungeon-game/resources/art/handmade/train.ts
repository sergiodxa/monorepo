/**
 * The train of the mine that left its rails: the engine on its last few sleepers, a wagon over the ore it spilled and
 * another one with its wheels up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../sketch";

import type { Scenery } from "./scenery";
import type { Material, Relief } from "./sculpture";

import { ball, disc, isCracked, panel, plate, rod, Sculpture, turned, worked } from "./sculpture";

/** What the train is made of. */
const MATERIALS = {
	iron: ["#1d1a26", "#33303f", "#4d4a5c", "#6b697c", "#9291a2", "#c4c4cf"],
	red: ["#2a1016", "#4c1a1e", "#742a26", "#9c4030", "#c1623e", "#e0935c"],
	brass: ["#33200f", "#5e3d18", "#8f6424", "#bd8d36", "#e2bb58", "#fbe59a"],
	wood: ["#24160f", "#3f281a", "#5d3e26", "#7d5734", "#a07746", "#c39c62"],
	ore: ["#151320", "#282538", "#3f3b55", "#5d5878", "#8a83a6", "#cfc6ea"],
	dark: ["#07060c", "#0b0912", "#100d18", "#15121f", "#1b1727", "#221d30"],
} as const satisfies Record<string, Material>;

/** Leaves rust and dents on a metal. */
function worn(relief: Relief, salt: number): Relief {
	return worked(relief, (x, y, light) => {
		let spot = grain(x >> 2, y >> 2, salt);
		if (spot > 0.9) return light - 0.2;
		return spot < 0.05 ? light + 0.12 : light;
	});
}

/** How far the engine leans, and around which point. */
const LEAN = { x: 128, y: 118, degrees: -5 } as const;

/** A wheel with spokes, seen from its side. */
function addWheel(
	drawing: Sculpture,
	x: number,
	y: number,
	radius: number,
	degrees: number = LEAN.degrees,
): void {
	let lean = (relief: Relief) => turned(relief, LEAN, degrees);
	drawing.add("iron", lean(ball({ x, y }, radius)));
	drawing.add("dark", lean(disc({ x, y }, radius - 4, radius - 4, 0.6)), false);
	for (let spoke = 0; spoke < 4; spoke++) {
		let angle = (spoke * Math.PI) / 4 + 0.3;
		let [across, down] = [Math.cos(angle) * (radius - 3), Math.sin(angle) * (radius - 3)];
		let bar = rod({ x: x - across, y: y - down }, { x: x + across, y: y + down }, 1.6);
		drawing.add("iron", lean(bar), false);
	}
	drawing.add("brass", lean(ball({ x, y }, 4.5)));
}

/** Draws the engine, which came to rest against the corner with its front down. */
function drawEngine(): Sculpture {
	let drawing = new Sculpture(8, 4, MATERIALS);
	let add = (material: keyof typeof MATERIALS, relief: Relief, hasOutline = true) =>
		drawing.add(material, turned(relief, LEAN, LEAN.degrees), hasOutline);
	add(
		"wood",
		panel({ x: 34, y: 92 }, 206, 10, (_, y) => 0.6 - y * 0.04),
	);
	add(
		"red",
		panel({ x: 26, y: 86 }, 216, 9, (_, y) => (y < 3 ? 0.85 : 0.5)),
	);
	add("iron", worn(rod({ x: 58, y: 24 }, { x: 58, y: 48 }, 8, 7), 3));
	add(
		"iron",
		worn(
			plate(
				[
					{ x: 45, y: 11 },
					{ x: 71, y: 11 },
					{ x: 66, y: 27 },
					{ x: 50, y: 27 },
				],
				(x) => 0.75 - Math.abs(x - 54) * 0.025,
			),
			4,
		),
	);
	add("dark", disc({ x: 58, y: 12 }, 11, 3, 0.4));
	add("brass", ball({ x: 104, y: 40 }, 13, 15));
	add(
		"brass",
		panel({ x: 90, y: 43 }, 28, 6, (x) => 0.9 - Math.abs(x - 10) * 0.03),
	);
	add("iron", worn(rod({ x: 34, y: 66 }, { x: 178, y: 66 }, 25), 5));
	for (let x of [70, 100, 130, 158]) {
		add(
			"brass",
			panel({ x, y: 42 }, 5, 49, (_, y) => 0.95 - (y / 49) * 0.85),
			false,
		);
	}
	for (let x of [48, 52]) add("dark", panel({ x, y: 43 }, 1, 47, 0.5), false);
	for (let bolt = 0; bolt < 6; bolt++) {
		add("iron", ball({ x: 41, y: 48 + bolt * 7 }, 2), false);
	}
	add("iron", ball({ x: 33, y: 66 }, 10, 24));
	add("brass", ball({ x: 30, y: 66 }, 5, 7));
	add("brass", ball({ x: 34, y: 36 }, 8, 8));
	add("dark", disc({ x: 32, y: 36 }, 5, 5, 0.5), false);
	add("iron", rod({ x: 74, y: 56 }, { x: 178, y: 56 }, 2));
	add(
		"red",
		worn(
			panel({ x: 172, y: 24 }, 62, 68, (x, y) => (x < 4 ? 0.8 : 0.62 - y * 0.003)),
			6,
		),
	);
	add("dark", panel({ x: 182, y: 34 }, 19, 21, 0.5));
	add("dark", panel({ x: 207, y: 34 }, 19, 21, 0.5));
	for (let x of [184, 209]) add("ore", rod({ x, y: 51 }, { x: x + 10, y: 37 }, 1.3), false);
	add("brass", panel({ x: 178, y: 62 }, 50, 2, 0.8), false);
	add("brass", panel({ x: 178, y: 84 }, 50, 2, 0.7), false);
	add(
		"red",
		plate(
			[
				{ x: 164, y: 24 },
				{ x: 172, y: 13 },
				{ x: 234, y: 13 },
				{ x: 242, y: 24 },
			],
			(_, y) => 1.1 - (y - 12) * 0.05,
		),
	);
	add(
		"iron",
		plate(
			[
				{ x: 30, y: 92 },
				{ x: 44, y: 92 },
				{ x: 44, y: 118 },
				{ x: 10, y: 118 },
			],
			(x) => (Math.floor(x / 5) % 2 === 0 ? 0.7 : 0.25),
		),
	);
	addWheel(drawing, 60, 108, 11);
	for (let x of [96, 136, 176]) addWheel(drawing, x, 103, 17);
	addWheel(drawing, 218, 107, 12);
	add("iron", rod({ x: 92, y: 109 }, { x: 180, y: 109 }, 3));
	drawing.shade(disc({ x: 130, y: 116 }, 124, 12, 1));
	return drawing;
}

/** Draws a heap of ore by the middle of each piece and how large it is. */
function addOre(
	drawing: Sculpture,
	pieces: ReadonlyArray<readonly [number, number, number]>,
): void {
	for (let [x, y, size] of pieces) {
		let facet = (relief: Relief) =>
			worked(relief, (px, py, light) => light + ((px - x) * 0.6 + (py - y) < 0 ? 0.12 : -0.14));
		drawing.add("ore", facet(ball({ x, y }, size, size * 0.8)));
	}
}

/** Draws the wagon that is still on its wheels, crooked, over the ore that fell out of it. */
function drawWagon(): Sculpture {
	let drawing = new Sculpture(4, 3, MATERIALS);
	let around = { x: 64, y: 70 };
	let add = (material: keyof typeof MATERIALS, relief: Relief, hasOutline = true) =>
		drawing.add(material, turned(relief, around, 7), hasOutline);
	addOre(drawing, [
		[36, 27, 11],
		[54, 21, 12],
		[74, 20, 11],
		[91, 26, 10],
		[64, 28, 12],
	]);
	let side = plate(
		[
			{ x: 14, y: 28 },
			{ x: 114, y: 28 },
			{ x: 102, y: 74 },
			{ x: 26, y: 74 },
		],
		(_, y) => 0.72 - (y - 28) * 0.007,
	);
	add(
		"wood",
		worked(
			side,
			(x, y, light) =>
				light - (y % 12 === 4 ? 0.3 : 0) - grain(x >> 3, Math.floor(y / 12), 9) * 0.14,
		),
	);
	add(
		"iron",
		worn(
			plate(
				[
					{ x: 10, y: 24 },
					{ x: 118, y: 24 },
					{ x: 117, y: 32 },
					{ x: 11, y: 32 },
				],
				(_, y) => 1.05 - (y - 24) * 0.08,
			),
			8,
		),
	);
	for (let x of [34, 88]) {
		add(
			"iron",
			panel({ x, y: 30 }, 7, 45, (across) => 0.78 - across * 0.07),
		);
		for (let y of [38, 52, 66]) add("iron", ball({ x: x + 3.5, y }, 2), false);
	}
	add("iron", panel({ x: 22, y: 73 }, 84, 6, 0.42));
	for (let x of [40, 88]) addWheel(drawing, x, 80, 12, 0);
	addOre(drawing, [
		[14, 86, 8],
		[118, 84, 7],
		[64, 89, 5],
	]);
	drawing.shade(disc({ x: 64, y: 86 }, 62, 9, 1));
	return drawing;
}

/** Draws the wagon that turned over: its bottom, its axles and its four wheels up. */
function drawTurned(): Sculpture {
	let drawing = new Sculpture(4, 3, MATERIALS);
	let around = { x: 64, y: 60 };
	let add = (material: keyof typeof MATERIALS, relief: Relief, hasOutline = true) =>
		drawing.add(material, turned(relief, around, -6), hasOutline);
	let back = plate(
		[
			{ x: 26, y: 34 },
			{ x: 102, y: 34 },
			{ x: 108, y: 58 },
			{ x: 20, y: 58 },
		],
		0.62,
	);
	add(
		"wood",
		worked(
			back,
			(x, y, light) =>
				light - (Math.floor(x) % 15 === 0 ? 0.32 : 0) - (isCracked(x, y, 4) ? 0.3 : 0),
		),
	);
	let front = plate(
		[
			{ x: 20, y: 58 },
			{ x: 108, y: 58 },
			{ x: 118, y: 88 },
			{ x: 10, y: 88 },
		],
		(_, y) => 0.45 - (y - 58) * 0.006,
	);
	add(
		"wood",
		worked(front, (_, y, light) => light - (y % 11 === 3 ? 0.2 : 0)),
	);
	add(
		"iron",
		panel({ x: 8, y: 84 }, 112, 7, (_, y) => 0.6 - y * 0.06),
	);
	for (let y of [39, 53]) add("iron", rod({ x: 22, y }, { x: 106, y }, 3));
	for (let [x, y] of [
		[26, 28],
		[102, 28],
		[22, 45],
		[106, 45],
	] as const)
		addWheel(drawing, x, y, 11, 0);
	addOre(drawing, [
		[120, 86, 7],
		[108, 90, 5],
	]);
	drawing.shade(disc({ x: 64, y: 88 }, 63, 7, 1));
	return drawing;
}

/** How far down the rails are at a point along them: straight from the door, and then bent where the train left them. */
function railAt(x: number): number {
	let bent = Math.max(0, x - 170) / 150;
	return 40 + bent * bent * 62;
}

/** Draws the rails from the door to where they end, broken. */
function drawRails(): Sculpture {
	let drawing = new Sculpture(11, 5, MATERIALS);
	for (let sleeper = 0; sleeper < 13; sleeper++) {
		let x = 12 + sleeper * 26;
		if (sleeper === 5 || sleeper === 9) continue;
		let y = railAt(x);
		let askew = sleeper > 6 ? (grain(sleeper, 3, 5) - 0.5) * 40 : (grain(sleeper, 3, 5) - 0.5) * 6;
		let beam = panel(
			{ x: x - 6, y: y - 10 },
			12,
			48,
			(across) => 0.62 - across * 0.03 - grain(sleeper, 1, 8) * 0.2,
		);
		drawing.add("wood", turned(beam, { x, y: y + 14 }, askew));
	}
	for (let rail of [0, 26]) {
		let end = rail === 0 ? 322 : 292;
		let isMissing = (x: number) => rail === 26 && x > 128 && x < 158;
		drawing.add("iron", (x, y) => {
			let off = y - railAt(x) - rail;
			return x > end || isMissing(x) || off < 0 || off >= 6 ? null : 0.98 - off * 0.13;
		});
	}
	drawing.add("iron", rod({ x: 126, y: 84 }, { x: 160, y: 104 }, 3));
	return drawing;
}

/** The train, off its rails. */
export const TRAIN: Scenery = {
	flat: [{ name: "rails", column: 0, row: 5, columns: 11, rows: 5, draw: drawRails }],
	stands: [
		{ name: "wagon", column: 13, row: 2, columns: 4, rows: 3, draw: drawWagon },
		{ name: "turned", column: 1, row: 8, columns: 4, rows: 3, draw: drawTurned },
		{ name: "engine", column: 11, row: 7, columns: 8, rows: 4, draw: drawEngine },
	],
	lamps: [],
};
