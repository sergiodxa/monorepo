/**
 * The WebP benchmarks: decoding the blog's artwork (plus files `cwebp` writes), each decoder's
 * pixels checked against this package's first; and encoding a social card and a photo, lossy
 * at quality 80 and lossless, against pure-JavaScript, WebAssembly and native encoders.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Image } from "@sdxc/image";

import { encodeWebP as encodeSlim } from "@graysonlang/slim-webp-enc";
import encodeJsquash, { init as initJsquash } from "@jsquash/webp/encode.js";
import { WebPDecoder } from "@lvcabral/libwebp/libwebp.mjs";
import { isFailure, unwrap, wrap } from "@sdxc/result";
import { decode as decodeTsWebP, encode as encodeTsWebP } from "@stacksjs/ts-webp";
import { Vp8LossyEncoder } from "picowebpjs";
import sharp from "sharp";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { decode } from "../src/decode.js";
import { encode } from "../src/encode.js";

import { libwebpVersion, measureLibwebp, measureLibwebpEncode } from "./libwebp.js";

/** The blog's Malfoid artwork, read where the blog serves it. */
const ARTWORK = new URL("../../../apps/blog/public/apps/malfoid/", import.meta.url);

/** Bytes of a file under the blog's Malfoid folder. */
function artwork(path: string): Uint8Array {
	return new Uint8Array(readFileSync(new URL(path, ARTWORK)));
}

/**
 * The artwork at `path` decoded with `dwebp` and re-encoded by `cwebp` with `options`, or
 * `undefined` without both tools on PATH.
 */
function reencoded(path: string, options: string[]): Uint8Array | undefined {
	let directory = mkdtempSync(join(tmpdir(), "sdxc-webp-bench-"));
	let png = join(directory, "source.png");
	let webp = join(directory, "output.webp");
	let written = wrap(() => {
		execFileSync("dwebp", ["-quiet", new URL(path, ARTWORK).pathname, "-o", png]);
		execFileSync("cwebp", ["-quiet", ...options, png, "-o", webp]);
		return new Uint8Array(readFileSync(webp));
	});
	return isFailure(written) ? undefined : written.data;
}

/** Decoding the file `bytes()` returns with every library, native libwebp last. */
function decodeCase(name: string, bytes: () => Uint8Array | undefined): BenchCase {
	return defineCase({
		name,
		input: bytes,
		libraries: [
			{ name: "@sdxc/webp", run: async (file) => unwrap(await decode(file).image()).data },
			{
				name: "@stacksjs/ts-webp",
				package: "@stacksjs/ts-webp",
				run: (file) => decodeTsWebP(file).data,
			},
			{
				name: "libwebpjs",
				package: "@lvcabral/libwebp",
				run: (file) => {
					let pixels = new WebPDecoder().WebPDecodeRGBA(file, 0, file.length, [0], [0]);
					if (!pixels) throw new Error("libwebpjs returned no pixels");
					return pixels;
				},
			},
			{
				name: "libwebp",
				title: "libwebp {version} (C)",
				native: true,
				version: libwebpVersion,
				measure: measureLibwebp,
			},
		],
	});
}

