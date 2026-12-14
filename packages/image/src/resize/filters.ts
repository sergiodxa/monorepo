/**
 * The reconstruction filters a resize samples with, as kernels over source-pixel distance with
 * the radius past which they are zero. Box is integrated over each pixel's area instead of
 * sampled, so it averages exactly the area an output pixel covers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The filters `resize` accepts, by name. */
export type FilterName = "lanczos3" | "mitchell" | "box" | "bilinear";

/** A kernel sampled at a distance in source pixels, zero from `radius` on. */
export interface Kernel {
	radius: number;
	weight(distance: number): number;
}

/** Mitchell–Netravali's recommended `B = C = 1/3`, a cubic that neither rings much nor blurs much. */
const MITCHELL_B = 1 / 3;

/** The `C` that pairs with {@link MITCHELL_B}. */
const MITCHELL_C = 1 / 3;

/** The sampled kernels; box has none because its weights are pixel overlaps. */
export const KERNELS: Record<Exclude<FilterName, "box">, Kernel> = {
	lanczos3: { radius: 3, weight: lanczos3 },
	mitchell: { radius: 2, weight: mitchell },
	bilinear: { radius: 1, weight: (distance) => Math.max(0, 1 - Math.abs(distance)) },
};

/** Every filter name, for validating options. */
export const FILTER_NAMES: ReadonlyArray<FilterName> = ["lanczos3", "mitchell", "box", "bilinear"];

/** The normalized sinc, `sin(πx) / πx`, which is 1 at zero. */
function sinc(x: number): number {
	if (x === 0) return 1;
	let angle = Math.PI * x;
	return Math.sin(angle) / angle;
}

/** Sinc windowed by a sinc three times wider: sharp, with small overshoot at hard edges. */
function lanczos3(distance: number): number {
	let x = Math.abs(distance);
	if (x >= 3) return 0;
	return sinc(x) * sinc(x / 3);
}

/** The Mitchell–Netravali cubic with {@link MITCHELL_B} and {@link MITCHELL_C}. */
function mitchell(distance: number): number {
	let x = Math.abs(distance);
	let b = MITCHELL_B;
	let c = MITCHELL_C;
	if (x < 1) {
		return ((12 - 9 * b - 6 * c) * x ** 3 + (-18 + 12 * b + 6 * c) * x ** 2 + (6 - 2 * b)) / 6;
	}
	if (x < 2) {
		return (
			((-b - 6 * c) * x ** 3 +
				(6 * b + 30 * c) * x ** 2 +
				(-12 * b - 48 * c) * x +
				(8 * b + 24 * c)) /
			6
		);
	}
	return 0;
}
