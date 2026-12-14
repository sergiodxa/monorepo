/**
 * Image sampling for `imagePattern`: bilinear reads straight from the image's bytes,
 * premultiplying each tap, so a fill never converts the whole image, and an opacity check kept
 * per image so an opaque photo's fully covered pixels are copied rather than blended.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import type { Raster } from "./types.js";

/**
 * Whether each image is opaque, read the first time a fill uses it and reused by every later
 * fill of the same `Image` object: a caller that changes the pixels passes a new `Image`.
 */
const OPACITY = new WeakMap<Image, boolean>();

/** `1 / 255²`: a byte channel times a byte alpha, scaled to premultiplied `0–1`. */
const BYTE_SQUARED = 1 / (255 * 255);

/** An image placed on the canvas, ready to shade spans from. */
export interface ImageShader {
	kind: "image";
	/** Every alpha byte of the image is 255, so every shaded pixel has alpha exactly 1. */
	opaque: boolean;
	image: Image;
	/** The transform's inverse, mapping a canvas point back into the image. */
	inverse: Raster.Matrix;
}

/**
 * Inverts an image pattern's placement. A transform that cannot be inverted collapses the
 * image to nothing and returns `null`.
 */
export function compileImage(paint: Raster.ImagePattern): ImageShader | null {
	let [a, b, c, d, e, f] = paint.transform ?? [1, 0, 0, 1, 0, 0];
	let determinant = a * d - b * c;
	if (determinant === 0) return null;
	let inverse: Raster.Matrix = [
		d / determinant,
		-b / determinant,
		-c / determinant,
		a / determinant,
		(c * f - d * e) / determinant,
		(b * e - a * f) / determinant,
	];
	return { kind: "image", opaque: opacityOf(paint.image), image: paint.image, inverse };
}

/** Shades `count` pixels of row `y` from `x0` into `out` at `at`. */
export function shadeImage(
	shader: ImageShader,
	y: number,
	x0: number,
	count: number,
	out: Float32Array,
	at: number,
): void {
	shadeBytes(shader, y, x0, count, out, at);
}

/** Whether every alpha byte of `image` is 255, read once per `Image` object. */
function opacityOf(image: Image): boolean {
	let known = OPACITY.get(image);
	if (known !== undefined) return known;
	let data = image.data;
	let opaque = true;
	for (let index = 3; index < data.length; index += 4) {
		if (data[index] !== 255) {
			opaque = false;
			break;
		}
	}
	OPACITY.set(image, opaque);
	return opaque;
}

/**
 * Bilinear reads from the image's own bytes, premultiplying each tap. Edges clamp, so a shape
 * that overruns the image repeats its border.
 */
function shadeBytes(
	shader: ImageShader,
	y: number,
	x0: number,
	count: number,
	out: Float32Array,
	at: number,
): void {
	let { data, height, width } = shader.image;
	let opaque = shader.opaque;
	let inverse = shader.inverse;
	let a = inverse[0];
	let b = inverse[1];
	let c = inverse[2];
	let d = inverse[3];
	let e = inverse[4];
	let f = inverse[5];
	let py = y + 0.5;
	let rowU = a * 0.5 + c * py + e - 0.5;
	let rowV = b * 0.5 + d * py + f - 0.5;
	let maxX = width - 1;
	let maxY = height - 1;
	for (let index = at, x = x0; index < at + count * 4; index += 4, x++) {
		let u = rowU + a * x;
		let v = rowV + b * x;
		let cu = u < 0 ? 0 : Math.min(maxX, u);
		let cv = v < 0 ? 0 : Math.min(maxY, v);
		let left = cu | 0;
		let top = cv | 0;
		let fx = cu - left;
		let fy = cv - top;
		let right = left < maxX ? left + 1 : left;
		let bottom = top < maxY ? top + 1 : top;
		let p00 = (top * width + left) * 4;
		let p10 = (top * width + right) * 4;
		let p01 = (bottom * width + left) * 4;
		let p11 = (bottom * width + right) * 4;
		let w00 = (1 - fx) * (1 - fy) * (data[p00 + 3] as number);
		let w10 = fx * (1 - fy) * (data[p10 + 3] as number);
		let w01 = (1 - fx) * fy * (data[p01 + 3] as number);
		let w11 = fx * fy * (data[p11 + 3] as number);
		out[index] =
			((data[p00] as number) * w00 +
				(data[p10] as number) * w10 +
				(data[p01] as number) * w01 +
				(data[p11] as number) * w11) *
			BYTE_SQUARED;
		out[index + 1] =
			((data[p00 + 1] as number) * w00 +
				(data[p10 + 1] as number) * w10 +
				(data[p01 + 1] as number) * w01 +
				(data[p11 + 1] as number) * w11) *
			BYTE_SQUARED;
		out[index + 2] =
			((data[p00 + 2] as number) * w00 +
				(data[p10 + 2] as number) * w10 +
				(data[p01 + 2] as number) * w01 +
				(data[p11 + 2] as number) * w11) *
			BYTE_SQUARED;
		out[index + 3] = opaque ? 1 : (w00 + w10 + w01 + w11) / 255;
	}
}
