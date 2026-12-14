/**
 * The drawing surface callers hold: every call records a command, and `render()` replays the
 * recording into pixels, on a worker thread when the work is worth one. Text is laid out here,
 * as it is recorded, so its metrics come back synchronously for placing what follows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Font } from "@sdxc/font";
import type { Image, ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { iife } from "@sdxc/iife";

import type { RenderJob } from "./job.js";
import type { Raster } from "./types.js";

import { estimate, estimatePaint } from "./estimate.js";
import { OP, encodePaint, packOutline } from "./job.js";
import { Path } from "./path.js";
import { renderJob } from "./render.js";
import { fitText } from "./text.js";

/**
 * Each font's glyph outlines, packed once and shared by every canvas, so a font drawn by many
 * renders is read once per glyph.
 */
const OUTLINES = new WeakMap<Font, Map<number, Float64Array>>();

/** A box in pixels as `[left, top, right, bottom]`, empty when left >= right. */
type Box = [number, number, number, number];

/**
 * A fixed-size image to draw on. Every method records onto the innermost open layer, so a
 * template can wrap any group of calls in `layer()` or `mask()` without changing them, and
 * nothing is drawn until `render()`.
 *
 * @example let canvas = new Canvas(1200, 630); canvas.fillRect(0, 0, 1200, 630, color("#0b0c10"))
 */
export class Canvas {
	readonly width: number;
	readonly height: number;
	#commands = new Float64Array(256);
	#length = 0;
	#images: Image[] = [];
	#imageIndex = new Map<Image, number>();
	#outlines = new Float64Array(1024);
	#outlineLength = 0;
	#glyphs: number[] = [];
	#slots = new Map<Font, Map<number, number>>();
	/** Estimated nanoseconds of replay so far, reading the pixels included. */
	#cost: number;
	/** The box each open layer's drawing has touched, innermost last; the first is the canvas. */
	#touched: Box[] = [[0, 0, 0, 0]];

	/** Starts fully transparent; paint a background first for an opaque image. */
	constructor(width: number, height: number) {
		this.width = Math.max(1, Math.floor(width));
		this.height = Math.max(1, Math.floor(height));
		this.#cost = estimate.read(this.width * this.height);
	}

