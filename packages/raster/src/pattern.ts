/**
 * Image sampling for `imagePattern`: bilinear reads straight from the image's bytes when it is
 * drawn at its size or larger, and area averages over a pyramid of box-filtered halvings when
 * it is drawn smaller, so a photo minified into a thumbnail averages instead of aliasing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { iife } from "@sdxc/iife";

import type { Raster } from "./types.js";

/** One halving of an image, premultiplied, four floats per pixel in `0–1`. */
interface Level {
	width: number;
	height: number;
	pixels: Float32Array;
}

/** What the canvas has learned about one image: its halvings so far, and whether it is opaque. */
interface Pyramid {
	/** Index 0 holds the first halving. */
	levels: Level[];
	/** Known once the first halving has read every alpha byte; `undefined` until then. */
	opaque: boolean | undefined;
}

/**
 * Each image's pyramid, built the first time a fill needs a level and reused by every later
 * fill of the same `Image` object, so the canvas reads an image's pixels once: a caller that
 * changes the pixels afterwards passes a new `Image` for the change to show.
 */
const PYRAMIDS = new WeakMap<Image, Pyramid>();

/** `1 / 255²`: a byte channel times a byte alpha, scaled to premultiplied `0–1`. */
const BYTE_SQUARED = 1 / (255 * 255);

/** An image placed on the canvas, ready to shade spans from. */
export interface ImageShader {
	kind: "image";
	/** Whether each canvas pixel takes one image pixel whole, whatever the scale. */
	nearest: boolean;
	/** Every alpha byte of the image is 255, so every shaded pixel has alpha exactly 1. */
	opaque: boolean;
	image: Image;
	/** The transform's inverse, mapping a canvas point back into the image. */
	inverse: Raster.Matrix;
	/**
	 * `log2` of how many image pixels one canvas pixel spans along its longer side; 0 or less
	 * means the image is drawn at its size or larger and is sampled bilinearly from its bytes.
	 */
	detail: number;
	/** How many image pixels one canvas pixel spans along its longer side. */
	footprint: number;
	/** Whether the transform only scales and translates, which area averaging requires. */
	axisAligned: boolean;
	/** A row of the coarser level's colour, for blending two levels; grown on demand. */
	scratch: Float32Array;
	/**
	 * The level rows one canvas row covers, and how much of each, reused across rows; rows past
	 * an edge repeat it, so they merge into its slot.
	 */
	rows: Int32Array;
	rowWeights: Float64Array;
}

/**
 * Inverts an image pattern's placement and measures how much it minifies the image. A transform
 * that cannot be inverted collapses the image to nothing and returns `null`.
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
	let footprint = Math.max(Math.hypot(inverse[0], inverse[1]), Math.hypot(inverse[2], inverse[3]));
	let detail = Math.log2(footprint);
	let axisAligned = b === 0 && c === 0;
	let depth = axisAligned ? areaLevel(footprint) : Math.floor(detail) + 1;
	let nearest = paint.sampling === "nearest";
	let pyramid = detail > 0 && !nearest ? pyramidOf(paint.image, depth) : PYRAMIDS.get(paint.image);
	return {
		kind: "image",
		nearest,
		opaque: detail > 0 || nearest ? opacityOf(paint.image) : (pyramid?.opaque ?? false),
		image: paint.image,
		inverse,
		detail,
		footprint,
		axisAligned,
		scratch: new Float32Array(0),
		rows: new Int32Array(6),
		rowWeights: new Float64Array(6),
	};
}

/**
 * Shades `count` pixels of row `y` from `x0` into `out` at `at`. A minified image that is only
 * scaled averages the area each pixel covers on the coarsest halving where that area still
 * spans two texels; a rotated or skewed one blends the two halvings that bracket its scale.
 */
export function shadeImage(
	shader: ImageShader,
	y: number,
	x0: number,
	count: number,
	out: Float32Array,
	at: number,
): void {
	let { detail, image } = shader;
	if (shader.nearest) {
		shadeNearest(shader, y, x0, count, out, at);
		return;
	}
	if (detail <= 0) {
		shadeBytes(shader, y, x0, count, out, at);
		return;
	}
	let finer = Math.floor(detail);
	if (shader.axisAligned) {
		let depth = areaLevel(shader.footprint);
		let level = depth === 0 ? null : (pyramidOf(image, depth).levels.at(-1) ?? null);
		shadeArea(shader, level, y, x0, count, out, at);
		return;
	}
	let blend = detail - finer;
	let levels = pyramidOf(image, finer + 1).levels;
	let fine = finer === 0 ? undefined : (levels[finer - 1] ?? levels.at(-1));
	let coarse = levels[finer] ?? levels.at(-1);
	if (fine) shadeLevel(shader, fine, y, x0, count, out, at);
	else shadeBytes(shader, y, x0, count, out, at);
	if (!coarse || blend <= 0) return;
	if (shader.scratch.length < count * 4) shader.scratch = new Float32Array(count * 4);
	let scratch = shader.scratch;
	shadeLevel(shader, coarse, y, x0, count, scratch, 0);
	let keep = 1 - blend;
	for (let index = 0; index < count * 4; index++) {
		out[at + index] = (out[at + index] as number) * keep + (scratch[index] as number) * blend;
	}
	if (!shader.opaque) return;
	for (let index = at + 3; index < at + count * 4; index += 4) out[index] = 1;
}

