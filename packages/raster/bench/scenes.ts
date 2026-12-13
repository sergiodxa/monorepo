/**
 * The social-card scenes every library draws, described once as plain data so each backend
 * interprets the same shapes, paints, text and groups: a canvas-API library, an SVG renderer
 * and this package all paint identical geometry, and only the rasterizer differs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Font } from "@sdxc/font";
import type { Image } from "@sdxc/image";

import { parseFont } from "@sdxc/font";

import { Canvas } from "../src/index.js";

import { fontBytes, photo } from "./fixtures.js";

/** Straight-alpha sRGB: channels `0–255`, alpha `0–1`. */
export type RGBA = [r: number, g: number, b: number, a: number];

/** A fill's colour source; an image is scaled to cover its slot and centred, as CSS `cover` does. */
export type Paint =
	| { kind: "solid"; color: RGBA }
	| { kind: "linear"; from: [number, number]; to: [number, number]; stops: [number, RGBA][] }
	| { kind: "radial"; center: [number, number]; radius: number; stops: [number, RGBA][] }
	| { kind: "image"; image: Image };

/** A paint whose colour varies with position, which is what a mask needs. */
export type Gradient = Extract<Paint, { kind: "linear" | "radial" }>;

/** Where a fill lands; `radius` 0 is a plain rectangle. */
export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
	radius: number;
}

/** One drawing step: a filled box, a block of text, or a group composited as one. */
export type Op =
	| { kind: "fill"; box: Box; paint: Paint }
	| {
			kind: "text";
			content: string;
			/** The fitted lines and size, so libraries without wrapping draw what this package lays out. */
			lines: string[];
			size: number;
			lineHeight: number;
			maxWidth: number;
			maxLines: number;
			x: number;
			y: number;
			color: RGBA;
	  }
	| { kind: "layer"; opacity: number; ops: Op[] }
	| { kind: "mask"; paint: Gradient; ops: Op[] };

/** A whole picture: a size and the steps that paint it, in order. */
export interface Scene {
	width: number;
	height: number;
	ops: Op[];
	/** The face every text step uses. */
	font: Font;
}

const WIDTH = 1200;
const HEIGHT = 630;

const TITLE = "Moving CPU-heavy rendering off the main thread without giving up the edge";
const DESCRIPTION =
	"How a pure-JS raster, font and codec stack behaves under load, and where a worker pays off.";

/** Inter, parsed once per process. */
function loadFont(): Font {
	let result = parseFont(fontBytes());
	if (result.status === "failure") throw result.error;
	return result.data;
}

/** A box filled with one paint. */
function fill(
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number,
	paint: Paint,
): Op {
	return { kind: "fill", box: { x, y, width, height, radius }, paint };
}

/** A solid paint. */
function solid(r: number, g: number, b: number, a = 1): Paint {
	return { kind: "solid", color: [r, g, b, a] };
}

/** A text step, laid out now so every library draws the same lines at the same size. */
function text(
	font: Font,
	content: string,
	options: {
		size: number;
		lineHeight: number;
		maxWidth: number;
		maxLines: number;
		x: number;
		y: number;
		color: RGBA;
	},
): Op {
	let fitted = new Canvas(1, 1).measureText(content, { ...options, font });
	return { kind: "text", content, lines: fitted.lines, ...options, size: fitted.size };
}

/** The card's opaque diagonal background, one full-canvas linear gradient. */
function background(): Op {
	return fill(0, 0, WIDTH, HEIGHT, 0, {
		kind: "linear",
		from: [0, 0],
		to: [WIDTH, HEIGHT],
		stops: [
			[0, [15, 23, 42, 1]],
			[0.55, [49, 46, 129, 1]],
			[1, [30, 41, 59, 1]],
		],
	});
}

/** A full-canvas radial glow fading to transparent, the other common card background. */
function glow(): Op {
	return fill(0, 0, WIDTH, HEIGHT, 0, {
		kind: "radial",
		center: [900, 160],
		radius: 760,
		stops: [
			[0, [16, 185, 129, 0.55]],
			[0.6, [16, 185, 129, 0.12]],
			[1, [16, 185, 129, 0]],
		],
	});
}

