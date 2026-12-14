/**
 * The color space quantization measures distance in: Oklab premultiplied by alpha, with alpha as
 * a fourth axis, so a step of one unit looks equally large on every axis and colors that are
 * nearly transparent sit close together whatever their hue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Each 8-bit sRGB value as linear light, so a pixel converts with lookups instead of powers. */
const LINEAR = Float64Array.from({ length: 256 }, (_, value) => {
	let channel = value / 255;
	return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
});

/**
 * Writes the pixel `r, g, b, a` into `out` at `at` as `[L·α, a·α, b·α, α]`. A fully transparent
 * pixel lands on the origin, so every transparent color maps to one palette entry.
 */
export function toOklab(
	r: number,
	g: number,
	b: number,
	a: number,
	out: Float32Array,
	at: number,
): void {
	let alpha = a / 255;
	let red = LINEAR[r] as number;
	let green = LINEAR[g] as number;
	let blue = LINEAR[b] as number;
	let l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
	let m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
	let s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
	out[at] = (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s) * alpha;
	out[at + 1] = (1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s) * alpha;
	out[at + 2] = (0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s) * alpha;
	out[at + 3] = alpha;
}

/** A linear channel encoded with the sRGB curve as the nearest 8-bit value. */
function encode(linear: number): number {
	let channel = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
	return Math.min(255, Math.max(0, Math.round(channel * 255)));
}

/**
 * Writes the premultiplied Oklab color at `from` in `lab` into `out` at `at` as the nearest
 * 8-bit straight RGBA; out-of-gamut colors clip, and an alpha that rounds to 0 gives `0, 0, 0, 0`.
 */
export function fromOklab(lab: Float32Array, from: number, out: Uint8Array, at: number): void {
	let alpha = Math.min(1, Math.max(0, lab[from + 3] as number));
	let a8 = Math.round(alpha * 255);
	if (a8 === 0) {
		out.fill(0, at, at + 4);
		return;
	}
	let lightness = (lab[from] as number) / alpha;
	let green = (lab[from + 1] as number) / alpha;
	let blue = (lab[from + 2] as number) / alpha;
	let l = (lightness + 0.3963377774 * green + 0.2158037573 * blue) ** 3;
	let m = (lightness - 0.1055613458 * green - 0.0638541728 * blue) ** 3;
	let s = (lightness - 0.0894841775 * green - 1.291485548 * blue) ** 3;
	out[at] = encode(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
	out[at + 1] = encode(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
	out[at + 2] = encode(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
	out[at + 3] = a8;
}
