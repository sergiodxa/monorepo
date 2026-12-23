/**
 * The colors of the town by day. Every material is a ramp from light to dark, and a roof has the same
 * steps in each of its colors, so a building changes color by changing its ramp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

/** The ramps of the roofs, as keys of the palette from light to dark. */
export const ROOFS = {
	red: "12345",
	blue: "αβγδε",
	green: "ζηθικ",
	slate: "λμνξπ",
} as const;

/** A color of roof. */
export type RoofColor = keyof typeof ROOFS;

/** The colors of the town. */
export const TOWN_PALETTE: Palette = {
	"0": "#1a1624",
	_: "#1a162455",
	a: "#a4cc62",
	b: "#82b552",
	c: "#69a04a",
	d: "#578c45",
	e: "#dcb981",
	f: "#c89f69",
	g: "#ffffff",
	"!": "#7de8ff",
	"?": "#4a8df0",
	h: "#b0864f",
	i: "#83603f",
	k: "#cbc0bd",
	l: "#b3a7a9",
	m: "#9d9198",
	n: "#7d7281",
	o: "#5e5568",
	p: "#b8ecf6",
	q: "#74c3e4",
	r: "#4a9ed0",
	s: "#3d8bc2",
	t: "#28598c",
	u: "#ffe48a",
	v: "#eab044",
	w: "#a86c2c",
	x: "#ff9440",
	y: "#d8482c",
	A: "#fbf1da",
	B: "#efe0c0",
	C: "#d8c39d",
	D: "#ab9172",
	E: "#ad7a48",
	F: "#855733",
	G: "#623e27",
	H: "#40281b",
	I: "#9ccf58",
	J: "#6fae4a",
	K: "#4a8743",
	L: "#33663d",
	M: "#224833",
	N: "#d6f2fb",
	O: "#84c4e4",
	P: "#4d86b6",
	Q: "#ff8a9c",
	R: "#fbf7ff",
	S: "#8a9cff",
	T: "#5a4c74",
	U: "#d8d5e8",
	V: "#b9b5d0",
	W: "#9d98b8",
	X: "#7a7597",
	Y: "#56516f",
	"6": "#a0a6ba",
	"7": "#666c86",
	"8": "#40445a",
	"9": "#242636",
	"1": "#f0967c",
	"2": "#d8685a",
	"3": "#b84a4c",
	"4": "#933844",
	"5": "#65273a",
	α: "#9cc4ec",
	β: "#6f9cd8",
	γ: "#4f7cc0",
	δ: "#3d609f",
	ε: "#2a4275",
	ζ: "#a8d088",
	η: "#74ac6c",
	θ: "#51895a",
	ι: "#3d6c4e",
	κ: "#294a3c",
	λ: "#b4acc8",
	μ: "#8d85a6",
	ν: "#6e6789",
	ξ: "#554f6e",
	π: "#393450",
};
