/**
 * The great bell that came down with its tower: it stands crooked in the floor it broke, with a crack from its lip,
 * and across the room are the beam it hung from and the stones that came with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../sketch";

import type { Scenery } from "./scenery";
import type { Material, Relief } from "./sculpture";

import { ball, disc, isCracked, lightOn, plate, rod, Sculpture, turned, worked } from "./sculpture";

/** What the bell and its tower are made of. */
const MATERIALS = {
	bronze: ["#1b2a2a", "#2c4a42", "#4a6a4e", "#8a8448", "#c4a852", "#f2de92"],
	iron: ["#1d1a26", "#33303f", "#4d4a5c", "#6b697c", "#9291a2", "#c4c4cf"],
	wood: ["#24160f", "#3f281a", "#5d3e26", "#7d5734", "#a07746", "#c39c62"],
	stone: ["#2b2d3a", "#474b58", "#686d76", "#8d9292", "#b3b5aa", "#d8d8c6"],
	dark: ["#07060c", "#0b0912", "#100d18", "#15121f", "#1b1727", "#221d30"],
} as const satisfies Record<string, Material>;

/** How far the bell leans, and around which point. */
const LEAN = { x: 80, y: 78, degrees: 17 } as const;

/** Half the width of the bell at a height, from its crown to its lip. */
function widthAt(y: number): number {
	let down = (y - 20) / 82;
	if (down < 0 || down > 1) return 0;
	return 30 + 14 * down + 26 * down ** 5 + 8 * Math.min(1, down * 6);
}

/** Draws the bell. */
function drawBell(): Sculpture {
	let drawing = new Sculpture(5, 4, MATERIALS);
	let lean = (relief: Relief) => turned(relief, LEAN, LEAN.degrees);
	drawing.shade(disc({ x: 80, y: 112 }, 78, 14, 1));
	drawing.add(
		"iron",
		lean(
			worked(ball({ x: 80, y: 12 }, 13, 12), (x, y, light) =>
				Math.hypot(x - 80, y - 12) < 6 ? 0 : light,
			),
		),
	);
	drawing.add("dark", lean(disc({ x: 80, y: 101 }, 76, 17, 0.4)));
	let body: Relief = (x, y) => {
		let half = widthAt(y);
		if (half === 0 || Math.abs(x - 80) >= half) return null;
		let across = (x - 80) / half;
		let patina = grain(x >> 2, y >> 3, 9) > 0.62 ? 0.16 : 0;
		return (
			lightOn(across * 0.98, -0.12 + ((y - 20) / 82) * 0.3) -
			patina -
			(isCracked(x, y, 13, 83) ? 0.2 : 0)
		);
	};
	let bowed =
		(relief: Relief): Relief =>
		(x, y) =>
			relief(x, y - (1 - ((x - 80) / 78) ** 2) * 13);
	let lipAt = (x: number) => 96 + Math.sqrt(Math.max(0, 1 - ((x - 80) / 78) ** 2)) * 13;
	let whole: Relief = (x, y) => {
		if (y > lipAt(x) || body(x, Math.min(y, 102)) === null) return null;
		return y > 102 ? 0.4 : body(x, y);
	};
	drawing.add("bronze", lean(whole));
	for (let [top, thick] of [
		[26, 3],
		[33, 3],
		[74, 3],
		[82, 5],
	] as const) {
		drawing.add(
			"bronze",
			lean(
				bowed((x, y) =>
					body(x, y) === null || y < top || y >= top + thick
						? null
						: (y - top < 1 ? 1 : 0.7) - Math.abs(x - 62) * 0.009,
				),
			),
			false,
		);
	}
	for (let index = -2; index <= 2; index++) {
		let x = 80 + index * 19;
		let down = 62 + (1 - (index / 3) ** 2) * 6;
		drawing.add("bronze", lean(ball({ x, y: down }, 6 - Math.abs(index) * 0.8, 9)));
		drawing.add("bronze", lean(ball({ x, y: down - 2 }, 2.4, 3)), false);
	}
	let crack: Relief = (x, y) => {
		let middle = 106 + Math.sin(y * 0.35) * 4 - (112 - y) * 0.16;
		return y > 54 &&
			y < 112 &&
			Math.abs(x - middle) < (y - 50) * 0.075 &&
			widthAt(Math.min(y, 102)) > x - 80
			? 0.2
			: null;
	};
	drawing.add("dark", lean(crack));
	for (let [x, y, size] of [
		[12, 112, 10],
		[30, 119, 8],
		[58, 121, 6],
		[140, 116, 11],
		[154, 108, 6],
		[118, 121, 7],
	] as const) {
		drawing.add(
			"stone",
			worked(
				ball({ x, y }, size, size * 0.7),
				(px, py, light) => light + (px - x + (py - y) * 2 < 0 ? 0.08 : -0.18),
			),
		);
	}
	return drawing;
}

