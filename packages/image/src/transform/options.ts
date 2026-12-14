/**
 * Option checks and the color type the transforms share: each check returns a sentence naming
 * the option at fault, which the transform turns into an `"unsupported"` `ImageError`, so a bad
 * option fails the readers the same way in every operation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { ImageError } from "../image.js";

import { FORMAT } from "./run.js";

/**
 * A color as channels from 0 to 255, alpha opaque when omitted, or a CSS hex string:
 * `"#rgb"`, `"#rgba"`, `"#rrggbb"` or `"#rrggbbaa"`.
 *
 * @example let white: Color = "#fff";
 * @example let shadow: Color = { r: 0, g: 0, b: 0, a: 128 };
 */
export type Color = string | { r: number; g: number; b: number; a?: number };

/** A color resolved to four integer channels from 0 to 255. */
export interface RGBA {
	r: number;
	g: number;
	b: number;
	a: number;
}

/** Hex digits per channel, keyed by the length of the string after `#`. */
const HEX_LENGTHS: Record<number, number> = { 3: 1, 4: 1, 6: 2, 8: 2 };

/** The `"unsupported"` failure a transform returns for an invalid option. */
export function invalid(message: string): Result<never, ImageError> {
	return failure(new ImageError(FORMAT, "unsupported", message));
}

/** Why `value` is not an integer from `min` to `max`, or `undefined` when it is. */
export function integerProblem(
	name: string,
	value: unknown,
	min: number,
	max = Number.MAX_SAFE_INTEGER,
): string | undefined {
	if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
		return `${name} must be an integer from ${min} to ${max}, got ${String(value)}`;
	}
	return undefined;
}

/** Why `value` is not a finite number from `min` to `max`, or `undefined` when it is. */
export function numberProblem(
	name: string,
	value: unknown,
	min: number,
	max: number,
): string | undefined {
	if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
		return `${name} must be a number from ${min} to ${max}, got ${String(value)}`;
	}
	return undefined;
}

/**
 * `color` as four integer channels, or an `"unsupported"` failure naming `name` when it is
 * neither a channel object with values from 0 to 255 nor a CSS hex string.
 */
export function parseColor(name: string, color: unknown): Result<RGBA, ImageError> {
	if (typeof color === "string") return parseHex(name, color);
	if (typeof color !== "object" || color === null) {
		return invalid(`${name} must be a color, got ${String(color)}`);
	}
	let { r, g, b, a = 255 } = color as Record<string, unknown>;
	for (let [channel, value] of [
		["r", r],
		["g", g],
		["b", b],
		["a", a],
	] as const) {
		let problem = numberProblem(`${name}.${channel}`, value, 0, 255);
		if (problem) return invalid(problem);
	}
	return success({
		r: Math.round(r as number),
		g: Math.round(g as number),
		b: Math.round(b as number),
		a: Math.round(a as number),
	});
}

/** A CSS hex color's channels; a short form repeats each digit, as CSS does. */
function parseHex(name: string, color: string): Result<RGBA, ImageError> {
	let digits = color.startsWith("#") ? color.slice(1) : "";
	let size = HEX_LENGTHS[digits.length];
	if (!size || !/^[\da-f]+$/i.test(digits)) {
		return invalid(`${name} must be a #rgb, #rgba, #rrggbb or #rrggbbaa color, got "${color}"`);
	}
	let channels = [0, 1, 2, 3].map((index) => {
		let hex = digits.slice(index * size, index * size + size);
		if (hex === "") return 255;
		return Number.parseInt(size === 1 ? hex + hex : hex, 16);
	});
	let [r = 0, g = 0, b = 0, a = 255] = channels;
	return success({ r, g, b, a });
}

/** `color`'s four bytes as one 32-bit word in this machine's byte order, for `Uint32Array.fill`. */
export function packColor(color: RGBA): number {
	return new Uint32Array(new Uint8Array([color.r, color.g, color.b, color.a]).buffer)[0] ?? 0;
}
