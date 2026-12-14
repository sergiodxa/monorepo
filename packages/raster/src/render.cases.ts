/**
 * Renders on a thread compared with the same renders inline, observed once and reported as
 * plain data, so Node, the Bun probe and Chromium run the same scenarios: identical pixels for
 * every kind of command, an abort mid-render, and fonts and images shared by many renders.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Font } from "@sdxc/font";
import type { Image } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { parseFont } from "@sdxc/font";
import { isFailure, unwrap } from "@sdxc/result";

import { Canvas } from "./canvas.js";
import { color, TRANSPARENT, withAlpha } from "./color.js";
import { imagePattern, linearGradient, radialGradient } from "./paint.js";
import { Path } from "./path.js";

/** The font files the scenes draw text with: a TrueType sans and a CFF serif. */
export interface FontFiles {
	sans: Uint8Array;
	serif: Uint8Array;
}

/** What the scenarios saw; every `same` is true when a thread's pixels matched inline. */
export interface Observations {
	scenes: Array<{ name: string; same: boolean; plain: boolean }>;
	aborted: { code: string | undefined; ms: number; next: boolean };
	shared: { renders: number; same: number; intact: boolean };
	/** The share of a heavy render's wall time the calling thread spent busy, by where it ran. */
	busy: { inline: number; threaded: number };
}

/** The two fonts, parsed once. */
interface Fonts {
	sans: Font;
	serif: Font;
}

/** An opaque photo of smooth colour and fine stripes, the same on every runtime. */
function photo(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let at = (y * width + x) * 4;
			data[at] = (x * 255) / width;
			data[at + 1] = x % 2 === 0 ? 220 : 30;
			data[at + 2] = (y * 255) / height;
			data[at + 3] = 255;
		}
	}
	return { width, height, data };
}

/** A social card: gradients, a minified photo, text in both fonts, a layer and a mask. */
function card(fonts: Fonts, image: Image): Canvas {
	let canvas = new Canvas(600, 315);
	canvas.fillRect(
		0,
		0,
		600,
		315,
		linearGradient({
			from: [0, 0],
			to: [600, 315],
			stops: [
				[0, color("#0b0c10")],
				[1, color("#1d2a44")],
			],
		}),
	);
	canvas.fillRect(
		0,
		0,
		600,
		315,
		radialGradient({
			center: [520, 0],
			radius: [360, 220],
			stops: [
				[0, withAlpha(color("#f0a"), 0.4)],
				[0.8, TRANSPARENT],
			],
		}),
	);
	canvas.fillPath(
		Path.roundedRect(380.5, 60.25, 180, 180, 24),
		imagePattern({ image, transform: [180 / image.width, 0, 0, 180 / image.height, 380.5, 60.25] }),
	);
	canvas.text("Rendering a card off the request thread", {
		font: fonts.serif,
		size: 40,
		minSize: 28,
		maxLines: 3,
		maxWidth: 320,
		x: 36,
		y: 90,
		paint: color("#f4f4f6"),
	});
	canvas.layer({ opacity: 0.6 }, () => {
		canvas.fillPath(Path.roundedRect(30, 250, 200, 40, 20), color("#fff"));
		canvas.fillPath(Path.roundedRect(60, 255, 200, 30, 15), color("#fff"));
	});
	canvas.mask(
		radialGradient({
			center: [300, 300],
			radius: 200,
			stops: [
				[0, color("#000")],
				[1, TRANSPARENT],
			],
		}),
		() => {
			canvas.text("sergiodxa.com · threads", {
				font: fonts.sans,
				size: 18,
				tracking: 2,
				x: 570,
				y: 300,
				align: "end",
				paint: color("#9aa4b2"),
			});
		},
	);
	return canvas;
}

/** Overlapping contours under both fill rules, an SVG shape and fractional translucent rects. */
function shapes(): Canvas {
	let canvas = new Canvas(160, 120);
	let ring = Path.rect(10, 10, 60, 60).moveTo(25, 25).lineTo(55, 25).lineTo(55, 55).lineTo(25, 55);
	canvas.fillPath(ring, color("#36c"), { rule: "evenodd" });
	canvas.fillPath(ring, withAlpha(color("#c63"), 0.5));
	canvas.fillPath(
		Path.fromSVG("M10 80a30 30 0 1 0 60 0a30 30 0 1 0-60 0Z", { transform: [1, 0, 0, 1, 70, 0] }),
		color("#3c6"),
	);
	for (let index = 0; index < 12; index++) {
		canvas.fillRect(index * 11.3, index * 7.7, 20.5, 9.25, withAlpha(color("#fe0"), 0.3));
	}
	return canvas;
}

