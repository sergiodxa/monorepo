/**
 * Images the tests encode, drawn from numbers instead of files, and the shortcuts they read
 * results with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EncodedImage, Image } from "@sdxc/image";

import { unwrap } from "@sdxc/result";

/** A generator of integers below a bound, the same on every run so a failure repeats. */
export function randomFrom(seed: number): (bound: number) => number {
	let state = seed >>> 0;
	return (bound) => {
		state = (Math.imul(state, 1103515245) + 12345) >>> 0;
		return Math.floor((state / 2 ** 32) * bound);
	};
}

/** An image whose pixels, as RGBA, come from a function of their place. */
export function draw(
	width: number,
	height: number,
	color: (x: number, y: number) => ReadonlyArray<number>,
): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) data.set(color(x, y), (y * width + x) * 4);
	return { width, height, data };
}

/** Pixels at random from `count` colors, the first of them transparent when `isClear`. */
export function noise(width: number, height: number, count: number, isClear = false): Image {
	let random = randomFrom(count + width);
	return draw(width, height, () => {
		let index = random(count);
		return isClear && index === 0 ? [0, 0, 0, 0] : [index, 255 - index, (index * 7) % 256, 255];
	});
}

/** A gradient with far more than 256 colors. */
export function gradient(width: number, height: number, moved = 0): Image {
	return draw(width, height, (x, y) => [
		(255 * (x + moved)) / (width + moved),
		(255 * y) / height,
		128 + 100 * Math.sin((x + y) / 20),
		255,
	]);
}

/** How many colors an image has. */
export function colorsIn({ data }: Image): number {
	return new Set(new Uint32Array(data.slice().buffer)).size;
}

/** The file of an encode that has to work. */
export async function fileOf(encoded: EncodedImage): Promise<Uint8Array<ArrayBuffer>> {
	return unwrap(await encoded.bytes());
}
