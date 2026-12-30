/**
 * The colors of what is Tiamat's: one set for each of her heads, which her door, her nests and the floor of her lair
 * repeat, and the ways of mixing two of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The colors of a head, from its light to its shadow, with its eyes. */
export type Tones = readonly [light: string, body: string, shadow: string, eyes: string];

/** The colors of each head, from the left: red, blue, white, black and green. */
export const TONES: ReadonlyArray<Tones> = [
	["#ff8060", "#d03844", "#7c1c34", "#ffd860"],
	["#6cc0ff", "#2c74d4", "#1c3c88", "#ffe870"],
	["#ffffff", "#c4d8f4", "#7c94c8", "#3050c0"],
	["#b48ce8", "#6c48a0", "#2c1c4c", "#f0d8ff"],
	["#a0e060", "#4ca044", "#205c38", "#ffb040"],
];

/** The outline of everything. */
export const OUTLINE = "#14101c";

/** The dark past an opening of the lair. */
export const HOLLOW = "#0c0818";

/** The three parts of a color, from 0 to 255. */
export function partsOf(color: string): [red: number, green: number, blue: number] {
	let part = (at: number) => Number.parseInt(color.slice(at, at + 2), 16);
	return [part(1), part(3), part(5)];
}

/** A color some way from one to another. */
export function mix(from: string, to: string, share: number): string {
	let [a, b] = [partsOf(from), partsOf(to)];
	let parts = a.map((part, index) => Math.round(part * (1 - share) + b[index]! * share));
	return `#${parts.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}