/** A canvas of `fills` full-canvas gradients, each about 10 ms of work. */
function heavy(fills = 40): Canvas {
	let canvas = new Canvas(1600, 1600);
	for (let index = 0; index < fills; index++) {
		canvas.fillRect(
			0,
			0,
			1600,
			1600,
			radialGradient({
				center: [index * 40, 800],
				radius: 900,
				stops: [
					[0, withAlpha(color("#08f"), 0.2)],
					[1, TRANSPARENT],
				],
			}),
		);
	}
	return canvas;
}

/** The pixels of a render, or none for a failure. */
function pixels(result: Result<Image, Error>): Uint8ClampedArray {
	return isFailure(result) ? new Uint8ClampedArray(0) : result.data.data;
}

/** Whether two arrays hold the same values, and any at all. */
function equal(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
	if (a.length !== b.length || a.length === 0) return false;
	for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return false;
	return true;
}

/** Whether `data` sits in an ordinary `ArrayBuffer`, never shared memory. */
function isPlain(data: Uint8ClampedArray): boolean {
	return Object.prototype.toString.call(data.buffer) === "[object ArrayBuffer]";
}

/** Renders each scene inline and on a thread and compares them. */
async function compareScenes(fonts: Fonts, image: Image): Promise<Observations["scenes"]> {
	let scenes: Observations["scenes"] = [];
	for (let [name, canvas] of [
		["card", card(fonts, image)],
		["shapes", shapes()],
	] as const) {
		let inline = pixels(await canvas.render({ thread: false }));
		let threaded = await canvas.render({ thread: true });
		let data = pixels(threaded);
		scenes.push({ name, same: equal(inline, data), plain: isPlain(data) });
	}
	return scenes;
}

/** Aborts a heavy render on a thread 20 ms in and times how soon it settles. */
async function abortMidRender(fonts: Fonts, image: Image): Promise<Observations["aborted"]> {
	let controller = new AbortController();
	let pending = heavy().render({ thread: true, signal: controller.signal });
	await new Promise((resolve) => setTimeout(resolve, 20));
	let aborted = performance.now();
	controller.abort();
	let result = await pending;
	let ms = performance.now() - aborted;
	let next = await card(fonts, image).render({ thread: true });
	return {
		code: isFailure(result) ? result.error.code : undefined,
		ms,
		next: !isFailure(next),
	};
}

/** Twelve renders at once sharing one pair of fonts and one image, against one inline render. */
async function shareFontsAndImages(fonts: Fonts, image: Image): Promise<Observations["shared"]> {
	let expected = pixels(await card(fonts, image).render({ thread: false }));
	let renders = await Promise.all(
		Array.from({ length: 12 }, () => card(fonts, image).render({ thread: true })),
	);
	return {
		renders: renders.length,
		same: renders.filter((render) => equal(pixels(render), expected)).length,
		intact: image.data.byteLength === image.width * image.height * 4,
	};
}

/**
 * The share of a heavy render's wall time the calling thread was busy, from how far a 1 ms
 * interval fires beyond the 4 ms browsers clamp it to.
 */
async function busyWhile(thread: boolean): Promise<number> {
	let canvas = heavy(10);
	let late = 0;
	let last = performance.now();
	let interval = setInterval(() => {
		let now = performance.now();
		late += Math.max(0, now - last - 4);
		last = now;
	}, 1);
	let started = performance.now();
	await canvas.render({ thread });
	let finished = performance.now();
	clearInterval(interval);
	late += Math.max(0, finished - last - 4);
	let wall = finished - started;
	return late / wall;
}

/** Runs every scenario with fonts parsed from `files`. */
export async function observe(files: FontFiles): Promise<Observations> {
	let fonts = { sans: unwrap(parseFont(files.sans)), serif: unwrap(parseFont(files.serif)) };
	let image = photo(320, 240);
	return {
		scenes: await compareScenes(fonts, image),
		aborted: await abortMidRender(fonts, image),
		shared: await shareFontsAndImages(fonts, image),
		busy: { inline: await busyWhile(false), threaded: await busyWhile(true) },
	};
}