/**
 * The halving an area average reads for a footprint of `footprint` image pixels: the coarsest
 * on which it still spans at least two texels, so the halving's own box filter widens the
 * average by at most half; under four image pixels the bytes are averaged exactly.
 */
function areaLevel(footprint: number): number {
	return Math.max(0, Math.floor(Math.log2(footprint / 2)));
}

/** Whether every alpha byte of `image` is 255, read once per `Image` object. */
function opacityOf(image: Image): boolean {
	let pyramid = PYRAMIDS.get(image);
	if (!pyramid) {
		pyramid = { levels: [], opaque: undefined };
		PYRAMIDS.set(image, pyramid);
	}
	if (pyramid.opaque === undefined) {
		let data = image.data;
		let opaque = true;
		for (let index = 3; index < data.length; index += 4) {
			if (data[index] !== 255) {
				opaque = false;
				break;
			}
		}
		pyramid.opaque = opaque;
	}
	return pyramid.opaque;
}

/**
 * Averages, for each pixel, the rectangle of `level` (the image's bytes when `null`) that the
 * pixel covers, weighting each texel by how much of it lies inside. The rectangle spans under
 * four texels a side on the chosen level, so a pixel reads at most 25; edges repeat.
 */
function shadeArea(
	shader: ImageShader,
	level: Level | null,
	y: number,
	x0: number,
	count: number,
	out: Float32Array,
	at: number,
): void {
	let image = shader.image;
	let source: ArrayLike<number> = level ? level.pixels : image.data;
	let width = level ? level.width : image.width;
	let height = level ? level.height : image.height;
	let scaleX = width / image.width;
	let scaleY = height / image.height;
	let inverse = shader.inverse;
	let a = inverse[0] * scaleX;
	let e = inverse[4] * scaleX;
	let d = inverse[3] * scaleY;
	let f = inverse[5] * scaleY;
	let top = Math.min(d * y + f, d * (y + 1) + f);
	let bottom = Math.max(d * y + f, d * (y + 1) + f);
	let rows = shader.rows;
	let rowWeights = shader.rowWeights;
	let rowCount = 0;
	for (let row = Math.floor(top); row < bottom; row++) {
		let weight = Math.min(row + 1, bottom) - Math.max(row, top);
		let offset = Math.min(height - 1, Math.max(0, row)) * width * 4;
		if (rowCount > 0 && rows[rowCount - 1] === offset) {
			rowWeights[rowCount - 1] = (rowWeights[rowCount - 1] as number) + weight;
			continue;
		}
		if (rowCount === rows.length) break;
		rowWeights[rowCount] = weight;
		rows[rowCount] = offset;
		rowCount++;
	}
	let spanX = Math.abs(a);
	let opaque = shader.opaque;
	let premultiply = level === null && !opaque;
	let scale = 1 / (spanX * (bottom - top));
	let channelScale = iife(() => {
		if (level) return scale;
		return premultiply ? scale * BYTE_SQUARED : scale / 255;
	});
	let alphaScale = level ? scale : scale / 255;
	let lastX = width - 1;
	for (let index = at, x = x0; index < at + count * 4; index += 4, x++) {
		let left = Math.min(a * x + e, a * (x + 1) + e);
		let right = left + spanX;
		let red = 0;
		let green = 0;
		let blue = 0;
		let alpha = 0;
		for (let column = Math.floor(left); column < right; column++) {
			let weightX = Math.min(column + 1, right) - Math.max(column, left);
			let offset = Math.min(lastX, Math.max(0, column)) * 4;
			for (let row = 0; row < rowCount; row++) {
				let texel = (rows[row] as number) + offset;
				let weight = weightX * (rowWeights[row] as number);
				if (opaque) {
					red += (source[texel] as number) * weight;
					green += (source[texel + 1] as number) * weight;
					blue += (source[texel + 2] as number) * weight;
					continue;
				}
				let texelAlpha = source[texel + 3] as number;
				let colorWeight = premultiply ? weight * texelAlpha : weight;
				red += (source[texel] as number) * colorWeight;
				green += (source[texel + 1] as number) * colorWeight;
				blue += (source[texel + 2] as number) * colorWeight;
				alpha += texelAlpha * weight;
			}
		}
		out[index] = red * channelScale;
		out[index + 1] = green * channelScale;
		out[index + 2] = blue * channelScale;
		out[index + 3] = opaque ? 1 : alpha * alphaScale;
	}
}

