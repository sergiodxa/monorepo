/**
 * Every case the JPEG benchmarks time, against jpeg-js and pdf.js's `JpegImage`: decoding six
 * files to RGBA and encoding two pictures at quality 85. Baseline files are written when a case
 * is prepared; the progressive and grayscale ones are committed `cjpeg` output.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";

import type { Image } from "@sdxc/image";

import { unwrap } from "@sdxc/result";
import * as jpegJS from "jpeg-js";
import { JpegImage } from "pdfjs-dist/image_decoders/pdf.image_decoders.mjs";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";
import type { JPEG } from "../src/jpeg.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { decode } from "../src/decode.js";
import { encode } from "../src/encode.js";

import { picture } from "./picture.js";

/** Reads a committed fixture: `cjpeg -quality 85` of `picture(1200, 630, true)`. */
function fixture(name: string): Uint8Array {
	return new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
}

/** This package's encode, read whole. */
async function encoded(image: Image, options: JPEG.EncodeOptions): Promise<Uint8Array> {
	return unwrap(await encode(image, options).bytes());
}

/** A social card's size, with flat panels and hard edges. */
function card(): Image {
	return picture(1200, 630, true);
}

/** A wide photograph's size, all texture and gradients. */
function photo(): Image {
	return picture(2400, 1029);
}

/** Decoding the file `bytes()` builds to RGBA with every library. */
function decodeCase(name: string, bytes: () => Uint8Array | Promise<Uint8Array>): BenchCase {
	return defineCase({
		name,
		input: bytes,
		libraries: [
			{
				name: "@sdxc/jpeg",
				run: async (file) => unwrap(await decode(file).image()).data,
			},
			{
				name: "jpeg-js",
				package: "jpeg-js",
				run: (file) => jpegJS.decode(file, { useTArray: true, formatAsRGBA: true }).data,
			},
			{
				name: "pdf.js",
				title: "pdf.js {version} `JpegImage`",
				package: "pdfjs-dist",
				run: (file) => {
					let image = new JpegImage();
					image.parse(file);
					return image.getData({ width: image.width, height: image.height, forceRGBA: true });
				},
			},
		],
	});
}

/**
 * Encoding `image()` at quality 85 with chroma `subsampling`; jpeg-js writes 4:4:4 only, so it
 * runs on that row alone.
 */
function encodeCase(name: string, image: () => Image, subsampling: "4:2:0" | "4:4:4"): BenchCase {
	return defineCase({
		name,
		encodes: true,
		input: image,
		libraries: [
			{ name: "@sdxc/jpeg", run: (pixels) => encoded(pixels, { quality: 85, subsampling }) },
			...(subsampling === "4:4:4"
				? [
						{
							name: "jpeg-js",
							package: "jpeg-js",
							run: (pixels: Image) => new Uint8Array(jpegJS.encode(pixels, 85).data),
						},
					]
				: []),
		],
	});
}

/** The decode and encode cases, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		decodeCase("decode card 1200×630 baseline 4:2:0", () => encoded(card(), { quality: 85 })),
		decodeCase("decode photo 2400×1029 baseline 4:2:0", () => encoded(photo(), { quality: 85 })),
		decodeCase("decode photo 2400×1029 baseline 4:4:4", () =>
			encoded(photo(), { quality: 85, subsampling: "4:4:4" }),
		),
		decodeCase("decode photo 2400×1029 progressive 4:2:0", () =>
			encoded(photo(), { quality: 85, progressive: true }),
		),
		decodeCase("decode card 1200×630 progressive (cjpeg)", () => fixture("card-progressive.jpg")),
		decodeCase("decode card 1200×630 grayscale (cjpeg)", () => fixture("card-grayscale.jpg")),
		encodeCase("encode card 1200×630 4:2:0", card, "4:2:0"),
		encodeCase("encode card 1200×630 4:4:4", card, "4:4:4"),
		encodeCase("encode photo 2400×1029 4:2:0", photo, "4:2:0"),
		encodeCase("encode photo 2400×1029 4:4:4", photo, "4:4:4"),
	],
};
