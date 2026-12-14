/**
 * The BlurHash of an image, computed with the reference algorithm's exact arithmetic so the
 * string matches the `blurhash` npm encoder's for the same pixels, character for character, at
 * a fraction of its time: cosines and sRGB decoding come from tables, all components in one pass.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageCodec, ImageError } from "../image.js";

import { checkpoint, invalidOption, whole } from "./scan.js";

/** BlurHash's 83 digits, in value order. */
const DIGITS =
	"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~";

/** Linear light for each 8-bit sRGB value, computed as the reference encoder does. */
const LINEAR = Float64Array.from({ length: 256 }, (_, value) => srgbToLinear(value));

/** Pixel-components the encoder covers per millisecond, so a frozen clock ends slices in time. */
const COMPONENT_PIXELS_PER_MS = 60_000;

/** How many components the hash keeps across and down. */
export interface BlurhashOptions extends ImageCodec.RunOptions {
	/**
	 * Horizontal components, 1 to 9.
	 *
	 * @default 4
	 */
	x?: number;
	/**
	 * Vertical components, 1 to 9.
	 *
	 * @default 3
	 */
	y?: number;
}

/**
 * The image's BlurHash with `x` × `y` components. Alpha is ignored, as the reference encoder
 * ignores it. The reference sums each component column by column, so this reads every pixel
 * once decoded rather than band by band; resize large photos first, the hash cannot tell.
 *
 * @example let hash = await blurhash(await resize(photo, { width: 64 }).image());
 */
export async function blurhash(
	source: Image | DecodedImage,
	options: BlurhashOptions = {},
): Promise<Result<string, ImageError>> {
	let componentsX = options.x ?? 4;
	let componentsY = options.y ?? 3;
	for (let [name, value] of [
		["x", componentsX],
		["y", componentsY],
	] as const) {
		if (!Number.isInteger(value) || value < 1 || value > 9) {
			return failure(invalidOption(name, value, "an integer from 1 to 9"));
		}
	}
	let components = componentsX * componentsY;
	let read = await whole(source, options, COMPONENT_PIXELS_PER_MS / components);
	if (isFailure(read)) return read;
	let { image, run } = read.data;
	let { width, height, data } = image;
	let factors = new Float64Array(components * 3);
	let xBasis = basisTable(componentsX, width);
	let yBasis = basisTable(componentsY, height);
	let stride = width * 4;
	for (let x = 0; x < width; x++) {
		for (let y = 0; y < height; y++) {
			let index = x * 4 + y * stride;
			let r = LINEAR[data[index] as number] as number;
			let g = LINEAR[data[index + 1] as number] as number;
			let b = LINEAR[data[index + 2] as number] as number;
			for (let cy = 0, at = 0; cy < componentsY; cy++) {
				let cosY = yBasis[cy * height + y] as number;
				for (let cx = 0; cx < componentsX; cx++, at += 3) {
					let basis = (xBasis[cx * width + x] as number) * cosY;
					factors[at] = (factors[at] as number) + basis * r;
					factors[at + 1] = (factors[at + 1] as number) + basis * g;
					factors[at + 2] = (factors[at + 2] as number) + basis * b;
				}
			}
		}
		let resumed = await checkpoint(run, height);
		if (isFailure(resumed)) return resumed;
	}
	let scale = 1 / (width * height);
	for (let index = 0; index < factors.length; index++) {
		let normalisation = index < 3 ? 1 : 2;
		factors[index] = normalisation * (factors[index] as number) * scale;
	}
	return success(encodeFactors(factors, componentsX, componentsY));
}

/**
 * `cos(π · component · pixel / size)` for every component and pixel, with the reference's
 * operand order. Its normalisation of 2 on the AC terms is applied to the finished sums: a
 * power of two scales every product and partial sum exactly, so the result is bit-identical.
 */
function basisTable(components: number, size: number): Float64Array {
	let table = new Float64Array(components * size);
	for (let component = 0; component < components; component++) {
		for (let pixel = 0; pixel < size; pixel++) {
			table[component * size + pixel] = Math.cos((Math.PI * component * pixel) / size);
		}
	}
	return table;
}

/** The hash string from the averaged factors: size flag, quantised maximum, DC, AC factors. */
function encodeFactors(factors: Float64Array, componentsX: number, componentsY: number): string {
	let hash = encode83(componentsX - 1 + (componentsY - 1) * 9, 1);
	let count = componentsX * componentsY;
	let maximum = 1;
	if (count > 1) {
		let actual = -Infinity;
		for (let index = 3; index < factors.length; index++) {
			actual = Math.max(actual, factors[index] as number);
		}
		let quantised = Math.floor(Math.max(0, Math.min(82, Math.floor(actual * 166 - 0.5))));
		maximum = (quantised + 1) / 166;
		hash += encode83(quantised, 1);
	} else {
		hash += encode83(0, 1);
	}
	let dc =
		(linearToSrgb(factors[0] as number) << 16) +
		(linearToSrgb(factors[1] as number) << 8) +
		linearToSrgb(factors[2] as number);
	hash += encode83(dc, 4);
	for (let component = 1; component < count; component++) {
		let at = component * 3;
		let value =
			quantiseAC(factors[at] as number, maximum) * 19 * 19 +
			quantiseAC(factors[at + 1] as number, maximum) * 19 +
			quantiseAC(factors[at + 2] as number, maximum);
		hash += encode83(value, 2);
	}
	return hash;
}

/** One AC channel on BlurHash's 19-step signed square-root scale. */
function quantiseAC(value: number, maximum: number): number {
	return Math.floor(Math.max(0, Math.min(18, Math.floor(signPow(value / maximum, 0.5) * 9 + 9.5))));
}

/** `value` as `length` base-83 digits, with the reference's floating-point digit extraction. */
function encode83(value: number, length: number): string {
	let result = "";
	for (let place = 1; place <= length; place++) {
		let digit = (Math.floor(value) / Math.pow(83, length - place)) % 83;
		result += DIGITS[Math.floor(digit)];
	}
	return result;
}

/** An 8-bit sRGB value in linear light. */
function srgbToLinear(value: number): number {
	let v = value / 255;
	return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

/** Linear light back to an 8-bit sRGB value, clamped and rounded half up. */
function linearToSrgb(value: number): number {
	let v = Math.max(0, Math.min(1, value));
	if (v <= 0.0031308) return Math.trunc(v * 12.92 * 255 + 0.5);
	return Math.trunc((1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255 + 0.5);
}

/** `|value|^exponent` with `value`'s sign. */
function signPow(value: number, exponent: number): number {
	return (value < 0 ? -1 : 1) * Math.pow(Math.abs(value), exponent);
}
