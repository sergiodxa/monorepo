/**
 * The stone and the glass of the church, which its windows, its niche and its altars are made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../../sketch";

/** Dressed pale stone in rows, with lit upper edges. */
export function stoneAt(x: number, y: number, shade = 0): string {
	let row = Math.floor(y / 10);
	let along = (x + (row % 2) * 11) % 22;
	let tones = ["R", "U", "k", "l", "n", "o"];
	let tone = 2;
	if (y % 10 === 9 || along === 21) tone = 4;
	else if (y % 10 === 0 || along === 0) tone = 1;
	else if (grain(x >> 1, y >> 1, 311) < 0.06) tone = 3;
	return tones[Math.min(5, tone + shade)]!;
}

/** The glass of a window at a place: diamonds of red, gold and blue between lines of lead. */
export function glassAt(x: number, y: number): string {
	if ((x + y) % 9 === 0 || (x - y + 72) % 9 === 0) return "8";
	let cell = grain(Math.floor((x + y) / 9), Math.floor((x - y + 72) / 9), 312);
	let isLit = (x + y) % 9 < 5;
	if (cell < 0.28) return isLit ? "1" : "2";
	if (cell < 0.5) return isLit ? "g" : "u";
	if (cell < 0.78) return isLit ? "α" : "β";
	return isLit ? "p" : "q";
}

/** How far a pixel is from the outline of an arch, in pixels: under zero inside of it. */
export function archAt(x: number, y: number, middle: number, spring: number, half: number): number {
	return Math.hypot(x - middle, Math.min(0, y - spring)) - half;
}
