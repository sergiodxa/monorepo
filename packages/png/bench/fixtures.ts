import { deflateSync } from "node:zlib";

/**
 * The images the benchmarks run on, generated so every run and every runtime reads the same
 * bytes: a social card with and without alpha, a photo-like image, and a palette, an Adam7 and
 * a 16-bit file written with each row's filter chosen the way encoders choose it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { crc32 } from "../src/crc.js";
import { chooseFilter, filterRow } from "../src/filters.js";

/** One benchmark input: the file, and the pixels it holds for the encoders. */
export interface Fixture {
	name: string;
	image: Image;
	file: Uint8Array;
}

/** The Adam7 passes as `[x0, y0, dx, dy]`. */
const ADAM7 = [
	[0, 0, 8, 8],
	[4, 0, 8, 8],
	[0, 4, 4, 8],
	[2, 0, 4, 4],
	[0, 2, 2, 4],
	[1, 0, 2, 2],
	[0, 1, 1, 2],
] as const;

/** A deterministic pseudo-random generator returning integers below 256. */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state >>> 24;
	};
}

/**
 * A 1200 × 630 card: a vertical gradient quantized to 64 steps, flat panels, and rows of
 * small "glyph" blocks. With `alpha`, a soft-edged badge in one corner is translucent.
 */
export function card(alpha: boolean): Image {
	let width = 1200;
	let height = 630;
	let data = new Uint8ClampedArray(width * height * 4);
	let next = random(7);
	for (let y = 0; y < height; y++) {
		let step = Math.floor((y / height) * 64) * 4;
		for (let x = 0; x < width; x++) {
			let index = (y * width + x) * 4;
			data[index] = 20 + (step >> 1);
			data[index + 1] = 24 + (step >> 2);
			data[index + 2] = 60 + step / 2;
			data[index + 3] = 255;
		}
	}
	for (let row = 0; row < 6; row++) {
		for (let glyph = 0; glyph < 40; glyph++) {
			let gx = 80 + glyph * 24;
			let gy = 160 + row * 56;
			let w = 8 + (next() % 12);
			for (let y = gy; y < gy + 32; y++) {
				for (let x = gx; x < gx + w; x++) data.set([240, 240, 245, 255], (y * width + x) * 4);
			}
		}
	}
	for (let y = 40; y < 120; y++) {
		for (let x = 80; x < 560; x++) data.set([250, 180, 40, 255], (y * width + x) * 4);
	}
	if (alpha) {
		for (let y = 440; y < 630; y++) {
			for (let x = 900; x < 1200; x++) {
				let distance = Math.hypot(x - 1050, y - 535);
				data[(y * width + x) * 4 + 3] = Math.max(0, Math.min(255, (120 - distance) * 4));
			}
		}
	}
	return { width, height, data };
}

/** A 2400 × 1029 opaque image of smooth color fields with sensor-like noise. */
export function photo(): Image {
	let width = 2400;
	let height = 1029;
	let data = new Uint8ClampedArray(width * height * 4);
	let next = random(11);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = (y * width + x) * 4;
			let noise = (next() & 15) - 8;
			data[index] = 128 + 90 * Math.sin(x / 210 + y / 340) + noise;
			data[index + 1] = 110 + 80 * Math.sin(x / 150 - y / 260 + 1) + noise;
			data[index + 2] = 100 + 70 * Math.cos(x / 380 + y / 120) + noise;
			data[index + 3] = 255;
		}
	}
	return { width, height, data };
}

/**
 * A PNG file of `width × height` pixels whose raw samples `sample(x, y)` writes into a row,
 * with each row's filter chosen by the minimum-sum heuristic and zlib's default level.
 */
function file(
	width: number,
	height: number,
	options: {
		colorType: number;
		bitDepth: number;
		channels: number;
		interlaced: boolean;
		plte?: Uint8Array;
	},
	sample: (x: number, y: number, row: Uint8Array, offset: number) => void,
): Uint8Array {
	let bpp = Math.max(1, (options.channels * options.bitDepth) >> 3);
	let passes = options.interlaced ? ADAM7 : ([[0, 0, 1, 1]] as const);
	let parts: Uint8Array[] = [];
	for (let [x0, y0, dx, dy] of passes) {
		let passWidth = Math.ceil(Math.max(0, width - x0) / dx);
		let passHeight = Math.ceil(Math.max(0, height - y0) / dy);
		if (passWidth === 0 || passHeight === 0) continue;
		let stride = (passWidth * options.channels * options.bitDepth) / 8;
		let previous: Uint8Array | undefined;
		for (let j = 0; j < passHeight; j++) {
			let row = new Uint8Array(stride);
			for (let i = 0; i < passWidth; i++) sample(x0 + i * dx, y0 + j * dy, row, i * bpp);
			let type = chooseFilter(row, previous, bpp);
			let out = new Uint8Array(stride + 1);
			out[0] = type;
			filterRow(type, row, previous, bpp, out.subarray(1));
			parts.push(out);
			previous = row;
		}
	}
	let raw = Buffer.concat(parts);
	let ihdr = new Uint8Array(13);
	let view = new DataView(ihdr.buffer);
	view.setUint32(0, width);
	view.setUint32(4, height);
	ihdr.set([options.bitDepth, options.colorType, 0, 0, options.interlaced ? 1 : 0], 8);
	let chunks = [chunk("IHDR", ihdr)];
	if (options.plte) chunks.push(chunk("PLTE", options.plte));
	chunks.push(chunk("IDAT", deflateSync(raw)), chunk("IEND", new Uint8Array(0)));
	return new Uint8Array(
		Buffer.concat([Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a), ...chunks]),
	);
}