/** An opaque fill, a 6 × 4 grid of rounded panels half of them translucent, and four hairlines. */
function panels(): Op[] {
	let ops: Op[] = [fill(0, 0, WIDTH, HEIGHT, 0, solid(11, 12, 16))];
	for (let row = 0; row < 4; row++) {
		for (let column = 0; column < 6; column++) {
			let alpha = (row + column) % 2 === 0 ? 1 : 0.5;
			ops.push(
				fill(40 + column * 190, 40 + row * 140, 170, 120, 16, solid(30 + row * 40, 64, 175, alpha)),
			);
		}
	}
	for (let line = 0; line < 4; line++) {
		ops.push(fill(40, 170.5 + line * 140, 1120, 1, 0, solid(255, 255, 255, 0.2)));
	}
	return ops;
}

/**
 * Ten photos scaled into rounded slots: a 1200 × 800 hero drawn at 0.35× and nine 400 × 400
 * thumbnails at 0.26×, the minified draws a card made of fetched images is made of.
 */
function photos(images: Image[]): Op[] {
	return images.map((image, index) => {
		if (index === 9) return fill(720, 60, 420, 280, 14, { kind: "image", image });
		return fill(60 + index * 122, 500, 104, 104, 14, { kind: "image", image });
	});
}

/** A title wrapped to three lines, a two-line description and the site name. */
function copy(font: Font): Op[] {
	return [
		text(font, TITLE, {
			size: 64,
			lineHeight: 1.1,
			maxWidth: 570,
			maxLines: 3,
			x: 80,
			y: 140,
			color: [248, 250, 252, 1],
		}),
		text(font, DESCRIPTION, {
			size: 28,
			lineHeight: 1.35,
			maxWidth: 570,
			maxLines: 2,
			x: 80,
			y: 380,
			color: [203, 213, 225, 1],
		}),
		text(font, "SERGIODXA.COM", {
			size: 22,
			lineHeight: 1.15,
			maxWidth: 570,
			maxLines: 1,
			x: 80,
			y: 450,
			color: [52, 211, 153, 1],
		}),
	];
}

/** A grid of hairlines fading out from the centre through a mask, and a translucent layer. */
function groups(): Op[] {
	let lines: Op[] = [];
	for (let x = 24; x < WIDTH; x += 48) lines.push(fill(x, 0, 1, HEIGHT, 0, solid(148, 163, 184)));
	return [
		{
			kind: "mask",
			paint: {
				kind: "radial",
				center: [600, 315],
				radius: 640,
				stops: [
					[0, [255, 255, 255, 1]],
					[0.8, [255, 255, 255, 0]],
				],
			},
			ops: lines,
		},
		{
			kind: "layer",
			opacity: 0.6,
			ops: [
				fill(360, 140, 360, 260, 32, solid(99, 102, 241)),
				fill(520, 220, 360, 260, 32, solid(236, 72, 153)),
			],
		},
	];
}

/** The ten photos, generated on first use and kept for the life of the process. */
const IMAGES: Image[] = [];

/** The nine thumbnails and the hero, in slot order. */
function images(): Image[] {
	if (IMAGES.length === 0) {
		for (let index = 0; index < 9; index++) IMAGES.push(photo(400, 400, index + 1));
		IMAGES.push(photo(1200, 800, 42));
	}
	return IMAGES;
}

/** Every scene, built on first use so a process timing one case builds only its inputs. */
export const SCENES = {
	linear: (): Scene => ({ width: WIDTH, height: HEIGHT, font: loadFont(), ops: [background()] }),
	radial: (): Scene => ({ width: WIDTH, height: HEIGHT, font: loadFont(), ops: [glow()] }),
	panels: (): Scene => ({ width: WIDTH, height: HEIGHT, font: loadFont(), ops: panels() }),
	photos: (): Scene => ({ width: WIDTH, height: HEIGHT, font: loadFont(), ops: photos(images()) }),
	text: (): Scene => {
		let font = loadFont();
		return { width: WIDTH, height: HEIGHT, font, ops: copy(font) };
	},
	groups: (): Scene => ({ width: WIDTH, height: HEIGHT, font: loadFont(), ops: groups() }),
	card: (): Scene => {
		let font = loadFont();
		return {
			width: WIDTH,
			height: HEIGHT,
			font,
			ops: [
				background(),
				glow(),
				fill(40, 40, 650, 430, 28, solid(255, 255, 255, 0.06)),
				fill(42, 42, 646, 426, 26, solid(11, 18, 32, 0.5)),
				...groups(),
				...photos(images()),
				...copy(font),
			],
		};
	},
};
