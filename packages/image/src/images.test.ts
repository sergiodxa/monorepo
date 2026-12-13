/**
 * Tests for `Images` against fake codecs: routing by signature in registration order, MIME
 * type lookup, and the `"format"` error for bytes no registered codec claims.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image, ImageCodec, ImageInfo } from "./image.js";

import { ImageError } from "./image.js";
import { Images } from "./images.js";

/**
 * A codec claiming bytes that start with `magic`, whose probe and decode report `format` and a
 * 1×1 image, so a test can tell which codec answered.
 */
function fakeCodec(format: string, magic: number, mimeType = `image/${format}`): ImageCodec {
	return {
		format,
		mimeType,
		extensions: [format],
		sniff: (bytes) => bytes[0] === magic,
		probe: (): Result<ImageInfo, ImageError> =>
			success({ format, width: 1, height: 1, alpha: false }),
		decode: async (): Promise<Result<Image, ImageError>> =>
			success({ width: 1, height: magic, data: new Uint8ClampedArray(4) }),
	};
}

const ALPHA = fakeCodec("alpha", 0xaa);
const BETA = fakeCodec("beta", 0xbb);

describe("Images", () => {
	test("find returns the codec whose signature the bytes start with", () => {
		let images = new Images([ALPHA, BETA]);
		expect(images.find(Uint8Array.of(0xbb, 0))).toBe(BETA);
		expect(images.find(Uint8Array.of(0xaa))).toBe(ALPHA);
		expect(images.find(Uint8Array.of(0x00))).toBeUndefined();
	});

	test("the first registered codec wins when two claim the same bytes", () => {
		let shadow = fakeCodec("shadow", 0xaa);
		expect(new Images([ALPHA, shadow]).find(Uint8Array.of(0xaa))).toBe(ALPHA);
		expect(new Images([shadow, ALPHA]).find(Uint8Array.of(0xaa))).toBe(shadow);
	});

	test("probe and decode go to the claiming codec", async () => {
		let images = new Images([ALPHA, BETA]);
		expect(unwrap(images.probe(Uint8Array.of(0xbb))).format).toBe("beta");
		expect(unwrap(await images.decode(Uint8Array.of(0xbb))).height).toBe(0xbb);
	});

	test("unclaimed bytes fail with the format code and name the formats tried", async () => {
		let images = new Images([ALPHA, BETA]);
		let results: Result<unknown, ImageError>[] = [
			images.probe(Uint8Array.of(1)),
			await images.decode(Uint8Array.of(1)),
		];
		for (let result of results) {
			if (!isFailure(result)) throw new Error("Expected a failure");
			expect(result.error).toBeInstanceOf(ImageError);
			expect(result.error.code).toBe("format");
			expect(result.error.format).toBe("unknown");
			expect(result.error.message).toContain("alpha, beta");
		}
	});

	test("an empty registry claims nothing", async () => {
		let result = await new Images([]).decode(Uint8Array.of(0xaa));
		expect(isFailure(result) && result.error.code).toBe("format");
	});

	test("byMimeType ignores parameters, case and surrounding space", () => {
		let images = new Images([ALPHA, BETA]);
		expect(images.byMimeType("image/beta")).toBe(BETA);
		expect(images.byMimeType(" Image/ALPHA ; q=0.8")).toBe(ALPHA);
		expect(images.byMimeType("image/gamma")).toBeUndefined();
	});

	test("the registry keeps its own copy of the codec list", () => {
		let codecs = [ALPHA];
		let images = new Images(codecs);
		codecs.push(BETA);
		expect(images.codecs).toEqual([ALPHA]);
	});
});

describe("ImageError", () => {
	test("carries the format, code and cause", () => {
		let cause = new Error("inner");
		let error = new ImageError("png", "corrupt", "The IHDR chunk's CRC does not match", { cause });
		expect(error).toBeInstanceOf(Error);
		expect(error.name).toBe("ImageError");
		expect(error.format).toBe("png");
		expect(error.code).toBe("corrupt");
		expect(error.cause).toBe(cause);
	});
});
