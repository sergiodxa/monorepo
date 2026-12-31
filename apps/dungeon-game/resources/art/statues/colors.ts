/**
 * Pale stone from light to dark, gold, and what only some have: fire, the ice of Skadi and lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import { FIRE_COLORS } from "../fire";

/** Pale stone from light to dark, gold, and what only some have: fire, the ice of Skadi and lightning. */
export const STATUE_COLORS: Palette = {
	o: "#241f2c",
	c: "#f4f6f8",
	b: "#d2d7e0",
	a: "#a4abbc",
	A: "#767e96",
	D: "#525a72",
	z: "#ffe48c",
	y: "#e8b444",
	Y: "#a8702c",
	...FIRE_COLORS,
	i: "#a8e4ff",
	I: "#4f9fd8",
	l: "#fff6a8",
	L: "#ffd23c",
};
