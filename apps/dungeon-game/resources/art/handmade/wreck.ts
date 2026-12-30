/**
 * The ship that ended up far under the sea it sailed: its bow against the wall, open where it hit, and its mast
 * across the room with what is left of the sail.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../sketch";

import type { Scenery } from "./scenery";
import type { Material, Relief } from "./sculpture";

import { ball, disc, isCracked, panel, plate, rod, Sculpture, worked } from "./sculpture";

/** What the ship is made of, and what it picked up below. */
const MATERIALS = {
	wood: ["#1f1614", "#382721", "#543b2e", "#74543e", "#977353", "#c09c74"],
	trim: ["#241a10", "#4c3418", "#7c5622", "#ac8034", "#d6ae54", "#f6e092"],
	dark: ["#07070d", "#0b0b13", "#10101a", "#161622", "#1d1d2b", "#262636"],
	sail: ["#4a4550", "#6e6670", "#938a8c", "#b6aca4", "#d6ccba", "#f2ead2"],
	coral: ["#3c1730", "#6c2444", "#a23a54", "#d45f62", "#f09480", "#fdd0b0"],
} as const satisfies Record<string, Material>;

/** Planks that follow a line, with their joints and their nails. */
function planked(relief: Relief, every: number, slope: number): Relief {
	return worked(relief, (x, y, light) => {
		let height = y - x * slope;
		let plank = Math.floor(height / every);
		let isJoint = Math.floor(height - plank * every) === 0;
		let isEnd = Math.floor(x + grain(plank, 1, 6) * 60) % 60 === 0;
		return (
			light -
			grain(plank, 2, 6) * 0.16 -
			(isJoint || isEnd ? 0.34 : 0) -
			(isCracked(x, y, 5, 71) ? 0.2 : 0)
		);
	});
}

/** Draws the front half of the hull, leaning on the wall with its bow up. */
function drawBow(): Sculpture {
	let drawing = new Sculpture(7, 5, MATERIALS);
	drawing.shade(disc({ x: 120, y: 146 }, 108, 13, 1));
	drawing.add("wood", rod({ x: 60, y: 44 }, { x: 4, y: 12 }, 7, 3.5));
	drawing.add("wood", rod({ x: 150, y: 70 }, { x: 158, y: 5 }, 9, 8));
	for (let y of [20, 32]) drawing.add("trim", panel({ x: 145, y }, 21, 4, 0.7));
	drawing.add(
		"wood",
		plate(
			[
				{ x: 40, y: 46 },
				{ x: 224, y: 54 },
				{ x: 224, y: 68 },
				{ x: 46, y: 60 },
			],
			0.35,
		),
	);
	let hull = plate(
		[
			{ x: 34, y: 44 },
			{ x: 62, y: 52 },
			{ x: 224, y: 66 },
			{ x: 224, y: 152 },
			{ x: 116, y: 152 },
			{ x: 84, y: 140 },
			{ x: 58, y: 108 },
			{ x: 44, y: 76 },
		],
		(x, y) => 0.8 - (y - 50) * 0.0052 - Math.max(0, 70 - x) * 0.004,
	);
	drawing.add("wood", planked(hull, 13, 0.08));
	let line =
		(from: number, thick: number): Relief =>
		(x, y) => {
			let off = y - from - x * 0.08;
			return x < 38 || off < 0 || off >= thick || hull(x, y) === null
				? null
				: 0.95 - (off / thick) * 0.55;
		};
	drawing.add("trim", line(46, 9));
	drawing.add("trim", line(76, 5));
	for (let x of [76, 100, 124, 180, 204]) {
		drawing.add("wood", rod({ x, y: 54 + x * 0.05 }, { x, y: 32 + x * 0.08 }, 3.6));
	}
	drawing.add("wood", rod({ x: 58, y: 38 }, { x: 134, y: 42 }, 4));
	drawing.add("wood", rod({ x: 172, y: 47 }, { x: 224, y: 50 }, 4));
	let bite = (x: number, y: number) =>
		1 + (grain(Math.floor(Math.atan2(y - 112, x - 158) * 4), 2, 9) - 0.5) * 0.5;
	drawing.add("dark", (x, y) =>
		Math.hypot((x - 158) / 36, (y - 112) / 27) < bite(x, y) ? 0.5 : null,
	);
	for (let [x, lean] of [
		[136, -3],
		[154, 2],
		[174, 5],
	] as const) {
		drawing.add(
			"wood",
			worked(rod({ x, y: 88 }, { x: x + lean, y: 136 }, 3.5), (_x, _y, light) => light * 0.62),
		);
	}
	drawing.add("trim", ball({ x: 38, y: 50 }, 11, 12));
	drawing.add("trim", rod({ x: 32, y: 54 }, { x: 22, y: 38 }, 5, 3));
	drawing.add("dark", disc({ x: 96, y: 82 }, 8, 8, 0.5));
	drawing.add(
		"trim",
		worked(disc({ x: 96, y: 82 }, 11, 11, 0.8), (x, y) =>
			Math.hypot(x - 96, y - 82) > 7 ? 0.8 : 0.05,
		),
	);
	drawing.add("dark", disc({ x: 96, y: 82 }, 7, 7, 0.6), false);
	for (let [x, y, size] of [
		[88, 136, 7],
		[100, 144, 9],
		[114, 147, 7],
		[206, 142, 8],
		[218, 136, 6],
	] as const) {
		drawing.add("coral", ball({ x, y }, size, size * 0.8));
		drawing.add("coral", rod({ x, y }, { x: x + 3, y: y - size * 1.7 }, 3, 2));
	}
	return drawing;
}

