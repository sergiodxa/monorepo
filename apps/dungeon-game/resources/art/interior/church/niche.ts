/**
 * The niche behind a statue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import { archAt } from "./stone";

/** A niche at a pixel, or null past its frame: an arch of cut stones over blue with a few stars. */
export function nicheAt(
	x: number,
	y: number,
	middle: number,
	spring: number,
	half: number,
): string | null {
	let far = archAt(x, y, middle, spring, half);
	if (far > 6) return null;
	if (far > 5) return "0";
	if (far > 0.6) {
		let turn = (Math.atan2(spring - y, x - middle) / Math.PI) * 11;
		let along = y < spring ? turn : (y - spring) / 9;
		if (((along % 1) + 1) % 1 < 0.1) return "m";
		if (far > 4) return x < middle ? "R" : "k";
		return far < 1.6 ? "m" : "k";
	}
	if (far > -0.6) return "0";
	if (far > -4 && (x < middle || y < spring)) return "ε";
	let isStar = grain(x >> 2, y >> 2, 313) < 0.05 && x % 4 === 1 && y % 4 === 1;
	if (isStar) return "u";
	return far > -9 && x < middle ? "ε" : "δ";
}

/** The niche behind a statue, two tiles by two. */
function drawNiche(): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => nicheAt(x, y, 31.5, 29, 23));
}

/** The niche of the first home and of the church. */
export const NICHE: Bitmap = drawn(drawNiche(), TOWN_PALETTE);
