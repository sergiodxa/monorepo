/**
 * The tree a storm brought down long ago: its stump, still splintered, and its hollow trunk on the floor with moss
 * and small mushrooms on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../sketch";

import type { Scenery } from "./scenery";
import type { Material, Relief } from "./sculpture";

import { ball, disc, lightOn, plate, rod, Sculpture, worked } from "./sculpture";

/** What the tree is made of, and what lives on it. */
const MATERIALS = {
	bark: ["#1e1411", "#36231a", "#523626", "#704d34", "#926a46", "#bb9062"],
	heart: ["#4a2c1a", "#754a28", "#a06c3a", "#c79252", "#e2b878", "#f6dda8"],
	dark: ["#0a0709", "#0f0a0c", "#150e10", "#1b1214", "#231718", "#2c1d1c"],
	moss: ["#16301f", "#23482a", "#366535", "#528540", "#78a650", "#a8ca6c"],
	shelf: ["#4a2216", "#7a3a1e", "#a85a2a", "#cf8440", "#ecb466", "#fbe0a0"],
} as const satisfies Record<string, Material>;

/** Bark with its ridges, which run along the trunk. */
function barked(relief: Relief, isLying: boolean): Relief {
	return worked(relief, (x, y, light) => {
		let [along, across] = isLying ? [x, y] : [y, x];
		let ridge = Math.sin(across * 0.75 + Math.sin(along * 0.05 + across * 0.3) * 1.6);
		let knot = grain(along >> 4, across >> 2, 14) > 0.82 ? 0.14 : 0;
		return light * 0.86 + ridge * 0.11 - knot;
	});
}

/** The rings of a cut or broken trunk, from its middle. */
function rings(x: number, y: number, wide: number, high: number): Relief {
	return worked(disc({ x, y }, wide, high, 0.7), (px, py) => {
		let far = Math.hypot((px - x) / wide, (py - y) / high);
		return 0.62 + Math.sin(far * 26 + grain(px >> 3, py >> 3, 4) * 1.4) * 0.17 - far * 0.1;
	});
}

/** Leaves cushions of moss by the middle and the size of each. */
function addMoss(
	drawing: Sculpture,
	tufts: ReadonlyArray<readonly [number, number, number, number]>,
): void {
	for (let [cx, cy, wide, high] of tufts) {
		drawing.add(
			"moss",
			(x, y) => {
				let [across, down] = [(x - cx) / wide, (y - cy) / high];
				let far = Math.hypot(across, down) + (grain(x >> 1, y >> 1, 15) - 0.5) * 0.45;
				if (far >= 1) return null;
				return lightOn(across * 0.7, down * 0.7) - (grain(x >> 1, y >> 1, 16) > 0.7 ? 0.2 : 0);
			},
			false,
		);
	}
}

/** Leaves the mushrooms that grow flat on bark, one over another. */
function addShelves(
	drawing: Sculpture,
	shelves: ReadonlyArray<readonly [number, number, number]>,
): void {
	for (let [x, y, size] of shelves) {
		let shelf = ball({ x, y }, size, size * 0.5);
		drawing.add(
			"shelf",
			worked(
				shelf,
				(px, py, light) => light + (Math.hypot(px - x, (py - y) * 2) > size * 0.72 ? 0.2 : -0.08),
			),
		);
	}
}