	/**
	 * Fills an axis-aligned rectangle. Fractional edges cover their pixels partially, so a
	 * 1 px line placed between two pixels renders as two half-strength ones, exactly as in a
	 * browser.
	 */
	fillRect(x: number, y: number, width: number, height: number, paint: Raster.Paint): void {
		let box = this.#clip([x, y, x + width, y + height]);
		if (!box) return;
		let cost = estimate.fill(area(box), estimatePaint(paint));
		let numbers = [OP.RECT, cost, x, y, width, height];
		encodePaint(paint, numbers, (image) => this.#image(image));
		this.#record(numbers, cost, box);
	}

	/**
	 * Fills a path with antialiased edges; overlapping contours combine by `rule`. The path's
	 * edges are copied as they are now, so changing the path afterwards leaves this fill as drawn.
	 */
	fillPath(path: Path, paint: Raster.Paint, options: Raster.FillOptions = {}): void {
		let segments = path.segments;
		let box = this.#clip(bounds(segments));
		if (!box) return;
		let cost = estimate.path(segments.length / 4, area(box), estimatePaint(paint));
		let numbers = [OP.PATH, cost, options.rule === "evenodd" ? 1 : 0];
		encodePaint(paint, numbers, (image) => this.#image(image));
		numbers.push(segments.length);
		this.#record(numbers, cost, box, segments);
	}

	/**
	 * Draws `draw`'s calls offscreen and composites the result once at `opacity`, so shapes
	 * that overlap inside the layer fade as one image instead of showing through each other.
	 */
	layer(options: Raster.LayerOptions, draw: () => void): void {
		let opacity = Math.min(1, Math.max(0, options.opacity ?? 1));
		this.#offscreen([OP.LAYER, 0, opacity], 0, draw);
	}

	/**
	 * Draws `draw`'s calls offscreen and composites each pixel scaled by the paint's alpha
	 * there; a radial gradient to transparent fades the group out from its centre.
	 */
	mask(paint: Raster.Paint, draw: () => void): void {
		let numbers = [OP.MASK, 0];
		encodePaint(paint, numbers, (image) => this.#image(image));
		this.#offscreen(numbers, estimatePaint(paint), draw);
	}

	/**
	 * Lays out text, wrapping, shrinking and truncating it to the box `options` describe, and
	 * records its fill. Each line fills as one path, so overlapping glyphs never double their ink.
	 *
	 * @returns The fitted size, lines and extent, for placing whatever follows
	 */
	text(content: string, options: Raster.TextOptions): Raster.TextMetrics {
		let fitted = fitText(content, options);
		let paint = options.paint;
		if (paint) {
			let font = options.font;
			let align = options.align ?? "start";
			fitted.lines.forEach((line, index) => {
				let layout = font.layout(line, fitted.size, {
					tracking: fitted.tracking,
					kerning: options.kerning ?? true,
				});
				if (layout.glyphs.length === 0) return;
				let originX = iife(() => {
					if (align === "center") return options.x - layout.width / 2;
					if (align === "end") return options.x - layout.width;
					return options.x;
				});
				let baseline = options.y + index * fitted.size * fitted.lineHeight;
				let ascent = (Math.max(font.ascender, font.bbox.yMax) / font.unitsPerEm) * fitted.size;
				let descent = (-Math.min(font.descender, font.bbox.yMin) / font.unitsPerEm) * fitted.size;
				let box = this.#clip([
					originX - fitted.size,
					baseline - ascent,
					originX + layout.width + fitted.size,
					baseline + descent,
				]) ?? [0, 0, 0, 0];
				let cost = estimate.text(layout.glyphs.length, area(box), estimatePaint(paint));
				let numbers = [OP.TEXT, cost];
				encodePaint(paint, numbers, (image) => this.#image(image));
				numbers.push(fitted.size, layout.glyphs.length);
				for (let glyph of layout.glyphs) {
					numbers.push(this.#slot(font, glyph.glyph), originX + glyph.x, baseline);
				}
				this.#record(numbers, cost, box);
			});
		}
		return { size: fitted.size, lines: fitted.lines, width: fitted.width, height: fitted.height };
	}

	/** The metrics `text` would produce, without drawing. */
	measureText(content: string, options: Raster.TextOptions): Raster.TextMetrics {
		let { height, lines, size, width } = fitText(content, options);
		return { size, lines, width, height };
	}

	/**
	 * Draws everything recorded so far into straight RGBA bytes, the layout of the web's
	 * `ImageData` that every `@sdxc/image` codec encodes. Layers still open are left out, and
	 * images are read now, so an image's pixels must not change until the render settles.
	 *
	 * @returns The image, in an `ArrayBuffer` of its own, or an `ImageError` with code
	 *   `"aborted"` when the signal fired or the pool closed, or `"corrupt"` when the thread crashed
	 * @example let image = await canvas.render(); if (isFailure(image)) return image;
	 * @example let image = await canvas.render({ signal: request.signal, thread: false });
	 */
	render(options: Raster.RenderOptions = {}): Promise<Result<Image, ImageError>> {
		let job: RenderJob = {
			width: this.width,
			height: this.height,
			commands: this.#commands.subarray(0, this.#length),
			images: this.#images.slice(),
			outlines: this.#outlines.subarray(0, this.#outlineLength),
			glyphs: Float64Array.from(this.#glyphs),
		};
		return renderJob(job, this.#cost, options);
	}

	/**
	 * Records the drawing `draw` does between the layer's opening and closing commands, and
	 * estimates compositing the box it touched; the layer closes even when `draw` throws.
	 */
	#offscreen(open: number[], maskCost: number, draw: () => void): void {
		this.#append(open);
		this.#cost += estimate.layer(this.width * this.height);
		this.#touched.push([0, 0, 0, 0]);
		try {
			draw();
		} finally {
			let box = this.#touched.pop() as Box;
			let cost = estimate.composite(area(box), maskCost);
			this.#record([OP.POP, cost], cost, box);
		}
	}

	/** Appends a command and adds its cost, growing the open layer's touched box by `box`. */
	#record(numbers: number[], cost: number, box: Box, tail?: readonly number[]): void {
		this.#append(numbers, tail);
		this.#cost += cost;
		let touched = this.#touched.at(-1) as Box;
		if (area(box) === 0) return;
		if (area(touched) === 0) touched.splice(0, 4, ...box);
		else {
			touched.splice(
				0,
				4,
				Math.min(touched[0], box[0]),
				Math.min(touched[1], box[1]),
				Math.max(touched[2], box[2]),
				Math.max(touched[3], box[3]),
			);
		}
	}

	/** Writes `numbers`, then `tail`, at the end of the command stream, growing it by doubling. */
	#append(numbers: number[], tail: readonly number[] = []): void {
		let needed = this.#length + numbers.length + tail.length;
		if (needed > this.#commands.length) {
			let grown = new Float64Array(Math.max(needed, this.#commands.length * 2));
			grown.set(this.#commands.subarray(0, this.#length));
			this.#commands = grown;
		}
		this.#commands.set(numbers, this.#length);
		this.#commands.set(tail, this.#length + numbers.length);
		this.#length = needed;
	}

	/** The index the job carries `image` at, registering it on first use. */
	#image(image: Image): number {
		let index = this.#imageIndex.get(image);
		if (index !== undefined) return index;
		index = this.#images.push(image) - 1;
		this.#imageIndex.set(image, index);
		this.#cost += estimate.image(image.width * image.height);
		return index;
	}

	/** The slot the job carries `glyph` of `font` at, copying its outline in on first use. */
	#slot(font: Font, glyph: number): number {
		let slots = this.#slots.get(font);
		if (!slots) {
			slots = new Map();
			this.#slots.set(font, slots);
		}
		let slot = slots.get(glyph);
		if (slot !== undefined) return slot;
		let outline = outlineOf(font, glyph);
		let start = this.#outlineLength;
		let end = start + outline.length;
		if (end > this.#outlines.length) {
			let grown = new Float64Array(Math.max(end, this.#outlines.length * 2));
			grown.set(this.#outlines.subarray(0, start));
			this.#outlines = grown;
		}
		this.#outlines.set(outline, start);
		this.#outlineLength = end;
		slot = this.#glyphs.push(start, end, font.unitsPerEm) / 3 - 1;
		slots.set(glyph, slot);
		return slot;
	}

	/** `box` clipped to the canvas, or `null` when nothing of it is on the canvas. */
	#clip(box: Box): Box | null {
		let left = Math.max(0, Math.floor(box[0]));
		let top = Math.max(0, Math.floor(box[1]));
		let right = Math.min(this.width, Math.ceil(box[2]));
		let bottom = Math.min(this.height, Math.ceil(box[3]));
		if (!(right > left && bottom > top)) return null;
		return [left, top, right, bottom];
	}
}

/** `glyph`'s outline in font units, packed on its first use by any canvas. */
function outlineOf(font: Font, glyph: number): Float64Array {
	let glyphs = OUTLINES.get(font);
	if (!glyphs) {
		glyphs = new Map();
		OUTLINES.set(font, glyphs);
	}
	let outline = glyphs.get(glyph);
	if (!outline) {
		outline = packOutline(font.outline(glyph));
		glyphs.set(glyph, outline);
	}
	return outline;
}

/** The box around flattened edges, four numbers each; empty for no edges. */
function bounds(segments: readonly number[]): Box {
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	for (let index = 0; index < segments.length; index += 2) {
		let x = segments[index] as number;
		let y = segments[index + 1] as number;
		if (x < minX) minX = x;
		if (x > maxX) maxX = x;
		if (y < minY) minY = y;
		if (y > maxY) maxY = y;
	}
	return [minX, minY, maxX, maxY];
}

/** Pixels in `box`, 0 when it is empty. */
function area(box: Box): number {
	return Math.max(0, box[2] - box[0]) * Math.max(0, box[3] - box[1]);
}
