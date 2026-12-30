/**
 * The crucible of the forge: a pot taller than anybody that still has melted metal in it, hung from the dark by its
 * chains, and the ingots that were poured from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../sketch";

import type { Scenery } from "./scenery";
import type { Material, Relief } from "./sculpture";

import { ball, disc, lightOn, panel, plate, rod, Sculpture, worked } from "./sculpture";

/** What the crucible is made of and what it holds. */
const MATERIALS = {
	iron: ["#1a1620", "#302a36", "#4a424e", "#6a5f68", "#93858a", "#c8b8b2"],
	hot: ["#5a1420", "#a02c1c", "#dc5a1c", "#f79428", "#fdcb52", "#fff4b8"],
	slag: ["#120d14", "#1e161c", "#2c2024", "#3c2c2e", "#524040", "#6e5a56"],
	ingot: ["#1c1b26", "#2f2f3e", "#474859", "#626476", "#858896", "#adb0b8"],
} as const satisfies Record<string, Material>;

/** A chain that goes up out of sight, by the column it hangs in, its foot and how it leans. */
function addChain(drawing: Sculpture, x: number, foot: number, lean: number): void {
	for (let link = 0; foot - link * 11 > -8; link++) {
		let at = { x: x + link * lean, y: foot - link * 11 };
		let isFront = link % 2 === 0;
		let ring = disc(at, isFront ? 6 : 3, 8, 0.7);
		drawing.add(
			"iron",
			worked(ring, (px, py, light) =>
				isFront && Math.hypot((px - at.x) / 6, (py - at.y) / 8) < 0.5
					? 0
					: light - (px - at.x) * 0.06 - Math.max(0, 40 - py) * 0.012,
			),
		);
	}
}

/** The surface of the melted metal, with its skin broken in lighter lines. */
function molten(x: number, y: number, wide: number, high: number): Relief {
	return worked(disc({ x, y }, wide, high, 0.8), (px, py) => {
		let flow = Math.sin(px * 0.12 + Math.sin(py * 0.4) * 1.5) + Math.sin(py * 0.7 + px * 0.05);
		return 0.78 + flow * 0.12 - (Math.hypot((px - x) / wide, (py - y) / high) > 0.88 ? 0.25 : 0);
	});
}

/** Draws the pot, its chains and what runs down its side. */
function drawPot(): Sculpture {
	let drawing = new Sculpture(5, 5, MATERIALS);
	drawing.shade(disc({ x: 80, y: 144 }, 76, 15, 1));
	addChain(drawing, 20, 56, 0.6);
	addChain(drawing, 140, 56, -0.6);
	for (let x of [38, 80, 122])
		drawing.add(
			"iron",
			plate(
				[
					{ x: x - 11, y: 124 },
					{ x: x + 11, y: 124 },
					{ x: x + 7, y: 156 },
					{ x: x - 7, y: 156 },
				],
				(px) => 0.7 - (px - x) * 0.03,
			),
		);
	let body: Relief = (x, y) => {
		if (y < 58 || y > 146) return null;
		let down = (y - 58) / 88;
		let half = 70 * Math.sqrt(Math.max(0, 1 - Math.max(0, down - 0.25) ** 2 * 1.5));
		let across = (x - 80) / half;
		if (Math.abs(across) >= 1 || (y > 132 && Math.abs(across) > 1 - (y - 132) * 0.03)) return null;
		return lightOn(across, down * 0.75 - 0.2) - (grain(x >> 2, y >> 2, 19) > 0.9 ? 0.13 : 0);
	};
	drawing.add("iron", body);
	for (let [top, thick] of [
		[82, 9],
		[118, 7],
	] as const) {
		let bow = (x: number) => (1 - ((x - 80) / 72) ** 2) * 11;
		drawing.add("iron", (x, y) => {
			let off = y - top - bow(x);
			return body(x, y) === null || off < 0 || off >= thick
				? null
				: 0.95 - (off / thick) * 0.5 - Math.abs(x - 58) * 0.006;
		});
		for (let index = -3; index <= 3; index++) {
			let x = 80 + index * 19;
			drawing.add("iron", ball({ x, y: top + bow(x) + thick / 2 }, 2.6), false);
		}
	}
	drawing.add(
		"iron",
		worked(disc({ x: 80, y: 58 }, 75, 22, 0.8), (x, y) => 0.95 - (x + y - 70) * 0.004),
	);
	drawing.add("slag", disc({ x: 80, y: 58 }, 66, 17, 0.2));
	drawing.add("hot", molten(80, 61, 61, 13), false);
	drawing.add(
		"iron",
		plate(
			[
				{ x: 60, y: 70 },
				{ x: 100, y: 70 },
				{ x: 92, y: 90 },
				{ x: 68, y: 90 },
			],
			(_, y) => 0.8 - (y - 70) * 0.02,
		),
	);
	drawing.add(
		"hot",
		plate(
			[
				{ x: 70, y: 68 },
				{ x: 90, y: 68 },
				{ x: 86, y: 92 },
				{ x: 74, y: 92 },
			],
			(x) => 0.95 - Math.abs(x - 80) * 0.04,
		),
		false,
	);
	drawing.add("hot", rod({ x: 80, y: 90 }, { x: 81, y: 152 }, 4.5, 3));
	drawing.add("hot", molten(81, 151, 22, 6));
	return drawing;
}