/**
 * Bilinear reads from the image's own bytes, premultiplying each tap, so drawing an image at
 * its size never converts the whole image. Edges clamp, so a shape that overruns the image
 * repeats its border.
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

/**
 * Reads the image pixel under the middle of each canvas pixel, premultiplied. Edges clamp, so a
 * shape that overruns the image repeats its border.
 */
function shadeNearest(
	shader: ImageShader,
	y: number,
	x0: number,
	count: number,
	out: Float32Array,
	at: number,
): void {
	let { data, height, width } = shader.image;
	let [a, b, c, d, e, f] = shader.inverse;
	let rowU = a * 0.5 + c * (y + 0.5) + e;
	let rowV = b * 0.5 + d * (y + 0.5) + f;
	for (let index = at, x = x0; index < at + count * 4; index += 4, x++) {
		let column = Math.min(width - 1, Math.max(0, Math.floor(rowU + a * x)));
		let row = Math.min(height - 1, Math.max(0, Math.floor(rowV + b * x)));
		let texel = (row * width + column) * 4;
		let alpha = data[texel + 3] as number;
		out[index] = (data[texel] as number) * alpha * BYTE_SQUARED;
		out[index + 1] = (data[texel + 1] as number) * alpha * BYTE_SQUARED;
		out[index + 2] = (data[texel + 2] as number) * alpha * BYTE_SQUARED;
		out[index + 3] = alpha / 255;
	}
}

/**
 * Bilinear reads from one halving, mapping the canvas pixel into it by the ratio of its size to
 * the image's, so an odd size that rounded up still lines up with the image.
 */
function shadeLevel(
	shader: ImageShader,
	level: Level,
	y: number,
	x0: number,
	count: number,
	out: Float32Array,
	at: number,
): void {
	let { height, pixels, width } = level;
	let opaque = shader.opaque;
	let scaleX = width / shader.image.width;
	let scaleY = height / shader.image.height;
	let inverse = shader.inverse;
	let a = inverse[0];
	let b = inverse[1];
	let c = inverse[2];
	let d = inverse[3];
	let e = inverse[4];
	let f = inverse[5];
	let py = y + 0.5;
	let rowU = (a * 0.5 + c * py + e) * scaleX - 0.5;
	let rowV = (b * 0.5 + d * py + f) * scaleY - 0.5;
	let stepU = a * scaleX;
	let stepV = b * scaleY;
	let maxX = width - 1;
	let maxY = height - 1;
	for (let index = at, x = x0; index < at + count * 4; index += 4, x++) {
		let u = rowU + stepU * x;
		let v = rowV + stepV * x;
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
		let w00 = (1 - fx) * (1 - fy);
		let w10 = fx * (1 - fy);
		let w01 = (1 - fx) * fy;
		let w11 = fx * fy;
		out[index] =
			(pixels[p00] as number) * w00 +
			(pixels[p10] as number) * w10 +
			(pixels[p01] as number) * w01 +
			(pixels[p11] as number) * w11;
		out[index + 1] =
			(pixels[p00 + 1] as number) * w00 +
			(pixels[p10 + 1] as number) * w10 +
			(pixels[p01 + 1] as number) * w01 +
			(pixels[p11 + 1] as number) * w11;
		out[index + 2] =
			(pixels[p00 + 2] as number) * w00 +
			(pixels[p10 + 2] as number) * w10 +
			(pixels[p01 + 2] as number) * w01 +
			(pixels[p11 + 2] as number) * w11;
		out[index + 3] = opaque
			? 1
			: (pixels[p00 + 3] as number) * w00 +
				(pixels[p10 + 3] as number) * w10 +
				(pixels[p01 + 3] as number) * w01 +
				(pixels[p11 + 3] as number) * w11;
	}
}

/**
 * The image's pyramid with its halvings down to `depth` of them, or to 1 × 1 when that comes
 * first, building the ones not yet made. The first halving reads the bytes, so the image is
 * never converted at full size, and records whether every pixel is opaque.
 */
function pyramidOf(image: Image, depth: number): Pyramid {
	let pyramid = PYRAMIDS.get(image);
	if (!pyramid) {
		pyramid = { levels: [], opaque: undefined };
		PYRAMIDS.set(image, pyramid);
	}
	let levels = pyramid.levels;
	while (levels.length < depth) {
		let previous = levels.at(-1);
		if (previous && previous.width === 1 && previous.height === 1) break;
		if (previous) {
			levels.push(halveLevel(previous));
			continue;
		}
		let first = halveBytes(image);
		pyramid.opaque = first.opaque;
		levels.push(first.level);
	}
	return pyramid;
}

