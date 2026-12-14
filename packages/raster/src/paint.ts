/**
 * Gradient and image constructors, and the compiler that turns any paint into a shader the fill
 * loops sample per pixel. A gradient is pre-baked into a premultiplied lookup table, so a pixel
 * costs one position calculation and four reads whatever the number of stops.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageShader } from "./pattern.js";
import type { Raster } from "./types.js";

import { compileImage, shadeImage } from "./pattern.js";

/** Entries in a gradient's lookup table; enough that adjacent entries differ by under one 8-bit step. */
const LUT_SIZE = 1024;

/** The last entry of a lookup table, which every offset past the gradient's end reads. */
const LAST = LUT_SIZE - 1;

/**
 * A gradient along a line, padded with its end colours beyond both ends.
 *
 * @example linearGradient({ from: [0, 0], to: [0, 630], stops: [[0, top], [1, bottom]] })
 */
export function linearGradient(
	options: Omit<Raster.LinearGradient, "kind">,
): Raster.LinearGradient {
	return { kind: "linear", ...options };
}

/**
 * A gradient outward from a centre; a `[rx, ry]` radius makes it elliptical.
 *
 * @example radialGradient({ center: [600, 315], radius: 720, stops: [[0, white], [0.75, TRANSPARENT]] })
 */
export function radialGradient(
	options: Omit<Raster.RadialGradient, "kind">,
): Raster.RadialGradient {
	return { kind: "radial", ...options };
}

/**
 * An image as a paint, placed by `transform` from its own pixels onto the canvas.
 *
 * @example imagePattern({ image, transform: [0.5, 0, 0, 0.5, 600, 120] }) // half size, its corner at (600, 120)
 */
export function imagePattern(options: Omit<Raster.ImagePattern, "kind">): Raster.ImagePattern {
	return { kind: "image", ...options };
}

/**
 * A paint ready to shade: one premultiplied colour, a gradient's lookup table with the geometry
 * that maps a pixel to its offset along it, or a placed image. `opaque` promises every pixel it
 * shades has alpha 1, which lets a fill copy it over what is beneath instead of blending.
 * Every shader carries every field, so the span loops see one object shape whatever the paint.
 */
export interface Shader {
	kind: "solid" | "linear" | "radial" | "image";
	opaque: boolean;
	/** A solid paint's premultiplied colour. */
	rgba: Float32Array;
	/** A gradient's premultiplied lookup table. */
	lut: Float32Array;
	/** A linear gradient's start, and its direction scaled by its inverse squared length. */
	x0: number;
	y0: number;
	ux: number;
	uy: number;
	/** A radial gradient's centre and inverse radii. */
	cx: number;
	cy: number;
	invX: number;
	invY: number;
	pattern: ImageShader | null;
}

/** The fields a shader of one kind leaves unset. */
const EMPTY = new Float32Array(0);

/** A shader of `kind` with the fields it uses set and every other one at a neutral value. */
function shader(kind: Shader["kind"], fields: Partial<Omit<Shader, "kind">>): Shader {
	return {
		kind,
		opaque: fields.opaque ?? false,
		rgba: fields.rgba ?? EMPTY,
		lut: fields.lut ?? EMPTY,
		x0: fields.x0 ?? 0,
		y0: fields.y0 ?? 0,
		ux: fields.ux ?? 0,
		uy: fields.uy ?? 0,
		cx: fields.cx ?? 0,
		cy: fields.cy ?? 0,
		invX: fields.invX ?? 0,
		invY: fields.invY ?? 0,
		pattern: fields.pattern ?? null,
	};
}

/**
 * Compiles a paint for shading at pixel centres. A gradient's stops are sorted and
 * interpolated in premultiplied sRGB, as CSS does, so a fade to transparent keeps its hue.
 */
export function compilePaint(paint: Raster.Paint): Shader {
	if (!("kind" in paint))
		return shader("solid", { opaque: paint.a >= 1, rgba: premultiply(paint) });
	if (paint.kind === "image") {
		let pattern = compileImage(paint);
		if (!pattern) return shader("solid", { rgba: new Float32Array(4) });
		return shader("image", { opaque: pattern.opaque, pattern });
	}
	let lut = bake(paint.stops);
	let opaque = paint.stops.length > 0 && paint.stops.every(([, stop]) => stop.a >= 1);
	if (paint.kind === "linear") {
		let [x0, y0] = paint.from;
		let dx = paint.to[0] - x0;
		let dy = paint.to[1] - y0;
		let lengthSquared = dx * dx + dy * dy || 1;
		return shader("linear", {
			opaque,
			lut,
			x0,
			y0,
			ux: dx / lengthSquared,
			uy: dy / lengthSquared,
		});
	}
	let [cx, cy] = paint.center;
	let [rx, ry] = typeof paint.radius === "number" ? [paint.radius, paint.radius] : paint.radius;
	return shader("radial", { opaque, lut, cx, cy, invX: 1 / (rx || 1), invY: 1 / (ry || 1) });
}

