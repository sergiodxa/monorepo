/**
 * Draws a scene with each library the benchmarks compare: this package, pureimage (pure
 * JavaScript), `@napi-rs/canvas` (native Skia) and `@resvg/resvg-js` (native, from SVG). Each
 * `prepare` does the one-time setup a server keeps warm and returns the call that is timed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Canvas as SkiaCanvas, SKRSContext2D } from "@napi-rs/canvas";
import type { Image } from "@sdxc/image";

import { createCanvas, GlobalFonts, ImageData } from "@napi-rs/canvas";
import { Resvg } from "@resvg/resvg-js";
import { unwrap } from "@sdxc/result";
import * as PImage from "pureimage";

import type { Raster } from "../src/index.js";

import { Canvas, imagePattern, linearGradient, Path, radialGradient } from "../src/index.js";

import type { Box, Op, Paint, RGBA, Scene } from "./scenes.js";

import { FONT_PATH } from "./fixtures.js";

/** The family name every backend registers Inter under. */
const FAMILY = "Inter";

/** The scale and offset that make `image` cover `box`, centred, as CSS `object-fit: cover`. */
function cover(image: Image, box: Box): { scale: number; x: number; y: number } {
	let scale = Math.max(box.width / image.width, box.height / image.height);
	return {
		scale,
		x: box.x + (box.width - image.width * scale) / 2,
		y: box.y + (box.height - image.height * scale) / 2,
	};
}