/**
 * The image at half size, each pixel the premultiplied average of the 2 × 2 block it covers,
 * and whether every alpha byte read was 255.
 */
function halveBytes(image: Image): { level: Level; opaque: boolean } {
	let { data } = image;
	let width = Math.ceil(image.width / 2);
	let height = Math.ceil(image.height / 2);
	let pixels = new Float32Array(width * height * 4);
	let lastX = image.width - 1;
	let lastY = image.height - 1;
	let scale = BYTE_SQUARED / 4;
	let opaque = true;
	for (let row = 0; row < height; row++) {
		let top = row * 2 * image.width;
		let bottom = Math.min(row * 2 + 1, lastY) * image.width;
		for (let column = 0; column < width; column++) {
			let left = column * 2;
			let right = Math.min(left + 1, lastX);
			let p00 = (top + left) * 4;
			let p10 = (top + right) * 4;
			let p01 = (bottom + left) * 4;
			let p11 = (bottom + right) * 4;
			let a00 = data[p00 + 3] as number;
			let a10 = data[p10 + 3] as number;
			let a01 = data[p01 + 3] as number;
			let a11 = data[p11 + 3] as number;
			let target = (row * width + column) * 4;
			let alpha = a00 + a10 + a01 + a11;
			if (alpha === 1020) {
				pixels[target] =
					((data[p00] as number) +
						(data[p10] as number) +
						(data[p01] as number) +
						(data[p11] as number)) /
					1020;
				pixels[target + 1] =
					((data[p00 + 1] as number) +
						(data[p10 + 1] as number) +
						(data[p01 + 1] as number) +
						(data[p11 + 1] as number)) /
					1020;
				pixels[target + 2] =
					((data[p00 + 2] as number) +
						(data[p10 + 2] as number) +
						(data[p01 + 2] as number) +
						(data[p11 + 2] as number)) /
					1020;
				pixels[target + 3] = 1;
				continue;
			}
			opaque = false;
			pixels[target] =
				((data[p00] as number) * a00 +
					(data[p10] as number) * a10 +
					(data[p01] as number) * a01 +
					(data[p11] as number) * a11) *
				scale;
			pixels[target + 1] =
				((data[p00 + 1] as number) * a00 +
					(data[p10 + 1] as number) * a10 +
					(data[p01 + 1] as number) * a01 +
					(data[p11 + 1] as number) * a11) *
				scale;
			pixels[target + 2] =
				((data[p00 + 2] as number) * a00 +
					(data[p10 + 2] as number) * a10 +
					(data[p01 + 2] as number) * a01 +
					(data[p11 + 2] as number) * a11) *
				scale;
			pixels[target + 3] = alpha / 1020;
		}
	}
	return { level: { width, height, pixels }, opaque };
}

/** A halving at half size again, each pixel the average of the 2 × 2 block it covers. */
function halveLevel(level: Level): Level {
	let source = level.pixels;
	let width = Math.ceil(level.width / 2);
	let height = Math.ceil(level.height / 2);
	let pixels = new Float32Array(width * height * 4);
	let lastX = level.width - 1;
	let lastY = level.height - 1;
	for (let row = 0; row < height; row++) {
		let top = row * 2 * level.width;
		let bottom = Math.min(row * 2 + 1, lastY) * level.width;
		for (let column = 0; column < width; column++) {
			let left = column * 2;
			let right = Math.min(left + 1, lastX);
			let p00 = (top + left) * 4;
			let p10 = (top + right) * 4;
			let p01 = (bottom + left) * 4;
			let p11 = (bottom + right) * 4;
			let target = (row * width + column) * 4;
			pixels[target] =
				((source[p00] as number) +
					(source[p10] as number) +
					(source[p01] as number) +
					(source[p11] as number)) *
				0.25;
			pixels[target + 1] =
				((source[p00 + 1] as number) +
					(source[p10 + 1] as number) +
					(source[p01 + 1] as number) +
					(source[p11 + 1] as number)) *
				0.25;
			pixels[target + 2] =
				((source[p00 + 2] as number) +
					(source[p10 + 2] as number) +
					(source[p01 + 2] as number) +
					(source[p11 + 2] as number)) *
				0.25;
			pixels[target + 3] =
				((source[p00 + 3] as number) +
					(source[p10 + 3] as number) +
					(source[p01 + 3] as number) +
					(source[p11 + 3] as number)) *
				0.25;
		}
	}
	return { width, height, pixels };
}