/** One ingot by its upper left corner, hot or cold. */
function addIngot(drawing: Sculpture, x: number, y: number, isHot: boolean): void {
	let material = isHot ? "hot" : "ingot";
	drawing.add(
		material,
		plate(
			[
				{ x: x + 5, y },
				{ x: x + 39, y },
				{ x: x + 44, y: y + 9 },
				{ x, y: y + 9 },
			],
			0.9,
		),
	);
	drawing.add(
		material,
		panel({ x, y: y + 9 }, 45, 12, (across, down) => 0.62 - down * 0.02 - across * 0.004),
	);
	drawing.add(material, panel({ x: x + 12, y: y + 13 }, 21, 3, 0.3), false);
}

/** Draws the ingots, one row over another, the last ones still hot. */
function drawIngots(): Sculpture {
	let drawing = new Sculpture(6, 3, MATERIALS);
	drawing.shade(disc({ x: 96, y: 84 }, 95, 11, 1));
	for (let [y, first, count, hot] of [
		[68, 3, 4, -1],
		[50, 24, 3, 2],
		[32, 46, 2, 0],
	] as const) {
		for (let index = 0; index < count; index++)
			addIngot(drawing, first + index * 47, y, index === hot);
	}
	return drawing;
}

/** Draws what was spilled and went cold long ago, black and cracked. */
function drawSpill(): Sculpture {
	let drawing = new Sculpture(9, 5, MATERIALS);
	let pool: Relief = (x, y) => {
		let far = Math.hypot((x - 92) / 84, (y - 44) / 40);
		let arm = Math.hypot((x - 200) / 80, (y - 98) / 34);
		let near = Math.min(far, arm) + (grain(x >> 3, y >> 3, 27) - 0.5) * 0.16;
		return near >= 1 ? null : 0.62 - near * 0.2 + (grain(x >> 2, y >> 2, 28) - 0.5) * 0.24;
	};
	drawing.add("slag", pool);
	drawing.add(
		"slag",
		(x, y) => {
			let line = Math.abs(
				Math.sin(x * 0.07 + Math.sin(y * 0.11) * 1.7) + Math.cos(y * 0.1 + x * 0.03),
			);
			return line > 0.09 || pool(x, y) === null ? null : 0.05;
		},
		false,
	);
	return drawing;
}

/** The crucible, with the light of the metal in it. */
export const CRUCIBLE: Scenery = {
	flat: [{ name: "spill", column: 4, row: 5, columns: 9, rows: 5, draw: drawSpill }],
	stands: [
		{ name: "pot", column: 3, row: 1, columns: 5, rows: 5, draw: drawPot },
		{ name: "ingots", column: 13, row: 8, columns: 6, rows: 3, draw: drawIngots },
	],
	lamps: [
		{ kind: "forge", x: 88, y: 56, turn: null },
		{ kind: "torch", x: 88, y: 88, turn: null },
		{ kind: "window", x: 284, y: 156, turn: null },
	],
};
