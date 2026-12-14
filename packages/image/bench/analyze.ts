import type { Sharp } from "sharp";

/**
 * The `@sdxc/image/analyze` benchmark cases: BlurHash and ThumbHash against their reference
 * encoders on the same pixels, palettes against Color Thief and node-vibrant fed raw pixels
 * through their own extension points, and `sharp`'s native `stats()` as the reference floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { encode as encodeBlurhash } from "blurhash";
import { getPalette } from "colorthief";
import { Vibrant } from "node-vibrant/node";
import sharp from "sharp";
import { rgbaToThumbHash } from "thumbhash";

import type { BenchCase } from "../../../scripts/bench-images/suite.js";
import type { Image } from "../src/index.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { scene } from "../src/analyze/images.cases.js";
import { averageColor, blurhash, histogram, palette, thumbhash } from "../src/analyze/index.js";

/** A social card's size, the image these analyses most often run on. */
const CARD = { width: 1200, height: 630 };

/** The pixels node-vibrant reads, keyed by the source string handed to it. */
const VIBRANT_SOURCES = new Map<string, Image>();

/**
 * node-vibrant's image interface over pixels already in memory, downscaling by nearest
 * neighbour where its Node image class would resize through Jimp, so the time is its own.
 */
class PixelsImage {
	#image: Image = { width: 0, height: 0, data: new Uint8ClampedArray(0) };

	/** Reads the pixels registered under `source`. */
	async load(source: string): Promise<PixelsImage> {
		let image = VIBRANT_SOURCES.get(source);
		if (image) this.#image = image;
		return this;
	}

	/** Nothing to release. */
	clear(): void {}

	/** Replaces the pixels, as filters do. */
	update(image: Image): void {
		this.#image = image;
	}

	/** The current width. */
	getWidth(): number {
		return this.#image.width;
	}

	/** The current height. */
	getHeight(): number {
		return this.#image.height;
	}

	/** Nearest-neighbour downscale to the target size. */
	resize(width: number, height: number): void {
		let w = Math.max(1, Math.round(width));
		let h = Math.max(1, Math.round(height));
		let source = this.#image;
		let data = new Uint8ClampedArray(w * h * 4);
		for (let y = 0; y < h; y++) {
			let sy = Math.floor((y * source.height) / h);
			for (let x = 0; x < w; x++) {
				let sx = Math.floor((x * source.width) / w);
				data.set(
					source.data.subarray((sy * source.width + sx) * 4, (sy * source.width + sx) * 4 + 4),
					(y * w + x) * 4,
				);
			}
		}
		this.#image = { width: w, height: h, data };
	}

	/** Width × height. */
	getPixelCount(): number {
		return this.#image.width * this.#image.height;
	}

	/** The pixels as node-vibrant reads them. */
	getImageData(): Image {
		return this.#image;
	}

	/** Nothing to release. */
	remove(): void {}

	/** node-vibrant's own downscale rule: by `maxDimension`, else by `1 / quality`. */
	scaleDown(options: { quality: number; maxDimension: number }): void {
		let width = this.getWidth();
		let height = this.getHeight();
		let ratio = 1;
		if (options.maxDimension > 0) {
			let side = Math.max(width, height);
			if (side > options.maxDimension) ratio = options.maxDimension / side;
		} else {
			ratio = 1 / options.quality;
		}
		if (ratio < 1) this.resize(width * ratio, height * ratio);
	}
}

/** `image` as a `sharp` pipeline over its raw RGBA bytes. */
function sharpOf(image: Image): Sharp {
	return sharp(Buffer.from(image.data.buffer, image.data.byteOffset, image.data.length), {
		raw: { width: image.width, height: image.height, channels: 4 },
	});
}

/** BlurHash with 4 × 3 components over the whole card. */
function blurhashCase(): BenchCase {
	return defineCase({
		name: "blurhash 4×3, card 1200×630",
		input: () => scene(CARD.width, CARD.height, 1),
		libraries: [
			{ name: "@sdxc/image", run: async (image) => unwrap(await blurhash(image)) },
			{
				name: "blurhash",
				package: "blurhash",
				run: (image) => encodeBlurhash(image.data, image.width, image.height, 4, 3),
			},
		],
	});
}

/** ThumbHash of a card already 100 pixels wide, where both encoders read the same pixels. */
function thumbhashCase(): BenchCase {
	return defineCase({
		name: "thumbhash, 100×53",
		input: () => scene(100, 53, 2, true),
		libraries: [
			{ name: "@sdxc/image", run: async (image) => unwrap(await thumbhash(image)) },
			{
				name: "thumbhash",
				package: "thumbhash",
				run: (image) => rgbaToThumbHash(image.width, image.height, image.data),
			},
		],
	});
}

/** ThumbHash of the full card: this package's box downscale against `sharp`'s resize. */
function thumbhashCardCase(): BenchCase {
	return defineCase({
		name: "thumbhash, card 1200×630",
		input: () => scene(CARD.width, CARD.height, 2, true),
		libraries: [
			{ name: "@sdxc/image", run: async (image) => unwrap(await thumbhash(image)) },
			{
				name: "sharp + thumbhash",
				title: "sharp {version} resize + thumbhash (native)",
				package: "sharp",
				native: true,
				run: async (image) => {
					let { data, info } = await sharpOf(image)
						.resize(100, 100, { fit: "inside" })
						.raw()
						.toBuffer({ resolveWithObject: true });
					return rgbaToThumbHash(info.width, info.height, data);
				},
			},
		],
	});
}

/** A five-color palette of the card. */
function paletteCase(): BenchCase {
	return defineCase({
		name: "palette 5 colors, card 1200×630",
		input: () => {
			let image = scene(CARD.width, CARD.height, 3);
			let key = `pixels:${VIBRANT_SOURCES.size}`;
			VIBRANT_SOURCES.set(key, image);
			return { image, key };
		},
		libraries: [
			{ name: "@sdxc/image", run: async ({ image }) => unwrap(await palette(image)) },
			{
				name: "colorthief",
				package: "colorthief",
				run: ({ image }) =>
					getPalette({} as never, {
						colorCount: 5,
						loader: { load: async () => image },
					}),
			},
			{
				name: "node-vibrant",
				package: "node-vibrant",
				run: ({ key }) =>
					new Vibrant(key as never, { ImageClass: PixelsImage as never }).getPalette(),
			},
			{
				name: "sharp",
				title: "sharp {version} `stats().dominant` (native)",
				package: "sharp",
				native: true,
				run: async ({ image }) => (await sharpOf(image).stats()).dominant,
			},
		],
	});
}

/** The average color and the histograms over every pixel of the card. */
function statsCase(): BenchCase {
	return defineCase({
		name: "average color + histogram, card 1200×630",
		input: () => scene(CARD.width, CARD.height, 4),
		libraries: [
			{
				name: "@sdxc/image",
				run: async (image) => [unwrap(await averageColor(image)), unwrap(await histogram(image))],
			},
			{
				name: "sharp stats",
				title: "sharp {version} `stats()` (native)",
				package: "sharp",
				native: true,
				run: async (image) => await sharpOf(image).stats(),
			},
		],
	});
}

/** Every analysis case, in the order the tables print. */
export const ANALYZE_CASES: BenchCase[] = [
	blurhashCase(),
	thumbhashCase(),
	thumbhashCardCase(),
	paletteCase(),
	statsCase(),
];
