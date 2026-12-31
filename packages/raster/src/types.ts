/**
 * The vocabulary every drawing call shares: colours, gradients, the paints built from them,
 * and the options and metrics of filled paths and text. Types only, so importing it costs
 * nothing at runtime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Font } from "@sdxc/font";
import type { Image, ImageCodec } from "@sdxc/image";

export namespace Raster {
	/** An sRGB colour with straight alpha, every channel in `0–1`. */
	export interface Color {
		r: number;
		g: number;
		b: number;
		a: number;
	}

	/** A canvas coordinate in pixels, y down. */
	export type Point = [x: number, y: number];

	/**
	 * An affine transform in SVG `matrix(a b c d e f)` order, mapping `(x, y)` to
	 * `(a·x + c·y + e, b·x + d·y + f)`.
	 */
	export type Matrix = [a: number, b: number, c: number, d: number, e: number, f: number];

	/** Where SVG path data lands on the canvas. */
	export interface PathDataOptions {
		/** Applied to every point, so a shape drawn in its own `viewBox` can be scaled and placed. */
		transform?: Matrix;
	}

	/** One colour stop: where along the gradient (`0–1`) the colour is reached. */
	export type Stop = [offset: number, color: Color];

	/** A gradient along the line from `from` to `to`, padded with its end colours past both ends. */
	export interface LinearGradient {
		kind: "linear";
		from: Point;
		to: Point;
		stops: Stop[];
	}

	/**
	 * A gradient outward from `center`, reaching offset 1 at `radius`; two radii make it an
	 * ellipse, as CSS `radial-gradient(rx ry at x y)` does.
	 */
	export interface RadialGradient {
		kind: "radial";
		center: Point;
		radius: number | [rx: number, ry: number];
		stops: Stop[];
	}

	/**
	 * An image laid on the canvas by `transform`; a fill shows it wherever its shape covers.
	 * Drawn smaller it is area-averaged, otherwise bilinear; edges clamp, so a slightly larger
	 * shape shows no seam. Its pixels are read once per `Image` object and reused by later fills.
	 */
	export interface ImagePattern {
		kind: "image";
		/** Straight-alpha sRGB pixels, as any `@sdxc/image` codec decodes them. */
		image: Image;
		/** @default [1, 0, 0, 1, 0, 0] */
		transform?: Matrix;
		/**
		 * `"nearest"` gives each canvas pixel one whole pixel of the image, at any size, so enlarged
		 * pixel art keeps its hard edges.
		 *
		 * @default "smooth"
		 */
		sampling?: "smooth" | "nearest";
	}

	/** What a fill paints with: one colour, a colour that varies with position, or an image. */
	export type Paint = Color | LinearGradient | RadialGradient | ImagePattern;

	/** How overlapping contours of one path decide what is inside. */
	export interface FillOptions {
		/** @default "nonzero" */
		rule?: "nonzero" | "evenodd";
	}

	/** Options for a layer composited as one image once its drawing finishes. */
	export interface LayerOptions {
		/** @default 1 */
		opacity?: number;
	}

	/** Where and how a run of text is laid out, and the box it must fit. */
	export interface TextOptions {
		font: Font;
		/** Pixels per em before any shrinking to fit. */
		size: number;
		/** The anchor `align` positions each line against. */
		x: number;
		/** The first line's baseline. */
		y: number;
		/** @default "start" */
		align?: "start" | "center" | "end";
		/** Extra pixels after every glyph at `size`, scaled down with the text when it shrinks. */
		tracking?: number;
		/** Baseline distance as a multiple of the fitted size. @default 1.15 */
		lineHeight?: number;
		/** Wraps at spaces to this width; text without it stays on one line. */
		maxWidth?: number;
		/** Shrinks, then truncates with an ellipsis, to stay within this many lines. */
		maxLines?: number;
		/** The smallest size shrinking may reach. @default size */
		minSize?: number;
		/** @default true */
		kerning?: boolean;
		/** Required by `text`, ignored by `measureText`. */
		paint?: Paint;
	}

	/** When a render stops, and where it runs. */
	export interface RenderOptions {
		/** Stops the render: a queued or running job ends and the result is an `"aborted"` failure. */
		signal?: AbortSignal;
		/**
		 * Where the recording replays. Unset, a render estimated at about 2 ms of work or more goes
		 * to the shared `@sdxc/threads` pool and a smaller one runs here in slices; `false` keeps it
		 * here, `true` uses the shared pool, and a `Pool` uses that pool. Cloudflare Workers have no
		 * threads, so every render runs here.
		 */
		thread?: ImageCodec.Thread;
	}

	/** Where text landed, so a caller can place what follows it. */
	export interface TextMetrics {
		/** The size the text was drawn at after fitting. */
		size: number;
		lines: string[];
		/** The widest line, in pixels. */
		width: number;
		/** Line count times the fitted line height. */
		height: number;
	}
}