/** Draws the stump, with the splinters of where it broke. */
function drawStump(): Sculpture {
	let drawing = new Sculpture(5, 4, MATERIALS);
	drawing.shade(disc({ x: 80, y: 108 }, 79, 17, 1));
	for (let [x, y, thick] of [
		[10, 106, 10],
		[38, 119, 12],
		[92, 121, 12],
		[150, 108, 11],
		[128, 118, 10],
	] as const) {
		drawing.add("bark", barked(rod({ x: 80, y: 88 }, { x, y }, 22, thick * 0.5), true));
	}
	let trunk = plate(
		[
			{ x: 24, y: 38 },
			{ x: 136, y: 38 },
			{ x: 142, y: 92 },
			{ x: 150, y: 106 },
			{ x: 118, y: 100 },
			{ x: 98, y: 112 },
			{ x: 72, y: 104 },
			{ x: 46, y: 112 },
			{ x: 34, y: 100 },
			{ x: 10, y: 106 },
			{ x: 18, y: 92 },
		],
		(x) => lightOn((x - 80) / 72, -0.1),
	);
	drawing.add("bark", barked(trunk, false));
	let ragged = (px: number) => 11 + Math.abs(Math.sin(px * 0.23) * 13) + grain(px >> 2, 1, 8) * 9;
	drawing.add("bark", (x, y) =>
		x < 24 || x > 136 || y < ragged(x) || y > 42 ? null : 0.42 + Math.sin(x * 0.8) * 0.12,
	);
	drawing.add("heart", rings(80, 42, 54, 17));
	for (let [x, high] of [
		[44, 26],
		[58, 14],
		[101, 20],
		[118, 30],
	] as const) {
		drawing.add(
			"heart",
			plate(
				[
					{ x: x - 7, y: 48 },
					{ x: x - 1, y: 46 - high },
					{ x: x + 7, y: 50 },
				],
				(px) => (px < x ? 0.9 : 0.5),
			),
		);
	}
	drawing.add("dark", disc({ x: 80, y: 44 }, 17, 6, 0.5));
	addMoss(drawing, [
		[32, 70, 14, 20],
		[128, 90, 17, 13],
		[60, 102, 18, 8],
		[22, 100, 13, 7],
	]);
	addShelves(drawing, [
		[112, 62, 12],
		[120, 73, 10],
		[108, 82, 8],
	]);
	return drawing;
}

/** Draws the trunk on the floor, open at the end where it broke. */
function drawTrunk(): Sculpture {
	let drawing = new Sculpture(8, 4, MATERIALS);
	drawing.shade(disc({ x: 134, y: 114 }, 122, 13, 1));
	drawing.add("bark", barked(rod({ x: 196, y: 40 }, { x: 214, y: 9 }, 12, 7), false));
	drawing.add("heart", rings(214, 10, 8, 4));
	let log = rod({ x: 40, y: 72 }, { x: 256, y: 68 }, 47, 41);
	drawing.add("bark", barked(log, true));
	drawing.add("bark", barked(rod({ x: 130, y: 92 }, { x: 118, y: 119 }, 11, 7), false));
	drawing.add("heart", rings(118, 118, 8, 5));
	let mouth = { x: 38, y: 72 };
	let edge = (x: number, y: number) =>
		1 + (grain(Math.floor(Math.atan2(y - mouth.y, x - mouth.x) * 5), 3, 9) - 0.5) * 0.2;
	drawing.add("heart", (x, y) =>
		Math.hypot((x - mouth.x) / 26, (y - mouth.y) / 48) < edge(x, y)
			? rings(mouth.x, mouth.y, 34, 62)(x, y)
			: null,
	);
	drawing.add(
		"dark",
		worked(disc({ x: 40, y: 74 }, 15, 32, 0.4), (x) => 0.9 - (x - 25) * 0.03),
	);
	addMoss(drawing, [
		[96, 32, 34, 12],
		[166, 30, 30, 11],
		[226, 34, 26, 13],
		[130, 44, 20, 8],
		[74, 108, 20, 8],
		[200, 104, 24, 8],
	]);
	addShelves(drawing, [
		[150, 76, 13],
		[163, 86, 11],
		[148, 94, 9],
		[222, 82, 11],
		[212, 91, 8],
	]);
	return drawing;
}

/** Draws the leaves and the splinters between the stump and the trunk. */
function drawLitter(): Sculpture {
	let drawing = new Sculpture(9, 5, MATERIALS);
	for (let index = 0; index < 34; index++) {
		let [x, y] = [grain(index, 1, 18) * 280 + 4, grain(index, 2, 18) * 150 + 4];
		let [wide, high] = [(grain(index, 3, 18) - 0.5) * 18, (grain(index, 4, 18) - 0.5) * 8];
		let isLeaf = index % 3 > 0;
		drawing.add(
			isLeaf ? "shelf" : "heart",
			rod({ x, y }, { x: x + wide, y: y + high }, isLeaf ? 2.4 : 1.8, 0.8),
			!isLeaf,
		);
	}
	return drawing;
}

/** The tree, fallen. */
export const TRUNK: Scenery = {
	flat: [{ name: "litter", column: 4, row: 5, columns: 9, rows: 5, draw: drawLitter }],
	stands: [
		{ name: "stump", column: 3, row: 2, columns: 5, rows: 4, draw: drawStump },
		{ name: "trunk", column: 11, row: 7, columns: 8, rows: 4, draw: drawTrunk },
	],
	lamps: [],
};
