/**
 * How well what matters in a fight can be seen over a ground, as the eye sees it: every warning, and the light things
 * a player looks for. A ground is told by its paints and how much each covers, so any of them can be compared.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How much of its distance to the ground anything may lose, over what it has on the plain floor of its style. */
export const MOST_LOST = 0.035;

/** The paints of the warnings of a fight, and how much of the floor each one covers. */
const WARNINGS = {
	slam: "#ff6048",
	roots: "#e8a050",
	shock: "#c8a0ff",
	fire: "#ff9040",
	venom: "#a8e848",
	web: "#e8ecff",
	snare: "#d8b078",
	ice: "#80dcff",
	wave: "#58b8f0",
	shade: "#b080ff",
	burst: "#ff7a3c",
} as const;

/** How much of the floor under a warning its paint covers. */
const COVERED = 0.3;

/** The paints of what a player looks for: bone, a crystal, gold, and a rare gem. */
const SOUGHT = { bone: "#e8e0d0", crystal: "#64c8f0", gold: "#f0c040", gem: "#d060c0" } as const;

/** A paint as its red, green and blue. */
export function partsOf(paint: string): number[] {
	return [1, 3, 5].map((at) => Number.parseInt(paint.slice(at, at + 2), 16));
}

/** A color as lightness and two axes of tint, evenly spaced for the eye. */
export function seen(parts: ReadonlyArray<number>): number[] {
	let [r = 0, g = 0, b = 0] = parts.map((part) => {
		let share = part / 255;
		return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
	});
	let l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	let m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	let s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
}

/** The paints of a ground and how much of it each covers. */
export type Covers = ReadonlyMap<string, number>;

/** How far a paint is from a ground, laid over it with some strength. */
export function standsOut(ground: Covers, paint: string, strength: number): number {
	let over = partsOf(paint);
	let [sum, size] = [0, 0];
	for (let [color, count] of ground) {
		let under = partsOf(color);
		let mixed = seen(under.map((part, index) => part + (over[index]! - part) * strength));
		sum += Math.hypot(...seen(under).map((part, index) => part - mixed[index]!)) * count;
		size += count;
	}
	return sum / size;
}

/** Everything that has to be seen on a ground: its name, its paint and how strongly it is laid. */
export const MATTERS = [
	...Object.entries(WARNINGS).map(([name, paint]) => [name, paint, COVERED] as const),
	...Object.entries(SOUGHT).map(([name, paint]) => [name, paint, 1] as const),
];
