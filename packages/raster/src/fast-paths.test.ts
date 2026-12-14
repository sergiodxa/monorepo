/**
 * Checks every shortcut the canvas takes against a pixel-by-pixel reference: random rectangles,
 * paths, paints, layers and masks from a seeded generator, drawn by the canvas and by a plain
 * per-pixel shade-and-blend, must produce identical bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Shader } from "./paint.js";
import type { Raster } from "./types.js";

import { Canvas } from "./canvas.js";
import { compilePaint, imagePattern, linearGradient, radialGradient, shadeSpan } from "./paint.js";
import { Path } from "./path.js";
import { rasterize, windingCoverage } from "./rasterize.js";

/** The canvas's pixels, rendered wherever the default sends a canvas of its size. */
async function rendered(canvas: Canvas): Promise<Image> {
	return unwrap(await canvas.render());
}

const WIDTH = 48;
const HEIGHT = 36;

/** The last entry of a gradient's lookup table. */
const LAST = 1023;

/** A deterministic generator of numbers in `0–1`, so a failure reproduces from its seed. */
function random(seed: number): () => number {
	let state = seed >>> 0 || 1;
	return () => {
		state ^= state << 13;
		state ^= state >>> 17;
		state ^= state << 5;
		return (state >>> 0) / 4294967296;
	};
}

/** One drawing step, applied to the canvas and to the reference alike. */
type Step =
	| { kind: "rect"; x: number; y: number; width: number; height: number; paint: Raster.Paint }
	| { kind: "path"; path: Path; rule: "nonzero" | "evenodd"; paint: Raster.Paint }
	| { kind: "layer"; opacity: number; steps: Step[] }
	| { kind: "mask"; paint: Raster.Paint; steps: Step[] };

/** A coordinate that is whole half the time, so both the exact and the fractional edges occur. */
function coordinate(next: () => number, span: number): number {
	let value = next() * (span + 20) - 10;
	return next() < 0.5 ? Math.round(value) : value;
}

/** A colour that is opaque half the time. */
function colour(next: () => number): Raster.Color {
	return { r: next(), g: next(), b: next(), a: next() < 0.5 ? 1 : next() };
}

/** A small image, opaque or not, with every pixel random. */
function image(next: () => number, opaque: boolean): Image {
	let width = 2 + Math.floor(next() * 30);
	let height = 2 + Math.floor(next() * 30);
	let data = new Uint8ClampedArray(width * height * 4);
	for (let index = 0; index < data.length; index++) {
		data[index] = opaque && index % 4 === 3 ? 255 : Math.floor(next() * 256);
	}
	return { width, height, data };
}

/** Any paint: solid, a linear gradient (sometimes vertical or horizontal), radial, or an image. */
function paint(next: () => number): Raster.Paint {
	let choice = next();
	if (choice < 0.3) return colour(next);
	let opaque = next() < 0.5;
	let stops: Raster.Stop[] = [
		[0, { ...colour(next), a: opaque ? 1 : next() }],
		[next(), { ...colour(next), a: opaque ? 1 : next() }],
		[1, { ...colour(next), a: opaque ? 1 : next() }],
	];
	if (choice < 0.55) {
		let from: Raster.Point = [coordinate(next, WIDTH), coordinate(next, HEIGHT)];
		let direction = next();
		let to: Raster.Point = [
			direction < 0.33 ? from[0] : coordinate(next, WIDTH),
			direction > 0.66 ? from[1] : coordinate(next, HEIGHT),
		];
		return linearGradient({ from, to, stops });
	}
	if (choice < 0.75) {
		let radius: number | [number, number] =
			next() < 0.5 ? 4 + next() * 40 : [4 + next() * 40, 4 + next() * 40];
		return radialGradient({
			center: [coordinate(next, WIDTH), coordinate(next, HEIGHT)],
			radius,
			stops,
		});
	}
	let scale = next() < 0.5 ? 0.05 + next() * 0.9 : 1 + next() * 3;
	let source = image(next, next() < 0.5);
	return imagePattern({
		image: source,
		transform: [scale, 0, 0, scale, coordinate(next, WIDTH) - 10, coordinate(next, HEIGHT) - 10],
	});
}

