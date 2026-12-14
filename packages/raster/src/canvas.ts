/**
 * The drawing surface: premultiplied RGBA in floating point, composited source-over in sRGB
 * the way browsers blend, and quantised to bytes only on output, so stacked translucent
 * layers never accumulate rounding. Layers and masks draw offscreen and composite once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { iife } from "@sdxc/iife";

import type { Shader } from "./paint.js";
import type { Raster } from "./types.js";

import { compilePaint, shadeSpan } from "./paint.js";
import { Path } from "./path.js";
import { rasterize, windingCoverage } from "./rasterize.js";
import { fitText } from "./text.js";

/** One drawing surface on the layer stack, with the box its drawing has touched so far. */
interface Layer {
	pixels: Float32Array;
	/** `[left, top, right, bottom]` in whole pixels, right and bottom exclusive; empty when left >= right. */
	bounds: [number, number, number, number];
}

/**
 * A fixed-size image to draw on. Every method draws onto the innermost open layer, so a
 * template can wrap any group of calls in `layer()` or `mask()` without changing them.
 *
 * @example let canvas = new Canvas(1200, 630); canvas.fillRect(0, 0, 1200, 630, color("#0b0c10"))
 */
export class Canvas {
	readonly width: number;
	readonly height: number;
	/** Open layers, innermost last; the first is the canvas itself. */
	#stack: Layer[];
	/** One row of premultiplied colour, reused by every fill to shade a span at a time. */
	#span: Float32Array;
	/** One row of a mask's colour, kept apart from `#span` since compositing reads both. */
	#maskSpan: Float32Array;
	/**
	 * Offscreen surfaces from finished layers, cleared where they were drawn on, so opening a
	 * layer costs the area its drawing touches instead of a fresh canvas-sized allocation.
	 */
	#spare: Float32Array[] = [];

	/** Starts fully transparent; paint a background first for an opaque image. */
	constructor(width: number, height: number) {
		this.width = Math.max(1, Math.floor(width));
		this.height = Math.max(1, Math.floor(height));
		this.#stack = [this.#newLayer()];
		this.#span = new Float32Array(this.width * 4);
		this.#maskSpan = new Float32Array(this.width * 4);
	}

	/**
	 * Fills an axis-aligned rectangle. Fractional edges cover their pixels partially, so a
	 * 1 px line placed between two pixels renders as two half-strength ones, exactly as in a
	 * browser. Fully covered pixels of an opaque paint are shaded straight onto the canvas.
	 */
	fillRect(x: number, y: number, width: number, height: number, paint: Raster.Paint): void {
		let left = Math.max(0, x);
		let top = Math.max(0, y);
		let right = Math.min(this.width, x + width);
		let bottom = Math.min(this.height, y + height);
		if (right <= left || bottom <= top) return;
		let shader = compilePaint(paint);
		let layer = this.#layer();
		let target = layer.pixels;
		let x0 = Math.floor(left);
		let x1 = Math.ceil(right);
		let count = x1 - x0;
		let span = this.#span;
		let first = Math.fround(Math.min(x0 + 1, right) - left);
		let last = Math.fround(right - Math.max(x1 - 1, left));
		/** The columns every row covers fully: all but a fractional first or last one. */
		let solidFrom = first === 1 ? x0 : x0 + 1;
		let solidTo = Math.max(solidFrom, count > 1 && last < 1 ? x1 - 1 : x1);
		for (let row = Math.floor(top); row < Math.ceil(bottom); row++) {
			let rowCoverage = Math.min(row + 1, bottom) - Math.max(row, top);
			let offset = row * this.width * 4;
			let direct = shader.opaque && rowCoverage === 1 && solidTo > solidFrom;
			if (shader.kind !== "solid" && (!direct || solidFrom > x0 || solidTo < x1)) {
				shadeSpan(shader, row, x0, x1, span);
			}
			if (direct) {
				if (shader.kind === "solid") {
					repeatPixel(shader.rgba, target, offset + solidFrom * 4, offset + solidTo * 4);
				} else {
					shadeSpan(shader, row, solidFrom, solidTo, target, offset + solidFrom * 4);
				}
				if (solidFrom > x0) blendShaded(shader, target, offset + x0 * 4, span, 0, 1, first);
				if (solidTo < x1) {
					blendShaded(shader, target, offset + (x1 - 1) * 4, span, count - 1, 1, last);
				}
				continue;
			}
			blendShaded(shader, target, offset + x0 * 4, span, 0, 1, first * rowCoverage);
			if (count === 1) continue;
			blendShaded(shader, target, offset + (x0 + 1) * 4, span, 1, count - 2, rowCoverage);
			blendShaded(shader, target, offset + (x1 - 1) * 4, span, count - 1, 1, last * rowCoverage);
		}
		touch(layer, x0, Math.floor(top), x1, Math.ceil(bottom));
	}

