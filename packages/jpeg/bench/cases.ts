/**
 * The files and pixels every benchmark run measures, and one adapter per library that decodes
 * a file to RGBA or encodes RGBA at quality 85, so each runtime's harness times the same work.
 * Baseline files are written at load time; the progressive and grayscale ones are cjpeg output.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";

import type { Image } from "@sdxc/image";

import { unwrap } from "@sdxc/result";
import * as jpegJS from "jpeg-js";
import { JpegImage } from "pdfjs-dist/image_decoders/pdf.image_decoders.mjs";

import type { JPEG } from "../src/jpeg.js";

import { decode } from "../src/decode.js";
import { encode } from "../src/encode.js";

import { picture } from "./picture.js";

/** A file to decode, named for the benchmark table. */
export interface DecodeCase {
	name: string;
	bytes: Uint8Array;
}

/** Pixels to encode, named for the benchmark table. */
export interface EncodeCase {
	name: string;
	image: Image;
}

/** A library's decoder, returning the RGBA it produced so no runtime discards the work. */
export interface Decoder {
	name: string;
	decode(bytes: Uint8Array): Promise<Uint8Array | Uint8ClampedArray>;
}

/** A library's encoder at quality 85 with its sampling named in `name`. */
export interface Encoder {
	name: string;
	encode(image: Image): Promise<Uint8Array>;
}

/** Reads a committed fixture: `cjpeg -quality 85` of `picture(1200, 630, true)`. */
function fixture(name: string): Uint8Array {
	return new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
}

/** This package's encode, read whole. */
async function encoded(image: Image, options: JPEG.EncodeOptions): Promise<Uint8Array> {
	return unwrap(await encode(image, options).bytes());
}

/** A social card's size, with flat panels and hard edges. */
export const CARD = picture(1200, 630, true);

/** A wide photograph's size, all texture and gradients. */
export const PHOTO = picture(2400, 1029);

/** The files the decode benchmarks read. */
export const DECODE_CASES: DecodeCase[] = [
	{ name: "card 1200×630 baseline 4:2:0", bytes: await encoded(CARD, { quality: 85 }) },
	{ name: "photo 2400×1029 baseline 4:2:0", bytes: await encoded(PHOTO, { quality: 85 }) },
	{
		name: "photo 2400×1029 baseline 4:4:4",
		bytes: await encoded(PHOTO, { quality: 85, subsampling: "4:4:4" }),
	},
	{
		name: "photo 2400×1029 progressive 4:2:0",
		bytes: await encoded(PHOTO, { quality: 85, progressive: true }),
	},
	{ name: "card 1200×630 progressive (cjpeg)", bytes: fixture("card-progressive.jpg") },
	{ name: "card 1200×630 grayscale (cjpeg)", bytes: fixture("card-grayscale.jpg") },
];

/** The pixels the encode benchmarks write. */
export const ENCODE_CASES: EncodeCase[] = [
	{ name: "card 1200×630", image: CARD },
	{ name: "photo 2400×1029", image: PHOTO },
];

/** Every decoder compared, this package first. */
export const DECODERS: Decoder[] = [
	{
		name: "@sdxc/jpeg",
		decode: async (bytes) => unwrap(await decode(bytes).image()).data,
	},
	{
		name: "jpeg-js",
		decode: async (bytes) => jpegJS.decode(bytes, { useTArray: true, formatAsRGBA: true }).data,
	},
	{
		name: "pdfjs JpegImage",
		decode: async (bytes) => {
			let image = new JpegImage();
			image.parse(bytes);
			return image.getData({ width: image.width, height: image.height, forceRGBA: true });
		},
	},
];

/** Every encoder compared; jpeg-js writes 4:4:4 only, so this package runs both samplings. */
export const ENCODERS: Encoder[] = [
	{
		name: "@sdxc/jpeg 4:2:0",
		encode: (image) => encoded(image, { quality: 85 }),
	},
	{
		name: "@sdxc/jpeg 4:4:4",
		encode: (image) => encoded(image, { quality: 85, subsampling: "4:4:4" }),
	},
	{
		name: "jpeg-js 4:4:4",
		encode: async (image) => new Uint8Array(jpegJS.encode(image, 85).data),
	},
];
