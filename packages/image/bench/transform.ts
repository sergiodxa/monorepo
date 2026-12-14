/**
 * The `@sdxc/image/transform` benchmark cases: blur, sharpen, crop, a quarter turn, a smart
 * crop and a hue, saturation and brightness change, against Jimp and image-js in pure
 * JavaScript and `sharp`'s libvips as the native floor, on the same pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Sharp } from "sharp";

import { Image as IJSImage } from "image-js";
import { Jimp } from "jimp";
import sharp from "sharp";

import type { BenchCase, LibraryDefinition } from "../../../scripts/bench-images/suite.js";
import type { Image } from "../src/index.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { blur, sharpen } from "../src/transform/filters.js";
import { crop, rotate } from "../src/transform/geometry.js";
import { smartCrop } from "../src/transform/smart-crop.js";
import { modulate } from "../src/transform/tone.js";
import { randomImage, smoothImage } from "../src/transform/transform.cases.js";

/** A social card's size, the image these operations most often run on. */
const CARD = { width: 1200, height: 630 };

/** The pixels every library reads for one case, each in its own form. */
interface Input {
	image: Image;
	buffer: Buffer;
	ijs: IJSImage;
}

/** A card-sized photo stand-in: smooth gradients with fine detail on top. */
function card(): Image {
	let image = smoothImage(CARD.width, CARD.height, 1);
	let noise = randomImage(CARD.width, CARD.height, 2, true);
	for (let index = 0; index < image.data.length; index += 4) {
		for (let channel = 0; channel < 3; channel++) {
			let grain = ((noise.data[index + channel] as number) - 128) / 8;
			image.data[index + channel] = (image.data[index + channel] as number) + grain;
		}
	}
	return image;
}

/** A 3000 × 2000 photo stand-in: a flat backdrop with one detailed subject off center. */
function photo(): Image {
	let width = 3000;
	let height = 2000;
	let image = { width, height, data: new Uint8ClampedArray(width * height * 4).fill(200) };
	let subject = randomImage(400, 400, 3, true);
	for (let y = 0; y < 400; y++) {
		let row = subject.data.subarray(y * 1600, (y + 1) * 1600);
		image.data.set(row, ((800 + y) * width + 2300) * 4);
	}
	return image;
}

/** `image` with the forms Jimp, image-js and sharp read built once, outside the timing. */
function input(image: Image): Input {
	return {
		image,
		buffer: Buffer.from(image.data.buffer, image.data.byteOffset, image.data.length),
		ijs: new IJSImage(image.width, image.height, {
			data: new Uint8Array(image.data.buffer, image.data.byteOffset, image.data.length),
			colorModel: "RGBA",
		}),
	};
}

/** A Jimp image over a copy of the pixels, since Jimp changes the image it is given. */
function jimpOf({ image, buffer }: Input): InstanceType<typeof Jimp> {
	return new Jimp({ width: image.width, height: image.height, data: Buffer.from(buffer) });
}

/** A `sharp` pipeline over the raw RGBA bytes. */
function sharpOf({ image, buffer }: Input): Sharp {
	return sharp(buffer, { raw: { width: image.width, height: image.height, channels: 4 } });
}

/** The pixels a transform resolves to, throwing its error so the case is marked failed. */
async function run(decoded: { image(): Promise<unknown> }): Promise<unknown> {
	let result = (await decoded.image()) as { data?: Image; error?: unknown };
	if (result.error) throw result.error;
	return result.data?.data;
}

/** `sharp` as a native column, whose time is the same from every runtime. */
function sharpLibrary(work: (pipeline: Sharp) => Sharp): LibraryDefinition<Input> {
	return {
		name: "sharp transform",
		title: "sharp {version} (native)",
		package: "sharp",
		native: true,
		run: (pixels) => work(sharpOf(pixels)).raw().toBuffer(),
	};
}

