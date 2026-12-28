/**
 * Sines and lengths that come out the same in every runtime. Engines differ in the last digit of these, and
 * one digit is enough to move a pixel to the next tone, so a picture drawn by Bun and by Node would differ.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Keeps nine decimals, far finer than a pixel and far coarser than what engines disagree on. */
function settled(value: number): number {
	return Math.round(value * 1e9) / 1e9;
}

export function sin(angle: number): number {
	return settled(Math.sin(angle));
}

export function cos(angle: number): number {
	return settled(Math.cos(angle));
}

/** The length of a vector, from a square root, which every engine rounds alike. */
export function hypot(a: number, b: number, c = 0): number {
	return Math.sqrt(a * a + b * b + c * c);
}
