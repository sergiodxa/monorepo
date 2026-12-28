/**
 * The arithmetic of the simulation. Every place and distance is a whole number of 1/1024 tiles and
 * every duration a whole number of ticks, so two machines given the same orders reach the same world.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The units in one tile. */
export const ONE = 1024;

/** The steps the simulation takes in one second of the game. */
export const TICKS = 20;

/** Turns tiles, as packs write them, into units. */
export function toUnits(tiles: number): number {
	return Math.round(tiles * ONE);
}

/** Turns seconds, as packs write them, into ticks; anything timed takes at least one. */
export function toTicks(seconds: number): number {
	return Math.max(1, Math.round(seconds * TICKS));
}

/** The tile a coordinate falls in. */
export function tileOf(units: number): number {
	return Math.floor(units / ONE);
}

/** The middle of a tile. */
export function middleOf(tile: number): number {
	return tile * ONE + ONE / 2;
}

/** The whole square root, corrected so it is exact whatever the browser's own rounding is. */
export function rootOf(value: number): number {
	let root = Math.floor(Math.sqrt(value));
	while (root * root > value) root -= 1;
	while ((root + 1) * (root + 1) <= value) root += 1;
	return root;
}

/** The length of a displacement. */
export function lengthOf(dx: number, dy: number): number {
	return rootOf(dx * dx + dy * dy);
}

/**
 * Which of the eight ways a displacement points, counted from +x towards +y. Compared by ratios, so
 * no angle is ever computed.
 */
export function headingOf(dx: number, dy: number): number {
	let across = Math.abs(dx);
	let down = Math.abs(dy);
	if (down * 12 < across * 5) return dx >= 0 ? 0 : 4;
	if (across * 12 < down * 5) return dy >= 0 ? 2 : 6;
	if (dy >= 0) return dx >= 0 ? 1 : 3;
	return dx >= 0 ? 7 : 5;
}