/** A Gaussian blur of the card at `sigma`. */
function blurCase(sigma: number): BenchCase {
	return defineCase({
		name: `blur σ ${sigma}, card 1200×630`,
		input: () => input(card()),
		libraries: [
			{ name: "@sdxc/image", run: (pixels) => run(blur(pixels.image, { sigma })) },
			{
				name: "jimp",
				package: "jimp",
				run: (pixels) => jimpOf(pixels).gaussian(sigma).bitmap.data,
			},
			{
				name: "image-js",
				package: "image-js",
				run: (pixels) => pixels.ijs.gaussianBlur({ sigma }),
			},
			sharpLibrary((pipeline) => pipeline.blur(sigma)),
		],
	});
}

/** An unsharp mask of sigma 1 and amount 1 on the card. */
function sharpenCase(): BenchCase {
	return defineCase({
		name: "sharpen σ 1, card 1200×630",
		input: () => input(card()),
		libraries: [
			{ name: "@sdxc/image", run: (pixels) => run(sharpen(pixels.image, { sigma: 1, amount: 1 })) },
			{
				name: "jimp",
				package: "jimp",
				run: (pixels) => jimpOf(pixels).sharpen({ amount: 1, radius: 1 }).bitmap.data,
			},
			sharpLibrary((pipeline) => pipeline.sharpen({ sigma: 1 })),
		],
	});
}

/** A 600 × 400 rectangle out of the card. */
function cropCase(): BenchCase {
	let region = { left: 300, top: 115, width: 600, height: 400 };
	return defineCase({
		name: "crop 600×400, card 1200×630",
		input: () => input(card()),
		libraries: [
			{ name: "@sdxc/image", run: (pixels) => run(crop(pixels.image, region)) },
			{
				name: "jimp",
				package: "jimp",
				run: (pixels) => jimpOf(pixels).crop({ x: 300, y: 115, w: 600, h: 400 }).bitmap.data,
			},
			{
				name: "image-js",
				package: "image-js",
				run: (pixels) =>
					pixels.ijs.crop({ origin: { row: 115, column: 300 }, width: 600, height: 400 }),
			},
			sharpLibrary((pipeline) => pipeline.extract(region)),
		],
	});
}

/** A clockwise quarter turn of the card. */
function rotateCase(): BenchCase {
	return defineCase({
		name: "rotate 90°, card 1200×630",
		input: () => input(card()),
		libraries: [
			{ name: "@sdxc/image", run: (pixels) => run(rotate(pixels.image, 90)) },
			{ name: "jimp", package: "jimp", run: (pixels) => jimpOf(pixels).rotate(-90).bitmap.data },
			{ name: "image-js", package: "image-js", run: (pixels) => pixels.ijs.rotate(90) },
			sharpLibrary((pipeline) => pipeline.rotate(90)),
		],
	});
}

/** The square crop holding the subject of a 3000 × 2000 photo; sharp's attention strategy. */
function smartCropCase(): BenchCase {
	return defineCase({
		name: "smartCrop 1:1, photo 3000×2000",
		input: () => input(photo()),
		libraries: [
			{ name: "@sdxc/image", run: (pixels) => run(smartCrop(pixels.image, { aspect: 1 })) },
			sharpLibrary((pipeline) =>
				pipeline.resize(2000, 2000, { fit: "cover", position: "attention" }),
			),
		],
	});
}

/** Brightness 1.1, saturation 1.3 and a 30° hue turn on the card. */
function modulateCase(): BenchCase {
	return defineCase({
		name: "modulate, card 1200×630",
		input: () => input(card()),
		libraries: [
			{
				name: "@sdxc/image",
				run: (pixels) => run(modulate(pixels.image, { brightness: 1.1, saturation: 1.3, hue: 30 })),
			},
			{
				name: "jimp",
				package: "jimp",
				run: (pixels) =>
					jimpOf(pixels).color([
						{ apply: "brighten", params: [10] },
						{ apply: "saturate", params: [30] },
						{ apply: "hue", params: [30] },
					]).bitmap.data,
			},
			sharpLibrary((pipeline) => pipeline.modulate({ brightness: 1.1, saturation: 1.3, hue: 30 })),
		],
	});
}

/** The transform cases, in the order the README lists them. */
export const TRANSFORM_CASES: BenchCase[] = [
	blurCase(2),
	blurCase(10),
	sharpenCase(),
	cropCase(),
	rotateCase(),
	smartCropCase(),
	modulateCase(),
];