/** A path: a rounded rectangle, a triangle, or a rectangle with a hole. */
function shape(next: () => number): Path {
	let x = coordinate(next, WIDTH);
	let y = coordinate(next, HEIGHT);
	let width = next() * WIDTH;
	let height = next() * HEIGHT;
	let choice = next();
	if (choice < 0.4) return Path.roundedRect(x, y, width, height, next() * 12);
	if (choice < 0.7) {
		return new Path()
			.moveTo(x, y)
			.lineTo(coordinate(next, WIDTH), coordinate(next, HEIGHT))
			.lineTo(coordinate(next, WIDTH), coordinate(next, HEIGHT));
	}
	return Path.rect(x, y, width, height)
		.moveTo(x + 2, y + 2)
		.lineTo(x + width / 2, y + 2)
		.lineTo(x + 2, y + height / 2);
}

/** A random sequence of steps, nesting at most one layer or mask deep. */
function steps(next: () => number, depth: number): Step[] {
	let list: Step[] = [];
	let count = 1 + Math.floor(next() * 5);
	for (let index = 0; index < count; index++) {
		let choice = next();
		if (depth === 0 && choice < 0.12) {
			list.push({ kind: "layer", opacity: next() < 0.2 ? 1 : next(), steps: steps(next, 1) });
		} else if (depth === 0 && choice < 0.24) {
			list.push({ kind: "mask", paint: paint(next), steps: steps(next, 1) });
		} else if (choice < 0.6) {
			list.push({
				kind: "rect",
				x: coordinate(next, WIDTH),
				y: coordinate(next, HEIGHT),
				width: next() < 0.2 ? WIDTH + 20 : next() * WIDTH,
				height: next() < 0.2 ? HEIGHT + 20 : next() * HEIGHT,
				paint: paint(next),
			});
		} else {
			list.push({
				kind: "path",
				path: shape(next),
				rule: next() < 0.7 ? "nonzero" : "evenodd",
				paint: paint(next),
			});
		}
	}
	return list;
}

/** Draws `list` on the canvas through its public methods. */
function drawCanvas(canvas: Canvas, list: Step[]): void {
	for (let step of list) {
		if (step.kind === "rect") canvas.fillRect(step.x, step.y, step.width, step.height, step.paint);
		else if (step.kind === "path") canvas.fillPath(step.path, step.paint, { rule: step.rule });
		else if (step.kind === "layer")
			canvas.layer({ opacity: step.opacity }, () => drawCanvas(canvas, step.steps));
		else canvas.mask(step.paint, () => drawCanvas(canvas, step.steps));
	}
}

/**
 * The premultiplied colour of pixel `(x, y)`: a gradient's lookup entry computed with the
 * general per-pixel formula, an image sampled one pixel at a time.
 */
function shadePixel(shader: Shader, x: number, y: number): [number, number, number, number] {
	if (shader.kind === "solid") return [...shader.rgba] as [number, number, number, number];
	let py = y + 0.5;
	let entry = 0;
	if (shader.kind === "linear") {
		let base = ((0.5 - shader.x0) * shader.ux + (py - shader.y0) * shader.uy) * LAST + 0.5;
		let position = base + x * (shader.ux * LAST);
		entry = position <= 0.5 ? 0 : (Math.min(position, LAST + 0.5) | 0) * 4;
	} else if (shader.kind === "radial") {
		let dy = (py - shader.cy) * shader.invY;
		let dx = (x + 0.5 - shader.cx) * shader.invX;
		let t = Math.sqrt(dx * dx + dy * dy);
		entry = (t >= 1 ? LAST : (t * LAST + 0.5) | 0) * 4;
	} else {
		let out = new Float32Array(4);
		shadeSpan(shader, y, x, x + 1, out);
		return [out[0] ?? 0, out[1] ?? 0, out[2] ?? 0, out[3] ?? 0];
	}
	let lut = shader.lut;
	return [lut[entry] ?? 0, lut[entry + 1] ?? 0, lut[entry + 2] ?? 0, lut[entry + 3] ?? 0];
}

/** Source-over of one shaded pixel at `coverage`, as every fill composites. */
function blendPixel(target: Float32Array, offset: number, color: number[], coverage: number): void {
	if (coverage <= 0) return;
	let alpha = Math.fround(color[3] ?? 0) * coverage;
	if (alpha <= 0) return;
	if (alpha >= 1) {
		target[offset] = color[0] ?? 0;
		target[offset + 1] = color[1] ?? 0;
		target[offset + 2] = color[2] ?? 0;
		target[offset + 3] = 1;
		return;
	}
	let keep = 1 - alpha;
	for (let channel = 0; channel < 3; channel++) {
		target[offset + channel] =
			Math.fround(color[channel] ?? 0) * coverage + (target[offset + channel] ?? 0) * keep;
	}
	target[offset + 3] = alpha + (target[offset + 3] ?? 0) * keep;
}

