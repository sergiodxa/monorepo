/**
 * A tusk inside the ice. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous } from "../shading";

import { Sketch, grain } from "../../sketch";
import { materialOf, round, toneAt } from "../shading";

import { WALL } from "./wall";

/** The middle of the tusk at a share of its way from its root to its tip, and half as thick as it is there. */
function tuskAt(share: number): { x: number; y: number; half: number } {
	return {
		x: share * 288,
		y: 26 + Math.sin(share * Math.PI * 0.86) * 44 - share * 12,
		half: 19 * (1 - share) ** 0.62 + 1,
	};
}

/** The light of the tusk at a point, or null outside of it. */
function tuskLight(x: number, y: number): number | null {
	let share = Math.min(1, Math.max(0, x / 288));
	let { half, x: middle, y: height } = tuskAt(share);
	if (Math.abs(x - middle) > 1) return null;
	let across = (y - height) / half;
	if (Math.abs(across) >= 1) return null;
	let ring = Math.abs(((share * 30 + across * across * 0.7) % 3) - 1.5) < 0.12 ? 0.13 : 0;
	return round(across, 0.95) - ring - share * 0.06;
}

/** A tusk inside a wall of clear ice, with the edge of the ice broken around it. */
function drawTusk(): Sketch {
	return new Sketch(WALL.height, WALL.width).each((x, y) => {
		let ragged = (at: number, salt: number) => Math.abs(((at + salt) % 38) - 19) * 0.55;
		let inside = Math.min(
			x - 3 - ragged(y, 7),
			WALL.width - 4 - x - ragged(y, 25),
			WALL.height - 4 - y - ragged(x, 3) * 0.5,
		);
		if (inside < 0) return null;
		let dark = y < 22 && grain(x >> 1, y >> 1, 5) > (y - 6) / 16;
		if (dark) return null;
		if (inside < 2) return "0";
		if (inside < 5) return "k";
		let glint = (x + y * 1.4) % 97;
		let light = tuskLight(x, y);
		if (light !== null) return glint < 5 ? "f" : toneAt(light, x, y);
		if (tuskLight(x, y - 4) !== null || tuskLight(x, y + 2) !== null) return "n";
		if (glint < 4 || (glint > 8 && glint < 10)) return "k";
		return grain(x >> 3, y >> 2, 15) > 0.8 ? "j" : "i";
	});
}

/** A tusk inside the ice. */
export const tusk: Enormous = {
	draw: drawTusk,
	palette: materialOf(["#2c4668", "#4d7196", "#7a9fba", "#a8c6d2", "#d2e4e2", "#f4f8f0"], {
		i: "#27507eee",
		j: "#2f5d8cee",
		k: "#a6def2",
		n: "#1b3a62f2",
	}),
};
