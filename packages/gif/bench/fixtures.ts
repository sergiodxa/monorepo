/**
 * The images the GIF benchmarks time, drawn by formula so every run gets the same ones: a pixel
 * art scene with a few colors where little moves, and a scene of gradients with thousands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Image } from "@sdxc/image";

/** A frame whose pixels come from a function of their place. */
function draw(
	width: number,
	height: number,
	color: (x: number, y: number) => readonly [number, number, number],
): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) data.set([...color(x, y), 255], (y * width + x) * 4);
	return { width, height, data };
}

/** A sky, hills and a ball that bounces, in blocks of four pixels. */
export function pixelArt(frames: number): Image[] {
	return Array.from({ length: frames }, (_, frame) =>
		draw(480, 270, (x, y) => {
			let column = x >> 2;
			let row = y >> 2;
			let ball = 40 - Math.abs(Math.sin(frame / 4)) * 24;
			if ((column - 20 - frame) ** 2 + (row - ball) ** 2 < 49) return [232, 96, 60];
			if (row > 48 + Math.round(Math.sin(column / 9) * 5)) {
				return (column * 7 + row * 13) % 5 === 0 ? [104, 148, 52] : [134, 180, 60];
			}
			return row < 20 ? [100, 160, 236] : [160, 204, 248];
		}),
	);
}

/** Soft waves of color that move, with far more than 256 colors. */
export function gradients(frames: number): Image[] {
	return Array.from({ length: frames }, (_, frame) =>
		draw(480, 270, (x, y) => [
			128 + 100 * Math.sin((x + frame * 6) / 70),
			128 + 100 * Math.sin((y + frame * 4) / 50),
			128 + 100 * Math.sin((x + y) / 90),
		]),
	);
}