/** The social card, a 1200 × 630 JPEG the blog serves, as RGBA through sharp. */
async function card(): Promise<Image> {
	let file = new URL("branding/social-card.jpg", ARTWORK).pathname;
	let { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
	return { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
}

/** The 2400 × 1029 hero photo, decoded by this package. */
async function photo(): Promise<Image> {
	return unwrap(await decode(artwork("puzzle/hero/wide-2400.webp")).image());
}

/** The WebAssembly encoder, compiled from its SIMD build beside this package. */
let jsquashReady: Promise<unknown> | undefined;

/** Loads libwebp's WebAssembly build once; a Node `fetch` cannot read its file URL itself. */
function loadJsquash(): Promise<unknown> {
	jsquashReady ??= WebAssembly.compile(
		readFileSync(
			new URL("../node_modules/@jsquash/webp/codec/enc/webp_enc_simd.wasm", import.meta.url),
		),
	).then((module) => initJsquash(module));
	return jsquashReady;
}

/** `image`'s pixels as the `ImageData` shape the WebAssembly encoder reads. */
function imageData(image: Image): ImageData {
	return { ...image, colorSpace: "srgb" } as ImageData;
}

/** `image` with its pixels viewed as a plain byte array, as ts-webp's type asks. */
function bytesOf(image: Image): { width: number; height: number; data: Uint8Array } {
	let { width, height, data } = image;
	return { width, height, data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) };
}

/** `image`'s RGB bytes, three per pixel, as picowebpjs takes them. */
function rgbOf(image: Image): Uint8Array {
	let rgb = new Uint8Array(image.width * image.height * 3);
	for (let index = 0, at = 0; at < image.data.length; index += 3, at += 4) {
		rgb[index] = image.data[at] as number;
		rgb[index + 1] = image.data[at + 1] as number;
		rgb[index + 2] = image.data[at + 2] as number;
	}
	return rgb;
}

/** The column for this package at its fastest effort; the plain column is the default, 4. */
const FAST = "@sdxc/webp, effort 0";

/** sharp's version for its column. */
const SHARP = "sharp {version} (libvips, native)";

/** Encoding `image()` lossy at quality 80, each library at its default effort. */
function lossyCase(name: string, image: () => Promise<Image>): BenchCase {
	return defineCase({
		name,
		encodes: true,
		input: image,
		libraries: [
			{
				name: "@sdxc/webp",
				run: async (pixels) => unwrap(await encode(pixels, { quality: 80 }).bytes()),
			},
			{
				name: FAST,
				run: async (pixels) => unwrap(await encode(pixels, { quality: 80, effort: 0 }).bytes()),
			},
			{
				name: "@stacksjs/ts-webp",
				package: "@stacksjs/ts-webp",
				run: (pixels) => encodeTsWebP(bytesOf(pixels), { quality: 80, lossless: false }),
			},
			{
				name: "slim-webp-enc",
				package: "@graysonlang/slim-webp-enc",
				run: (pixels) => encodeSlim(pixels, { quality: 80, lossless: false }),
			},
			{
				name: "picowebpjs",
				package: "picowebpjs",
				run: (pixels) =>
					Vp8LossyEncoder.fromQuality(80).encode(rgbOf(pixels), pixels.width, pixels.height).webp,
			},
			{
				name: "@jsquash/webp",
				title: "@jsquash/webp {version} (WebAssembly)",
				package: "@jsquash/webp",
				run: async (pixels) => {
					await loadJsquash();
					return new Uint8Array(await encodeJsquash(imageData(pixels), { quality: 80 }));
				},
			},
			{
				name: "sharp",
				title: SHARP,
				package: "sharp",
				run: async (pixels) =>
					new Uint8Array(await sharpOf(pixels).webp({ quality: 80 }).toBuffer()),
			},
			{
				name: "libwebp",
				title: "libwebp {version} (C)",
				native: true,
				version: libwebpVersion,
				measure: (pixels, options) => measureLibwebpEncode(pixels, 80, options),
			},
		],
	});
}

/** Encoding `image()` losslessly, each library at its default effort. */
function losslessCase(name: string, image: () => Promise<Image>): BenchCase {
	return defineCase({
		name,
		encodes: true,
		input: image,
		libraries: [
			{
				name: "@sdxc/webp",
				run: async (pixels) => unwrap(await encode(pixels, { lossless: true }).bytes()),
			},
			{
				name: FAST,
				run: async (pixels) => unwrap(await encode(pixels, { lossless: true, effort: 0 }).bytes()),
			},
			{
				name: "@stacksjs/ts-webp",
				package: "@stacksjs/ts-webp",
				run: (pixels) => encodeTsWebP(bytesOf(pixels), { lossless: true }),
			},
			{
				name: "@jsquash/webp",
				title: "@jsquash/webp {version} (WebAssembly)",
				package: "@jsquash/webp",
				run: async (pixels) => {
					await loadJsquash();
					return new Uint8Array(await encodeJsquash(imageData(pixels), { lossless: 1 }));
				},
			},
			{
				name: "sharp",
				title: SHARP,
				package: "sharp",
				run: async (pixels) =>
					new Uint8Array(await sharpOf(pixels).webp({ lossless: true }).toBuffer()),
			},
			{
				name: "libwebp",
				title: "libwebp {version} (C)",
				native: true,
				version: libwebpVersion,
				measure: (pixels, options) => measureLibwebpEncode(pixels, "lossless", options),
			},
		],
	});
}

/** A sharp pipeline over `image`'s raw pixels. */
function sharpOf(image: Image) {
	return sharp(image.data, { raw: { width: image.width, height: image.height, channels: 4 } });
}

/** RGBA pixels of a WebP file through libwebpjs, or `undefined` when it cannot read it. */
function pixelsOf(file: Uint8Array): ArrayLike<number> | undefined {
	let width = [0];
	let height = [0];
	let pixels = wrap(() => new WebPDecoder().WebPDecodeRGBA(file, 0, file.length, width, height));
	return isFailure(pixels) ? undefined : (pixels.data ?? undefined);
}

/** Whether `bytes` is a RIFF WebP file. */
function isWebP(bytes: unknown): bytes is Uint8Array {
	if (!(bytes instanceof Uint8Array) || bytes.length < 12) return false;
	return String.fromCharCode(...bytes.subarray(0, 4), ...bytes.subarray(8, 12)) === "RIFFWEBP";
}

/**
 * Why `output` disqualifies its library: decoders must return the reference's pixels; encoders
 * must write a WebP file that libwebpjs decodes to the reference file's size.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (!isWebP(reference)) return samePixels(output, reference);
	if (!isWebP(output)) return "not a WebP file";
	let pixels = pixelsOf(output);
	let expected = pixelsOf(reference);
	if (!pixels || !expected) return "does not decode";
	return pixels.length === expected.length ? undefined : "wrong size";
}

/** Why `output` differs from `reference`'s pixels, or `undefined` when they are identical. */
function samePixels(output: unknown, reference: unknown): string | undefined {
	let pixels = output as ArrayLike<number>;
	let expected = reference as ArrayLike<number>;
	if (pixels.length !== expected.length) return "wrong size";
	for (let index = 0; index < pixels.length; index++) {
		if (pixels[index] !== expected[index]) return "different pixels";
	}
	return undefined;
}

/** The files, one row per runtime under each, with libwebp's native time beside the first. */
export const SUITE: Suite = {
	layout: "rows",
	rowHeader: "File",
	verify,
	cases: [
		decodeCase("Lossy, 2400 × 1029", () => artwork("puzzle/hero/wide-2400.webp")),
		decodeCase("Lossy, 720 × 1200", () => artwork("puzzle/artwork/christmas-gift-720.webp")),
		decodeCase("Lossy with alpha, 480", () => artwork("stickers/superior-look-480.webp")),
		decodeCase("Lossy with lossless alpha, 480 (cwebp)", () =>
			reencoded("stickers/superior-look-480.webp", ["-q", "80", "-alpha_q", "100"]),
		),
		decodeCase("Lossless, 720 × 1200 (cwebp)", () =>
			reencoded("puzzle/artwork/christmas-gift-720.webp", ["-lossless"]),
		),
		lossyCase("Encode q80, card 1200 × 630", card),
		lossyCase("Encode q80, photo 2400 × 1029", photo),
		losslessCase("Encode lossless, card 1200 × 630", card),
		losslessCase("Encode lossless, photo 2400 × 1029", photo),
	],
};