	/**
	 * Fills a path with antialiased edges; overlapping contours combine by `rule`. A row's
	 * coverage changes only at cells an edge crossed, so it is filled run by run: a fully
	 * covered run of an opaque paint is shaded straight onto the canvas, any other blended.
	 */
	fillPath(path: Path, paint: Raster.Paint, options: Raster.FillOptions = {}): void {
		let coverage = rasterize(path.segments, this.width, this.height, options.rule);
		if (!coverage) return;
		let shader = compilePaint(paint);
		let layer = this.#layer();
		let { accumulation, rule, stride, width } = coverage;
		for (let row = 0; row < coverage.height; row++) {
			let y = coverage.y + row;
			let base = row * stride;
			let offset = (y * this.width + coverage.x) * 4;
			let sum = 0;
			let column = 0;
			while (column < width) {
				sum += accumulation[base + column] as number;
				let end = column + 1;
				while (end < width && accumulation[base + end] === 0) end++;
				let value = windingCoverage(sum, rule);
				if (value > 0) {
					this.#fillRun(
						shader,
						layer.pixels,
						y,
						coverage.x + column,
						end - column,
						value,
						offset + column * 4,
					);
				}
				column = end;
			}
		}
		touch(layer, coverage.x, coverage.y, coverage.x + width, coverage.y + coverage.height);
	}

	/** Fills `count` pixels of row `y` from `x` at one coverage. */
	#fillRun(
		shader: Shader,
		target: Float32Array,
		y: number,
		x: number,
		count: number,
		coverage: number,
		offset: number,
	): void {
		let span = this.#span;
		if (coverage === 1 && shader.opaque) {
			if (shader.kind === "solid") repeatPixel(shader.rgba, target, offset, offset + count * 4);
			else shadeSpan(shader, y, x, x + count, target, offset);
			return;
		}
		if (shader.kind !== "solid") shadeSpan(shader, y, x, x + count, span);
		blendShaded(shader, target, offset, span, 0, count, coverage);
	}

	/**
	 * Draws `draw`'s calls offscreen and composites the result once at `opacity`, so shapes
	 * that overlap inside the layer fade as one image instead of showing through each other.
	 */
	layer(options: Raster.LayerOptions, draw: () => void): void {
		let opacity = Math.min(1, Math.max(0, options.opacity ?? 1));
		this.#offscreen(draw, null, opacity);
	}

	/**
	 * Draws `draw`'s calls offscreen and composites each pixel scaled by the paint's alpha
	 * there; a radial gradient to transparent fades the group out from its centre.
	 */
	mask(paint: Raster.Paint, draw: () => void): void {
		this.#offscreen(draw, compilePaint(paint), 1);
	}

	/**
	 * Lays out and fills text, wrapping, shrinking and truncating it to the box `options`
	 * describe. Each line fills as one path, so overlapping glyphs never double their ink.
	 *
	 * @returns The fitted size, lines and extent, for placing whatever follows
	 */
	text(content: string, options: Raster.TextOptions): Raster.TextMetrics {
		let fitted = fitText(content, options);
		let paint = options.paint;
		if (paint) {
			fitted.lines.forEach((line, index) => {
				let layout = options.font.layout(line, fitted.size, {
					tracking: fitted.tracking,
					kerning: options.kerning ?? true,
				});
				let align = options.align ?? "start";
				let originX = iife(() => {
					if (align === "center") return options.x - layout.width / 2;
					if (align === "end") return options.x - layout.width;
					return options.x;
				});
				let baseline = options.y + index * fitted.size * fitted.lineHeight;
				let path = new Path();
				for (let glyph of layout.glyphs) {
					Path.from(options.font.path(glyph.glyph, fitted.size, originX + glyph.x, baseline), path);
				}
				this.fillPath(path, paint);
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
	 * The image as straight RGBA bytes, the layout of the web's `ImageData` that every
	 * `@sdxc/image` codec encodes. Layers still open are left out.
	 *
	 * @example return new Response(png.encode(canvas.toImage()).stream());
	 */
	toImage(): Image {
		let base = this.#stack[0];
		let data = new Uint8ClampedArray(this.width * this.height * 4);
		if (!base) return { width: this.width, height: this.height, data };
		let source = base.pixels;
		let left = base.bounds[0];
		let right = base.bounds[2];
		for (let row = base.bounds[1]; row < base.bounds[3]; row++) {
			let end = (row * this.width + right) * 4;
			for (let index = (row * this.width + left) * 4; index < end; index += 4) {
				let alpha = source[index + 3] as number;
				if (alpha <= 0) continue;
				let scale = 255 / alpha;
				data[index] = ((source[index] as number) * scale + 0.5) | 0;
				data[index + 1] = ((source[index + 1] as number) * scale + 0.5) | 0;
				data[index + 2] = ((source[index + 2] as number) * scale + 0.5) | 0;
				data[index + 3] = (alpha * 255 + 0.5) | 0;
			}
		}
		return { width: this.width, height: this.height, data };
	}

	/** A fresh transparent surface the size of the canvas, with nothing drawn on it yet. */
	#newLayer(): Layer {
		return { pixels: new Float32Array(this.width * this.height * 4), bounds: [0, 0, 0, 0] };
	}

	/** The innermost open layer, which every drawing call writes to. */
	#layer(): Layer {
		return this.#stack.at(-1) ?? this.#newLayer();
	}

	/**
	 * Runs `draw` on a fresh transparent layer, then composites it onto the layer beneath,
	 * scaling each pixel by `opacity` and, with a mask, by the mask's alpha there. Only the
	 * box the drawing touched is composited, and the layer is popped even when `draw` throws.
	 */
	#offscreen(draw: () => void, mask: Shader | null, opacity: number): void {
		let layer: Layer = {
			pixels: this.#spare.pop() ?? new Float32Array(this.width * this.height * 4),
			bounds: [0, 0, 0, 0],
		};
		this.#stack.push(layer);
		try {
			draw();
		} finally {
			this.#stack.pop();
		}
		let target = this.#layer();
		let left = layer.bounds[0];
		let top = layer.bounds[1];
		let right = layer.bounds[2];
		let bottom = layer.bounds[3];
		let pixels = layer.pixels;
		if (right > left && bottom > top && opacity > 0) {
			composite(pixels, target.pixels, this.width, layer.bounds, mask, this.#maskSpan, opacity);
			touch(target, left, top, right, bottom);
		}
		for (let start = (top * this.width + left) * 4; start < bottom * this.width * 4;) {
			pixels.fill(0, start, start + (right - left) * 4);
			start += this.width * 4;
		}
		this.#spare.push(pixels);
	}
}

/**
 * Composites the box `bounds` of a finished layer onto `into`, each pixel scaled by `opacity`
 * and, with a mask, by the mask's alpha there. The mask is shaded only over runs the layer
 * drew on, so a sparse layer under a full-canvas mask costs what it drew.
 */
function composite(
	pixels: Float32Array,
	into: Float32Array,
	width: number,
	bounds: Layer["bounds"],
	mask: Shader | null,
	maskSpan: Float32Array,
	opacity: number,
): void {
	let left = bounds[0];
	let right = bounds[2];
	for (let y = bounds[1]; y < bounds[3]; y++) {
		let rowOffset = y * width * 4;
		let start = -1;
		let end = rowOffset + right * 4;
		for (let alpha = rowOffset + left * 4 + 3; alpha < end; alpha += 4) {
			if ((pixels[alpha] as number) > 0) {
				if (start < 0) start = alpha;
				continue;
			}
			if (start < 0) continue;
			compositeRun(pixels, into, y, start - 3, alpha - 3, rowOffset, mask, maskSpan, opacity);
			start = -1;
		}
		if (start >= 0)
			compositeRun(pixels, into, y, start - 3, end, rowOffset, mask, maskSpan, opacity);
	}
}

/**
 * Composites the layer's pixels from index `from` to `to` of row `y`, which starts at
 * `rowOffset`, onto the same pixels of `into`, scaled by `opacity` and, with a mask, by the
 * mask's alpha at each, shaded for just this run.
 */
function compositeRun(
	pixels: Float32Array,
	into: Float32Array,
	y: number,
	from: number,
	to: number,
	rowOffset: number,
	mask: Shader | null,
	maskSpan: Float32Array,
	opacity: number,
): void {
	if (mask) shadeSpan(mask, y, (from - rowOffset) / 4, (to - rowOffset) / 4, maskSpan);
	let shift = from - 3;
	for (let offset = from; offset < to; offset += 4) {
		let alpha = pixels[offset + 3] as number;
		let scale = mask ? (maskSpan[offset - shift] as number) * opacity : opacity;
		if (scale <= 0) continue;
		let keep = 1 - alpha * scale;
		into[offset] = (pixels[offset] as number) * scale + (into[offset] as number) * keep;
		into[offset + 1] = (pixels[offset + 1] as number) * scale + (into[offset + 1] as number) * keep;
		into[offset + 2] = (pixels[offset + 2] as number) * scale + (into[offset + 2] as number) * keep;
		into[offset + 3] = alpha * scale + (into[offset + 3] as number) * keep;
	}
}

/**
 * Composites `count` shaded pixels from `span` (starting at index `from`) onto `target` at
 * `start`, all at one `coverage`. A fully covered opaque pixel is copied and a transparent one
 * skipped, which together are most of any large fill; colour is premultiplied, so a pixel
 * with no alpha adds nothing.
 */
function blendUniform(
	target: Float32Array,
	start: number,
	span: Float32Array,
	from: number,
	count: number,
	coverage: number,
): void {
	if (coverage <= 0) return;
	let offset = start;
	let end = from + count * 4;
	if (coverage === 1) {
		for (let index = from; index < end; index += 4, offset += 4) {
			let alpha = span[index + 3] as number;
			if (alpha <= 0) continue;
			if (alpha >= 1) {
				target[offset] = span[index] as number;
				target[offset + 1] = span[index + 1] as number;
				target[offset + 2] = span[index + 2] as number;
				target[offset + 3] = 1;
				continue;
			}
			let keep = 1 - alpha;
			target[offset] = (span[index] as number) + (target[offset] as number) * keep;
			target[offset + 1] = (span[index + 1] as number) + (target[offset + 1] as number) * keep;
			target[offset + 2] = (span[index + 2] as number) + (target[offset + 2] as number) * keep;
			target[offset + 3] = alpha + (target[offset + 3] as number) * keep;
		}
		return;
	}
	for (let index = from; index < end; index += 4, offset += 4) {
		let alpha = (span[index + 3] as number) * coverage;
		if (alpha <= 0) continue;
		if (alpha >= 1) {
			target[offset] = span[index] as number;
			target[offset + 1] = span[index + 1] as number;
			target[offset + 2] = span[index + 2] as number;
			target[offset + 3] = 1;
			continue;
		}
		let keep = 1 - alpha;
		target[offset] = (span[index] as number) * coverage + (target[offset] as number) * keep;
		target[offset + 1] =
			(span[index + 1] as number) * coverage + (target[offset + 1] as number) * keep;
		target[offset + 2] =
			(span[index + 2] as number) * coverage + (target[offset + 2] as number) * keep;
		target[offset + 3] = alpha + (target[offset + 3] as number) * keep;
	}
}

/**
 * Composites `count` pixels at one `coverage` onto `target` from `start`: a solid paint's one
 * colour, or the colours shaded into `span` from pixel `from`.
 */
function blendShaded(
	shader: Shader,
	target: Float32Array,
	start: number,
	span: Float32Array,
	from: number,
	count: number,
	coverage: number,
): void {
	if (shader.kind === "solid") blendSolid(target, start, shader.rgba, count, coverage);
	else blendUniform(target, start, span, from * 4, count, coverage);
}

/**
 * Composites one premultiplied colour over `count` pixels of `target` from `start` at one
 * `coverage`, with `blendUniform`'s arithmetic hoisted out of the loop, since every pixel of a
 * solid run blends the same source.
 */
function blendSolid(
	target: Float32Array,
	start: number,
	rgba: Float32Array,
	count: number,
	coverage: number,
): void {
	let alpha = (rgba[3] as number) * coverage;
	if (coverage <= 0 || alpha <= 0) return;
	let end = start + count * 4;
	if (alpha >= 1) {
		repeatPixel(rgba, target, start, end);
		return;
	}
	let r = (rgba[0] as number) * coverage;
	let g = (rgba[1] as number) * coverage;
	let b = (rgba[2] as number) * coverage;
	let keep = 1 - alpha;
	for (let offset = start; offset < end; offset += 4) {
		target[offset] = r + (target[offset] as number) * keep;
		target[offset + 1] = g + (target[offset + 1] as number) * keep;
		target[offset + 2] = b + (target[offset + 2] as number) * keep;
		target[offset + 3] = alpha + (target[offset + 3] as number) * keep;
	}
}

/**
 * Writes an opaque colour's channels, alpha 1, into every pixel from `start` to `end`; a long
 * run is copied in blocks, doubling what has been written so far.
 */
function repeatPixel(rgba: Float32Array, target: Float32Array, start: number, end: number): void {
	if (end - start > 64) {
		repeatPixel(rgba, target, start, start + 4);
		for (let filled = 4; start + filled < end; filled *= 2) {
			target.copyWithin(start + filled, start, Math.min(start + filled * 2, end) - filled);
		}
		return;
	}
	for (let offset = start; offset < end; offset += 4) {
		target[offset] = rgba[0] as number;
		target[offset + 1] = rgba[1] as number;
		target[offset + 2] = rgba[2] as number;
		target[offset + 3] = 1;
	}
}

/** Grows a layer's touched box to include the pixels from `(left, top)` to `(right, bottom)`. */
function touch(layer: Layer, left: number, top: number, right: number, bottom: number): void {
	let bounds = layer.bounds;
	if (bounds[2] <= bounds[0]) {
		layer.bounds = [left, top, right, bottom];
		return;
	}
	layer.bounds = [
		Math.min(bounds[0], left),
		Math.min(bounds[1], top),
		Math.max(bounds[2], right),
		Math.max(bounds[3], bottom),
	];
}