/**
 * Writes the premultiplied colour of pixels `x0` to `x1` (exclusive) on row `y` into `out`,
 * four floats each from index `at`. Sampling happens at pixel centres, so a gradient is
 * symmetric across the canvas, and each pixel's colour depends only on its position, so any
 * split of a row into spans shades it identically.
 */
export function shadeSpan(
	shader: Shader,
	y: number,
	x0: number,
	x1: number,
	out: Float32Array,
	at = 0,
): void {
	let count = x1 - x0;
	if (count <= 0) return;
	if (shader.kind === "solid") {
		repeat(shader.rgba, 0, out, at, count);
		return;
	}
	if (shader.pattern) {
		shadeImage(shader.pattern, y, x0, count, out, at);
		return;
	}
	let lut = shader.lut;
	let end = at + count * 4;
	let py = y + 0.5;
	if (shader.kind === "linear") {
		let row = (0.5 - shader.x0) * shader.ux + (py - shader.y0) * shader.uy;
		if (shader.ux === 0) {
			repeat(lut, entryAt(row), out, at, count);
			return;
		}
		let base = row * LAST + 0.5;
		let step = shader.ux * LAST;
		for (let index = at, x = x0; index < end; index += 4, x++) {
			let position = base + x * step;
			let entry = position <= 0.5 ? 0 : (Math.min(position, LAST + 0.5) | 0) * 4;
			out[index] = lut[entry] as number;
			out[index + 1] = lut[entry + 1] as number;
			out[index + 2] = lut[entry + 2] as number;
			out[index + 3] = lut[entry + 3] as number;
		}
		return;
	}
	let dy = (py - shader.cy) * shader.invY;
	let dy2 = dy * dy;
	let { cx, invX } = shader;
	for (let index = at, x = x0; index < end; index += 4, x++) {
		let dx = (x + 0.5 - cx) * invX;
		let t = Math.sqrt(dx * dx + dy2);
		let entry = (t >= 1 ? LAST : (t * LAST + 0.5) | 0) * 4;
		out[index] = lut[entry] as number;
		out[index + 1] = lut[entry + 1] as number;
		out[index + 2] = lut[entry + 2] as number;
		out[index + 3] = lut[entry + 3] as number;
	}
}

/** The lookup-table index, times four, of gradient offset `t`, padded past both ends. */
function entryAt(t: number): number {
	return ((Math.min(1, Math.max(0, t)) * LAST + 0.5) | 0) * 4;
}

/**
 * Writes the colour at `source[from]` into `count` pixels of `out` from `at`, doubling the
 * written run with `copyWithin` so a long span costs a few block copies.
 */
function repeat(
	source: Float32Array,
	from: number,
	out: Float32Array,
	at: number,
	count: number,
): void {
	out[at] = source[from] as number;
	out[at + 1] = source[from + 1] as number;
	out[at + 2] = source[from + 2] as number;
	out[at + 3] = source[from + 3] as number;
	let end = at + count * 4;
	for (let filled = 4; at + filled < end; filled *= 2) {
		out.copyWithin(at + filled, at, Math.min(at + filled * 2, end) - filled);
	}
}

/** A colour as premultiplied RGBA, the form every blend in the canvas works in. */
function premultiply(color: Raster.Color): Float32Array {
	return Float32Array.of(color.r * color.a, color.g * color.a, color.b * color.a, color.a);
}

/**
 * Samples the stops into a table. Positions before the first stop take its colour and
 * positions after the last take the last one, which is CSS's padding behaviour.
 */
function bake(stops: Raster.Stop[]): Float32Array {
	let sorted = stops
		.map(([offset, color]) => [Math.min(1, Math.max(0, offset)), premultiply(color)] as const)
		.sort((left, right) => left[0] - right[0]);
	let lut = new Float32Array(LUT_SIZE * 4);
	let first = sorted[0];
	let last = sorted.at(-1);
	if (!first || !last) return lut;
	let next = 0;
	for (let entry = 0; entry < LUT_SIZE; entry++) {
		let t = entry / (LUT_SIZE - 1);
		while (next < sorted.length && (sorted[next]?.[0] ?? 1) < t) next++;
		let before = sorted[next - 1];
		let after = sorted[next];
		let from = before?.[1] ?? first[1];
		let to = after?.[1] ?? last[1];
		let mix =
			before && after && after[0] > before[0] ? (t - before[0]) / (after[0] - before[0]) : 0;
		if (!after) mix = 0;
		for (let channel = 0; channel < 4; channel++) {
			let a = (after ? from : to)[channel] ?? 0;
			let b = to[channel] ?? 0;
			lut[entry * 4 + channel] = a + (b - a) * mix;
		}
	}
	return lut;
}