/** Draws the mast on the floor, with its yard, its ropes and the sail over it. */
function drawMast(): Sculpture {
	let drawing = new Sculpture(7, 3, MATERIALS);
	drawing.shade(disc({ x: 112, y: 80 }, 110, 14, 1));
	drawing.add("wood", planked(rod({ x: 4, y: 74 }, { x: 214, y: 50 }, 12, 9), 5, -0.11));
	for (let along of [0.18, 0.5, 0.84]) {
		let [x, y] = [4 + 210 * along, 74 - 24 * along];
		drawing.add("trim", rod({ x: x - 1, y: y - 12 }, { x: x + 1, y: y + 12 }, 4));
	}
	drawing.add("wood", rod({ x: 66, y: 22 }, { x: 96, y: 92 }, 6, 5));
	let sail = plate(
		[
			{ x: 70, y: 28 },
			{ x: 122, y: 20 },
			{ x: 166, y: 34 },
			{ x: 184, y: 62 },
			{ x: 160, y: 66 },
			{ x: 172, y: 88 },
			{ x: 136, y: 80 },
			{ x: 122, y: 93 },
			{ x: 98, y: 90 },
		],
		(x, y) => 0.72 + Math.sin(x * 0.12 + y * 0.09) * 0.22,
	);
	drawing.add(
		"sail",
		worked(sail, (x, y, light) => light - (Math.floor(x * 0.5 + y) % 22 === 0 ? 0.2 : 0)),
	);
	drawing.add("dark", disc({ x: 138, y: 54 }, 9, 6, 0.5));
	for (let [x, y] of [
		[32, 60],
		[44, 84],
	] as const) {
		drawing.add(
			"trim",
			worked(disc({ x, y }, 11, 7, 0.7), (px, py) =>
				(Math.hypot((px - x) / 11, (py - y) / 7) * 5) % 2 < 1 ? 0.65 : 0.25,
			),
		);
	}
	drawing.add("coral", ball({ x: 204, y: 74 }, 8, 6));
	drawing.add("coral", rod({ x: 204, y: 74 }, { x: 210, y: 60 }, 3, 2));
	return drawing;
}

/** Draws the planks that came off, on the floor. */
function drawPlanks(): Sculpture {
	let drawing = new Sculpture(8, 4, MATERIALS);
	for (let [x, y, wide, high] of [
		[20, 30, 44, 12],
		[100, 20, 38, -8],
		[190, 34, 40, 14],
		[150, 76, 46, 6],
		[60, 92, 30, -14],
		[220, 100, 26, 10],
	] as const) {
		drawing.add("wood", planked(rod({ x, y }, { x: x + wide, y: y + high }, 4.5), 4, high / wide));
	}
	return drawing;
}

/** The ship, broken. */
export const WRECK: Scenery = {
	flat: [{ name: "planks", column: 6, row: 5, columns: 8, rows: 4, draw: drawPlanks }],
	stands: [
		{ name: "bow", column: 12, row: 1, columns: 7, rows: 5, draw: drawBow },
		{ name: "mast", column: 1, row: 8, columns: 7, rows: 3, draw: drawMast },
	],
	lamps: [],
};