/** One chunk with its length and CRC. */
function chunk(type: string, data: Uint8Array): Uint8Array {
	let bytes = new Uint8Array(12 + data.length);
	let view = new DataView(bytes.buffer);
	view.setUint32(0, data.length);
	for (let index = 0; index < 4; index++) bytes[4 + index] = type.charCodeAt(index);
	bytes.set(data, 8);
	view.setUint32(8 + data.length, crc32(bytes.subarray(4, 8 + data.length)));
	return bytes;
}

/** The card as an 8-bit palette image: every distinct color becomes one `PLTE` entry. */
function paletted(image: Image): { file: Uint8Array; image: Image } {
	let colors = new Map<number, number>();
	let plte: number[] = [];
	let { width, height, data } = image;
	let indices = new Uint8Array(width * height);
	for (let pixel = 0; pixel < width * height; pixel++) {
		let rgb = (data[pixel * 4]! << 16) | (data[pixel * 4 + 1]! << 8) | data[pixel * 4 + 2]!;
		let entry = colors.get(rgb);
		if (entry === undefined) {
			entry = colors.size;
			colors.set(rgb, entry);
			plte.push(data[pixel * 4]!, data[pixel * 4 + 1]!, data[pixel * 4 + 2]!);
		}
		indices[pixel] = entry;
	}
	let bytes = file(
		width,
		height,
		{ colorType: 3, bitDepth: 8, channels: 1, interlaced: false, plte: Uint8Array.from(plte) },
		(x, y, row, offset) => {
			row[offset] = indices[y * width + x]!;
		},
	);
	return { file: bytes, image };
}

/** `image` written in `channels` 8-bit samples (3 or 4), optionally Adam7-interlaced. */
function eightBit(image: Image, channels: number, interlaced: boolean): Uint8Array {
	let { width, height, data } = image;
	let colorType = channels === 4 ? 6 : 2;
	return file(
		width,
		height,
		{ colorType, bitDepth: 8, channels, interlaced },
		(x, y, row, offset) => {
			let source = (y * width + x) * 4;
			for (let channel = 0; channel < channels; channel++)
				row[offset + channel] = data[source + channel]!;
		},
	);
}

/** `image` as 16-bit RGB, the low byte of each sample carrying extra noise as scanners write. */
function sixteenBit(image: Image): Uint8Array {
	let { width, height, data } = image;
	let next = random(3);
	return file(
		width,
		height,
		{ colorType: 2, bitDepth: 16, channels: 3, interlaced: false },
		(x, y, row, offset) => {
			let source = (y * width + x) * 4;
			for (let channel = 0; channel < 3; channel++) {
				row[offset + channel * 2] = data[source + channel]!;
				row[offset + channel * 2 + 1] = next();
			}
		},
	);
}

/**
 * Every benchmark input. `encode` names the files the encoders write from the same pixels;
 * `decode` adds the palette, Adam7 and 16-bit layouts encoders here never produce.
 */
export function fixtures(): { encode: Fixture[]; decode: Fixture[] } {
	let rgba = card(true);
	let rgb = card(false);
	let large = photo();
	let encode = [
		{ name: "card 1200×630 RGBA", image: rgba, file: eightBit(rgba, 4, false) },
		{ name: "card 1200×630 RGB", image: rgb, file: eightBit(rgb, 3, false) },
		{ name: "photo 2400×1029 RGB", image: large, file: eightBit(large, 3, false) },
	];
	let palette = paletted(rgb);
	let decode = [
		...encode,
		{ name: "card 1200×630 palette", image: palette.image, file: palette.file },
		{ name: "card 1200×630 RGBA Adam7", image: rgba, file: eightBit(rgba, 4, true) },
		{ name: "card 1200×630 RGB 16-bit", image: rgb, file: sixteenBit(rgb) },
	];
	return { encode, decode };
}