/** Draws `list` into `target` one pixel at a time, with no shortcut. */
function drawReference(target: Float32Array, list: Step[]): void {
	for (let step of list) {
		if (step.kind === "rect") {
			let shader = compilePaint(step.paint);
			let left = Math.max(0, step.x);
			let top = Math.max(0, step.y);
			let right = Math.min(WIDTH, step.x + step.width);
			let bottom = Math.min(HEIGHT, step.y + step.height);
			if (right <= left || bottom <= top) continue;
			for (let y = Math.floor(top); y < Math.ceil(bottom); y++) {
				let rowCoverage = Math.min(y + 1, bottom) - Math.max(y, top);
				for (let x = Math.floor(left); x < Math.ceil(right); x++) {
					let columnCoverage = Math.fround(Math.min(x + 1, right) - Math.max(x, left));
					blendPixel(
						target,
						(y * WIDTH + x) * 4,
						shadePixel(shader, x, y),
						columnCoverage * rowCoverage,
					);
				}
			}
		} else if (step.kind === "path") {
			let coverage = rasterize(step.path.segments, WIDTH, HEIGHT, step.rule);
			if (!coverage) continue;
			let shader = compilePaint(step.paint);
			for (let row = 0; row < coverage.height; row++) {
				let sum = 0;
				for (let column = 0; column < coverage.width; column++) {
					sum += coverage.accumulation[row * coverage.stride + column] ?? 0;
					let value = windingCoverage(sum, coverage.rule);
					let x = coverage.x + column;
					let y = coverage.y + row;
					blendPixel(target, (y * WIDTH + x) * 4, shadePixel(shader, x, y), value);
				}
			}
		} else {
			let layer = new Float32Array(WIDTH * HEIGHT * 4);
			drawReference(layer, step.steps);
			let mask = step.kind === "mask" ? compilePaint(step.paint) : null;
			let opacity = step.kind === "layer" ? Math.min(1, Math.max(0, step.opacity)) : 1;
			if (opacity <= 0) continue;
			for (let offset = 0; offset < layer.length; offset += 4) {
				let alpha = layer[offset + 3] ?? 0;
				if (alpha <= 0) continue;
				let pixel = offset / 4;
				let maskAlpha = mask
					? Math.fround(shadePixel(mask, pixel % WIDTH, Math.floor(pixel / WIDTH))[3])
					: 1;
				let scale = maskAlpha * opacity;
				if (scale <= 0) continue;
				let keep = 1 - alpha * scale;
				for (let channel = 0; channel < 4; channel++) {
					target[offset + channel] =
						(layer[offset + channel] ?? 0) * scale + (target[offset + channel] ?? 0) * keep;
				}
			}
		}
	}
}

/** Premultiplied floats as straight bytes, rounding as `toImage()` documents. */
function toBytes(pixels: Float32Array): Uint8ClampedArray {
	let data = new Uint8ClampedArray(pixels.length);
	for (let index = 0; index < pixels.length; index += 4) {
		let alpha = pixels[index + 3] ?? 0;
		if (alpha <= 0) continue;
		for (let channel = 0; channel < 3; channel++) {
			data[index + channel] = Math.round((pixels[index + channel] ?? 0) * (255 / alpha));
		}
		data[index + 3] = Math.round(alpha * 255);
	}
	return data;
}

/** The first pixel where two byte buffers differ, for a readable failure. */
function firstDifference(
	actual: Uint8ClampedArray,
	expected: Uint8ClampedArray,
): string | undefined {
	for (let index = 0; index < actual.length; index++) {
		if (actual[index] === expected[index]) continue;
		let pixel = index >> 2;
		let at = pixel * 4;
		let drawn = Array.from(actual.slice(at, at + 4)).join(",");
		let wanted = Array.from(expected.slice(at, at + 4)).join(",");
		return `pixel (${pixel % WIDTH}, ${Math.floor(pixel / WIDTH)}): ${drawn} vs ${wanted}`;
	}
	return undefined;
}

describe("fast paths match the per-pixel reference", () => {
	test.each(Array.from({ length: 400 }, (_, index) => index + 1))(
		"random scene %i",
		async (seed) => {
			let next = random(seed * 2654435761);
			let list = steps(next, 0);
			let canvas = new Canvas(WIDTH, HEIGHT);
			drawCanvas(canvas, list);
			let reference = new Float32Array(WIDTH * HEIGHT * 4);
			drawReference(reference, list);
			expect(firstDifference((await rendered(canvas)).data, toBytes(reference))).toBeUndefined();
		},
	);
});
