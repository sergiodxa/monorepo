/**
 * Decodes files `encode` writes with Chromium's own JPEG decoder through `createImageBitmap`,
 * so baseline and progressive output is proven readable by a browser, pixel for pixel close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { encode } from "./encode.js";

/** A gradient with a red square, 48 × 32, fully opaque. */
function picture(): { width: number; height: number; data: Uint8ClampedArray } {
	let width = 48;
	let height = 32;
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let square = x >= 16 && x < 32 && y >= 8 && y < 24;
			data.set(square ? [220, 30, 40, 255] : [x * 5, y * 7, 128, 255], (y * width + x) * 4);
		}
	}
	return { width, height, data };
}

/** The pixels Chromium decodes from `bytes`. */
async function browserDecode(bytes: Uint8Array): Promise<ImageData> {
	let bitmap = await createImageBitmap(new Blob([bytes.slice()], { type: "image/jpeg" }));
	let canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
	let context = canvas.getContext("2d");
	context?.drawImage(bitmap, 0, 0);
	return context?.getImageData(0, 0, bitmap.width, bitmap.height) ?? new ImageData(1, 1);
}

describe("encode in a browser", () => {
	test.each([{}, { subsampling: "4:4:4" as const }, { progressive: true }, { optimize: false }])(
		"Chromium decodes %o",
		async (options) => {
			let image = picture();
			let bytes = unwrap(await encode(image, { quality: 95, ...options }).bytes());
			let decoded = await browserDecode(bytes);
			expect([decoded.width, decoded.height]).toEqual([48, 32]);
			let center = (16 * 48 + 24) * 4;
			expect(Math.abs((decoded.data[center] ?? 0) - 220)).toBeLessThan(12);
			expect(Math.abs((decoded.data[center + 1] ?? 0) - 30)).toBeLessThan(12);
			let corner = (31 * 48 + 2) * 4;
			expect(Math.abs((decoded.data[corner + 1] ?? 0) - 217)).toBeLessThan(12);
		},
	);
});
