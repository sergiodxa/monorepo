/**
 * The mosaic of the square of a city, around the statue in its middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** The size of the drawing on the ground of a square, in tiles. */
export const MOSAIC = { columns: 10, rows: 8 } as const;

/** How far from the middle a star of eight points reaches at an angle, as a share of the drawing, with its two halves apart. */
function starAt(angle: number, tip: number, turned: number): { reach: number; isLit: boolean } {
	let quarter = Math.PI / 2;
	let away = (angle + turned + Math.PI * 2 + quarter / 2) % quarter;
	let off = away - quarter / 2;
	let [half, waist] = [quarter / 2, 0.2];
	let [near, far] = [Math.sin(Math.abs(off)), Math.sin(half - Math.abs(off))];
	return { reach: (tip * waist * Math.sin(half)) / (tip * near + waist * far), isLit: off < 0 };
}

/** The drawing on the ground around the statue of a city: rings of stone and bronze around a star of eight points. */
function drawMosaic(): Sketch {
	let [width, height] = [MOSAIC.columns * TILE, MOSAIC.rows * TILE];
	return new Sketch(height, width).each((x, y) => {
		let [across, down] = [(x + 0.5) / (width / 2) - 1, (y + 0.5) / (height / 2) - 1];
		let far = Math.hypot(across, down) * 1.02;
		let angle = Math.atan2(down, across);
		let isWorn = grain(x >> 1, y >> 1, 233) < 0.12;
		if (far > 1) return null;
		if (far > 0.975 || (far > 0.875 && far <= 0.89)) return "o";
		let turn = (angle / Math.PI + 1) / 2;
		if (far > 0.89 && (turn * 48) % 1 < 0.06) return "o";
		if (far > 0.89) return isWorn ? "m" : "l";
		if (far > 0.845) return isWorn ? "h" : "w";
		if (far > 0.83 || (far > 0.63 && far <= 0.645)) return "o";
		if (far > 0.645) {
			if ((turn * 32) % 1 < 0.05) return "o";
			let isDark = Math.floor(turn * 32) % 2 === 0;
			return isDark === isWorn ? "m" : "n";
		}
		let long = starAt(angle, 0.61, 0);
		if (far < long.reach) return long.isLit ? "k" : "m";
		let short = starAt(angle, 0.5, Math.PI / 4);
		if (far < short.reach) return short.isLit ? "h" : "w";
		return isWorn ? "o" : "n";
	});
}

/** The mosaic, whole, with the stones that wore out. */
export const MOSAIC_FLOOR: Bitmap = drawn(drawMosaic(), TOWN_PALETTE);