/** Draws the beam with its chain, over the stones of the tower. */
function drawBeam(): Sculpture {
	let drawing = new Sculpture(4, 3, MATERIALS);
	drawing.shade(disc({ x: 62, y: 82 }, 62, 12, 1));
	for (let [x, y, wide, high] of [
		[2, 40, 40, 24],
		[44, 30, 38, 22],
		[80, 46, 40, 24],
		[22, 60, 44, 26],
		[70, 66, 42, 24],
	] as const) {
		let corners = [
			{ x, y: y + 3 },
			{ x: x + wide - 4, y },
			{ x: x + wide, y: y + high - 2 },
			{ x: x + 3, y: y + high },
		];
		drawing.add(
			"stone",
			plate(
				corners,
				(px, py) =>
					(py < y + high * 0.42 ? 0.85 : 0.42) -
					(grain(px >> 1, py >> 1, 8) > 0.92 ? 0.15 : 0) -
					(isCracked(px, py, 10, 29) ? 0.2 : 0),
			),
		);
	}
	let beam = rod({ x: 6, y: 30 }, { x: 120, y: 66 }, 11);
	drawing.add(
		"wood",
		worked(beam, (x, y, light) => light - (Math.floor(y - x * 0.32) % 6 === 0 ? 0.2 : 0)),
	);
	for (let x of [34, 88])
		drawing.add("iron", rod({ x: x + 4, y: x * 0.32 + 14 }, { x: x - 3, y: x * 0.32 + 40 }, 5));
	for (let link = 0; link < 6; link++) {
		let at = { x: 62 + link * 6, y: 52 + link * 7 };
		let ring = disc(at, 6, 5, 0.75);
		drawing.add(
			"iron",
			worked(ring, (x, y, light) =>
				Math.hypot((x - at.x) / 6, (y - at.y) / 5) < 0.45 ? 0 : light - (y - at.y) * 0.05,
			),
		);
	}
	return drawing;
}

/** Draws the floor the bell broke: cracks that go out from it. */
function drawCracks(): Sculpture {
	let drawing = new Sculpture(9, 5, MATERIALS);
	let from = { x: 206, y: 132 };
	for (let index = 0; index < 8; index++) {
		let angle = Math.PI * (0.92 + index * 0.14);
		let at = from;
		for (let step = 0; step < 6; step++) {
			let turn = angle + (grain(index, step, 25) - 0.5) * 1.1;
			let next = { x: at.x + Math.cos(turn) * 26, y: at.y + Math.sin(turn) * 17 };
			drawing.add("dark", rod(at, next, 2.4 - step * 0.35, 2 - step * 0.33), false);
			at = next;
		}
	}
	for (let [x, y, size] of [
		[40, 50, 6],
		[96, 92, 5],
		[150, 40, 5],
		[120, 128, 6],
	] as const) {
		drawing.add("stone", ball({ x, y }, size, size * 0.7));
	}
	return drawing;
}

/** The bell, where it fell. */
export const BELL: Scenery = {
	flat: [{ name: "cracks", column: 6, row: 5, columns: 9, rows: 5, draw: drawCracks }],
	stands: [
		{ name: "beam", column: 1, row: 2, columns: 4, rows: 3, draw: drawBeam },
		{ name: "bell", column: 12, row: 7, columns: 5, rows: 4, draw: drawBell },
	],
	lamps: [],
};
