/**
 * The pixels a recording replays onto: premultiplied RGBA in floating point, composited
 * source-over in sRGB the way browsers blend, and quantised to bytes only on output, so stacked
 * translucent layers never accumulate rounding. Layers and masks draw offscreen and composite once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Shader } from "./paint.js";

import { shadeSpan } from "./paint.js";
import { rasterize, windingCoverage } from "./rasterize.js";

/** One drawing surface on the layer stack, with the box its drawing has touched so far. */
interface Layer {
	pixels: Float32Array;
	/** `[left, top, right, bottom]` in whole pixels, right and bottom exclusive; empty when left >= right. */
	bounds: [number, number, number, number];
	/** How the layer composites onto the one beneath once popped; unused for the base. */
	mask: Shader | null;
	opacity: number;
}

/**
 * A fixed-size stack of layers. Every fill draws onto the innermost open layer, and `pop`
 * composites it onto the one beneath; reading the pixels reads the base alone, so a layer
 * still open is left out.
 */
export class Surface {
	readonly width: number;
	readonly height: number;
	/** Open layers, innermost last; the first is the surface itself. */
	#stack: Layer[];
	/** One row of premultiplied colour, reused by every fill to shade a span at a time. */
	#span: Float32Array;
	/** One row of a mask's colour, kept apart from `#span` since compositing reads both. */
	#maskSpan: Float32Array;
	/**
	 * Offscreen surfaces from finished layers, cleared where they were drawn on, so opening a
	 * layer costs the area its drawing touches instead of a fresh surface-sized allocation.
	 */
	#spare: Float32Array[] = [];

	/** Starts fully transparent; `width` and `height` are whole pixels, at least 1. */
	constructor(width: number, height: number) {
		this.width = width;
		this.height = height;
		this.#stack = [this.#newLayer(null, 1)];
		this.#span = new Float32Array(this.width * 4);
		this.#maskSpan = new Float32Array(this.width * 4);
	}

	/**
	 * Fills an axis-aligned rectangle. Fractional edges cover their pixels partially, so a
	 * 1 px line placed between two pixels renders as two half-strength ones, exactly as in a
	 * browser. Fully covered pixels of an opaque paint are shaded straight onto the surface.
	 */
	fillRect(x: number, y: number, width: number, height: number, shader: Shader): void {
		let left = Math.max(0, x);
		let top = Math.max(0, y);
		let right = Math.min(this.width, x + width);
		let bottom = Math.min(this.height, y + height);
		if (right <= left || bottom <= top) return;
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
	 * Fills flattened edges, four numbers each, with antialiased edges; overlapping contours
	 * combine by `rule`. A row's coverage changes only at cells an edge crossed, so it is filled
	 * run by run: a fully covered run of an opaque paint is shaded straight onto the surface.
	 */
	fillPath(segments: ArrayLike<number>, shader: Shader, rule: "nonzero" | "evenodd"): void {
		let coverage = rasterize(segments, this.width, this.height, rule);
		if (!coverage) return;
		let layer = this.#layer();
		let { accumulation, stride, width } = coverage;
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
				let value = windingCoverage(sum, coverage.rule);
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

	/**
	 * Opens a transparent layer that later fills draw onto. Popped, it composites each pixel
	 * scaled by `opacity` and, with a mask, by the mask's alpha there.
	 */
	push(mask: Shader | null, opacity: number): void {
		let pixels = this.#spare.pop() ?? new Float32Array(this.width * this.height * 4);
		this.#stack.push({ pixels, bounds: [0, 0, 0, 0], mask, opacity });
	}

	/**
	 * Composites the innermost layer onto the one beneath, only over the box its drawing
	 * touched, and keeps its cleared pixels for the next layer. Popping the base does nothing.
	 */
	pop(): void {
		if (this.#stack.length < 2) return;
		let layer = this.#stack.pop() as Layer;
		let target = this.#layer();
		let [left, top, right, bottom] = layer.bounds;
		let pixels = layer.pixels;
		if (right > left && bottom > top && layer.opacity > 0) {
			composite(
				pixels,
				target.pixels,
				this.width,
				layer.bounds,
				layer.mask,
				this.#maskSpan,
				layer.opacity,
			);
			touch(target, left, top, right, bottom);
		}
		for (let start = (top * this.width + left) * 4; start < bottom * this.width * 4;) {
			pixels.fill(0, start, start + (right - left) * 4);
			start += this.width * 4;
		}
		this.#spare.push(pixels);
	}

	/** The rows of the base layer anything was drawn on, as `[top, bottom)`. */
	get drawnRows(): [number, number] {
		let bounds = this.#stack[0]?.bounds ?? [0, 0, 0, 0];
		return bounds[2] > bounds[0] ? [bounds[1], bounds[3]] : [0, 0];
	}

	/**
	 * Writes rows `from` to `to` of the base layer into `data` as straight RGBA bytes, the
	 * layout of the web's `ImageData`. Only the drawn box is written, so `data` must start
	 * zeroed; reading in bands lets a caller yield between them.
	 */
	read(data: Uint8ClampedArray, from: number, to: number): void {
		let base = this.#stack[0];
		if (!base) return;
		let source = base.pixels;
		let left = base.bounds[0];
		let right = base.bounds[2];
		for (let row = from; row < to; row++) {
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

	/** A fresh transparent layer the size of the surface, with nothing drawn on it yet. */
	#newLayer(mask: Shader | null, opacity: number): Layer {
		let pixels = new Float32Array(this.width * this.height * 4);
		return { pixels, bounds: [0, 0, 0, 0], mask, opacity };
	}

	/** The innermost open layer, which every fill writes to. */
	#layer(): Layer {
		return this.#stack.at(-1) as Layer;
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