/** A colour as the CSS `rgba()` every canvas-API library parses. */
function css([r, g, b, a]: RGBA): string {
	return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/** A colour as this package's straight-alpha `0–1` channels. */
function rasterColor([r, g, b, a]: RGBA): Raster.Color {
	return { r: r / 255, g: g / 255, b: b / 255, a };
}

/**
 * A scene paint as this package's paint, placed for `box`. Each image is handed over as a new
 * `Image` object, as a card built from freshly decoded images would, so the timing includes
 * the work the canvas caches per image instead of reusing it from the previous call.
 */
function rasterPaint(source: Paint, box: Box): Raster.Paint {
	if (source.kind === "solid") return rasterColor(source.color);
	if (source.kind === "linear") {
		return linearGradient({
			from: source.from,
			to: source.to,
			stops: source.stops.map(([offset, color]) => [offset, rasterColor(color)]),
		});
	}
	if (source.kind === "radial") {
		return radialGradient({
			center: source.center,
			radius: source.radius,
			stops: source.stops.map(([offset, color]) => [offset, rasterColor(color)]),
		});
	}
	let placed = cover(source.image, box);
	return imagePattern({
		image: { ...source.image },
		transform: [placed.scale, 0, 0, placed.scale, placed.x, placed.y],
	});
}

/** Runs `ops` of `scene` on `canvas` in order. */
export function drawRaster(canvas: Canvas, scene: Scene, ops: Op[]): void {
	for (let op of ops) {
		if (op.kind === "fill") {
			let { box } = op;
			if (box.radius === 0) {
				canvas.fillRect(box.x, box.y, box.width, box.height, rasterPaint(op.paint, box));
			} else {
				let path = Path.roundedRect(box.x, box.y, box.width, box.height, box.radius);
				canvas.fillPath(path, rasterPaint(op.paint, box));
			}
		} else if (op.kind === "text") {
			canvas.text(op.content, { ...op, font: scene.font, paint: rasterColor(op.color) });
		} else if (op.kind === "layer") {
			canvas.layer({ opacity: op.opacity }, () => drawRaster(canvas, scene, op.ops));
		} else {
			let whole = { x: 0, y: 0, width: scene.width, height: scene.height, radius: 0 };
			canvas.mask(rasterPaint(op.paint, whole), () => drawRaster(canvas, scene, op.ops));
		}
	}
}

/**
 * The scene drawn by `@sdxc/raster` on the calling thread, ending in the straight RGBA bytes
 * `render()` resolves to, so the timing compares drawing work with the other libraries'.
 */
export function prepareRaster(scene: Scene): () => Promise<Uint8ClampedArray> {
	return async () => {
		let canvas = new Canvas(scene.width, scene.height);
		drawRaster(canvas, scene, scene.ops);
		return unwrap(await canvas.render({ thread: false })).data;
	};
}

/** The 2D context methods the canvas-API backends share, typed loosely across both libraries. */
interface Context2D {
	fillStyle: unknown;
	globalAlpha: number;
	globalCompositeOperation: string;
	font: string;
	save(): void;
	restore(): void;
	beginPath(): void;
	roundRect(x: number, y: number, width: number, height: number, radius: number): void;
	rect(x: number, y: number, width: number, height: number): void;
	fill(): void;
	clip(): void;
	fillRect(x: number, y: number, width: number, height: number): void;
	fillText(text: string, x: number, y: number): void;
	drawImage(image: unknown, x: number, y: number, width?: number, height?: number): void;
	createLinearGradient(x0: number, y0: number, x1: number, y1: number): Gradient;
	createRadialGradient(
		x0: number,
		y0: number,
		r0: number,
		x1: number,
		y1: number,
		r1: number,
	): Gradient;
}

/** A canvas gradient under construction. */
interface Gradient {
	addColorStop(offset: number, color: string): void;
}

/** What a canvas-API backend supplies: offscreen surfaces and its images as drawable sources. */
interface Surfaces {
	create(width: number, height: number): { context: Context2D; source: unknown };
	image(image: Image): unknown;
}

/**
 * Draws `ops` through the HTML canvas API: rounded slots clip the image they show, a layer is an
 * offscreen surface drawn back at its opacity, and a mask keeps the offscreen pixels the mask
 * paint covers (`destination-in`) before drawing them back.
 */
function drawCanvasAPI(
	context: Context2D,
	ops: Op[],
	scene: Scene,
	surfaces: Surfaces,
	images: Map<Image, unknown>,
): void {
	/** A scene paint as a fill style; images are drawn rather than filled. */
	function style(source: Exclude<Paint, { kind: "image" }>): unknown {
		if (source.kind === "solid") return css(source.color);
		let gradient =
			source.kind === "linear"
				? context.createLinearGradient(source.from[0], source.from[1], source.to[0], source.to[1])
				: context.createRadialGradient(
						source.center[0],
						source.center[1],
						0,
						source.center[0],
						source.center[1],
						source.radius,
					);
		for (let [offset, color] of source.stops) gradient.addColorStop(offset, css(color));
		return gradient;
	}
	for (let op of ops) {
		if (op.kind === "fill") {
			let { box, paint } = op;
			if (paint.kind === "image") {
				let placed = cover(paint.image, box);
				context.save();
				context.beginPath();
				context.roundRect(box.x, box.y, box.width, box.height, box.radius);
				context.clip();
				let source = images.get(paint.image);
				context.drawImage(
					source,
					placed.x,
					placed.y,
					paint.image.width * placed.scale,
					paint.image.height * placed.scale,
				);
				context.restore();
			} else {
				context.fillStyle = style(paint);
				if (box.radius === 0) context.fillRect(box.x, box.y, box.width, box.height);
				else {
					context.beginPath();
					context.roundRect(box.x, box.y, box.width, box.height, box.radius);
					context.fill();
				}
			}
		} else if (op.kind === "text") {
			context.fillStyle = css(op.color);
			context.font = `${op.size}px ${FAMILY}`;
			op.lines.forEach((line, index) =>
				context.fillText(line, op.x, op.y + index * op.size * op.lineHeight),
			);
		} else {
			let surface = surfaces.create(scene.width, scene.height);
			drawCanvasAPI(surface.context, op.ops, scene, surfaces, images);
			if (op.kind === "mask") {
				surface.context.globalCompositeOperation = "destination-in";
				surface.context.fillStyle = style(op.paint);
				surface.context.fillRect(0, 0, scene.width, scene.height);
			}
			context.save();
			context.globalAlpha = op.kind === "layer" ? op.opacity : 1;
			context.drawImage(surface.source, 0, 0);
			context.restore();
		}
	}
}

/** Every image a scene's fills and groups draw, once each. */
function sceneImages(ops: Op[], into = new Set<Image>()): Set<Image> {
	for (let op of ops) {
		if (op.kind === "fill" && op.paint.kind === "image") into.add(op.paint.image);
		if (op.kind === "layer" || op.kind === "mask") sceneImages(op.ops, into);
	}
	return into;
}

/** Skia's surfaces, with `medium` smoothing: bilinear from mipmaps, so minified photos are filtered. */
const SKIA: Surfaces = {
	create(width, height) {
		let canvas = createCanvas(width, height);
		let context = canvas.getContext("2d");
		context.imageSmoothingQuality = "medium";
		return { context: context as unknown as Context2D, source: canvas };
	},
	image(image) {
		let canvas: SkiaCanvas = createCanvas(image.width, image.height);
		let context: SKRSContext2D = canvas.getContext("2d");
		context.putImageData(
			new ImageData(new Uint8ClampedArray(image.data), image.width, image.height),
			0,
			0,
		);
		return canvas;
	},
};

/** The scene drawn by `@napi-rs/canvas`, ending in `getImageData`'s straight RGBA bytes. */
export function prepareSkia(scene: Scene): () => Uint8ClampedArray {
	GlobalFonts.registerFromPath(FONT_PATH, FAMILY);
	let images = new Map([...sceneImages(scene.ops)].map((image) => [image, SKIA.image(image)]));
	return () => {
		let canvas = createCanvas(scene.width, scene.height);
		let context = canvas.getContext("2d");
		context.imageSmoothingQuality = "medium";
		drawCanvasAPI(context as unknown as Context2D, scene.ops, scene, SKIA, images);
		return context.getImageData(0, 0, scene.width, scene.height).data;
	};
}

/** pureimage's surfaces: bitmaps it draws on and draws from. */
const PURE: Surfaces = {
	create(width, height) {
		let bitmap = PImage.make(width, height);
		return { context: bitmap.getContext("2d") as unknown as Context2D, source: bitmap };
	},
	image(image) {
		let bitmap = PImage.make(image.width, image.height);
		bitmap.data.set(image.data);
		return bitmap;
	},
};

/** The scene drawn by pureimage, ending in its bitmap's RGBA bytes. */
export function preparePureImage(scene: Scene): () => Uint8Array {
	PImage.registerFont(FONT_PATH, FAMILY).loadSync();
	let images = new Map([...sceneImages(scene.ops)].map((image) => [image, PURE.image(image)]));
	return () => {
		let bitmap = PImage.make(scene.width, scene.height);
		drawCanvasAPI(bitmap.getContext("2d") as unknown as Context2D, scene.ops, scene, PURE, images);
		return bitmap.data;
	};
}

/** An image as a PNG data URI, the only way SVG carries pixels; encoded by Skia during setup. */
function dataURI(image: Image): string {
	let canvas = SKIA.image(image) as SkiaCanvas;
	return `data:image/png;base64,${canvas.encodeSync("png").toString("base64")}`;
}

/** The scene as one SVG document: gradients, clip paths and masks in `<defs>`, then the drawing. */
function toSVG(scene: Scene): string {
	let defs: string[] = [];
	let uris = new Map<Image, string>();
	/** Defines a gradient or a colour and returns the `fill` attributes that use it. */
	function fillAttributes(source: Exclude<Paint, { kind: "image" }>): string {
		if (source.kind === "solid") {
			let [r, g, b, a] = source.color;
			return `fill="rgb(${r},${g},${b})" fill-opacity="${a}"`;
		}
		let id = `p${defs.length}`;
		let stops = source.stops
			.map(
				([offset, [r, g, b, a]]) =>
					`<stop offset="${offset}" stop-color="rgb(${r},${g},${b})" stop-opacity="${a}"/>`,
			)
			.join("");
		defs.push(
			source.kind === "linear"
				? `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${source.from[0]}" y1="${source.from[1]}" x2="${source.to[0]}" y2="${source.to[1]}">${stops}</linearGradient>`
				: `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${source.center[0]}" cy="${source.center[1]}" r="${source.radius}">${stops}</radialGradient>`,
		);
		return `fill="url(#${id})"`;
	}
	/** The markup of `ops`. */
	function markup(ops: Op[]): string {
		return ops
			.map((op) => {
				if (op.kind === "fill") {
					let { box, paint } = op;
					let shape = `x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="${box.radius}"`;
					if (paint.kind !== "image") return `<rect ${shape} ${fillAttributes(paint)}/>`;
					let id = `c${defs.length}`;
					defs.push(`<clipPath id="${id}"><rect ${shape}/></clipPath>`);
					let uri = uris.get(paint.image) ?? dataURI(paint.image);
					uris.set(paint.image, uri);
					let placed = cover(paint.image, box);
					return `<image clip-path="url(#${id})" x="${placed.x}" y="${placed.y}" width="${paint.image.width * placed.scale}" height="${paint.image.height * placed.scale}" preserveAspectRatio="none" href="${uri}"/>`;
				}
				if (op.kind === "text") {
					let [r, g, b, a] = op.color;
					return op.lines
						.map(
							(line, index) =>
								`<text x="${op.x}" y="${op.y + index * op.size * op.lineHeight}" font-family="${FAMILY}" font-size="${op.size}" fill="rgb(${r},${g},${b})" fill-opacity="${a}">${line}</text>`,
						)
						.join("");
				}
				if (op.kind === "layer") return `<g opacity="${op.opacity}">${markup(op.ops)}</g>`;
				let id = `m${defs.length}`;
				defs.push(
					`<mask id="${id}"><rect width="${scene.width}" height="${scene.height}" ${fillAttributes(op.paint)}/></mask>`,
				);
				return `<g mask="url(#${id})">${markup(op.ops)}</g>`;
			})
			.join("");
	}
	let body = markup(scene.ops);
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}"><defs>${defs.join("")}</defs>${body}</svg>`;
}

/**
 * The scene drawn by `@resvg/resvg-js` from SVG markup built during setup; each call parses the
 * document, loads the font and decodes the embedded PNGs, which is how resvg is called.
 */
export function prepareResvg(scene: Scene): () => Uint8Array {
	let svg = toSVG(scene);
	let options = {
		font: { fontFiles: [FONT_PATH], loadSystemFonts: false, defaultFontFamily: FAMILY },
	};
	return () => new Resvg(svg, options).render().pixels;
}
