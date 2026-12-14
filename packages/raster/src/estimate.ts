/**
 * What each recorded command is expected to cost to replay, in nanoseconds, measured on a
 * 1200 × 630 card under Bun and Node. A render whose total crosses about 2 ms goes to a thread,
 * and inline replays yield to the event loop by these costs where the clock stands still.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Raster } from "./types.js";

/** Per pixel, by what a fill shades with: copying a colour, a lookup per pixel, or sampling. */
const PAINT_NS = { opaque: 0.3, translucent: 0.6, linear: 2.5, radial: 2, image: 5 } as const;

/** A command's fixed cost, whatever its size: compiling its paint and walking its rows. */
const COMMAND_NS = 5_000;

/** Coverage per pixel of a path's box, accumulated and summed along each row. */
const COVERAGE_NS = 1.5;

/** Each flattened edge of a path, swept into the coverage cells it crosses. */
const SEGMENT_NS = 40;

/** Each glyph of a text line: scaling and flattening its outline. */
const GLYPH_NS = 25_000;

/** Compositing a layer per pixel of the box its drawing touched. */
const COMPOSITE_NS = 2;

/** Allocating the canvas and quantising it to bytes, per pixel. */
const READ_NS = 3.5;

/** Allocating a layer the size of the canvas, per pixel. */
const LAYER_NS = 2.5;

/** Reading an image's bytes into the halvings a minified fill samples, per image pixel. */
const IMAGE_NS = 1.5;

/** The nanoseconds of each kind of command, from the sizes recording knows. */
export const estimate = {
	/** A rectangle covering `pixels` with a paint costing `paint` per pixel. */
	fill(pixels: number, paint: number): number {
		return COMMAND_NS + pixels * paint;
	},
	/** A path of `segments` edges whose box covers `pixels`. */
	path(segments: number, pixels: number, paint: number): number {
		return COMMAND_NS + segments * SEGMENT_NS + pixels * (COVERAGE_NS + paint);
	},
	/** A text line of `glyphs` whose box covers `pixels`. */
	text(glyphs: number, pixels: number, paint: number): number {
		return COMMAND_NS + glyphs * GLYPH_NS + pixels * (COVERAGE_NS + paint);
	},
	/** Opening a layer on a canvas of `pixels`. */
	layer(pixels: number): number {
		return pixels * LAYER_NS;
	},
	/** Closing a layer whose drawing touched `pixels`, shading a mask costing `mask` per pixel. */
	composite(pixels: number, mask: number): number {
		return COMMAND_NS + pixels * (COMPOSITE_NS + mask);
	},
	/** Quantising a canvas of `pixels` to bytes. */
	read(pixels: number): number {
		return pixels * READ_NS;
	},
	/** An image of `pixels` a fill samples, read once per render. */
	image(pixels: number): number {
		return pixels * IMAGE_NS;
	},
};

/** What `paint` costs per pixel shaded. */
export function estimatePaint(paint: Raster.Paint): number {
	if (!("kind" in paint)) return paint.a >= 1 ? PAINT_NS.opaque : PAINT_NS.translucent;
	if (paint.kind === "image") return PAINT_NS.image;
	let cost = paint.kind === "linear" ? PAINT_NS.linear : PAINT_NS.radial;
	let opaque = paint.stops.every(([, color]) => color.a >= 1);
	return opaque ? cost : cost + PAINT_NS.translucent;
}
