/**
 * Checks the header reader a decode on a thread starts from: fed a file in chunks of any size,
 * it reports the same `info()` inline decoding does, and it hands back every file the decoder
 * should judge itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import type { Image } from "@sdxc/image";
import type { HeaderReader } from "@sdxc/image/thread";

import { decoded } from "@sdxc/image";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { pngHeader } from "./decode-job.js";
import { decode } from "./decode.js";
import { encode } from "./encode.js";

/** The fixtures, each a different color type and bit depth. */
const FIXTURES = ["gray-16bit", "gray-1bit", "palette-4bit-trns", "rgba-8bit"];

/** Pushes `bytes` in `size`-byte chunks until the reader stops asking for more. */
function readHeader(
	bytes: Uint8Array,
	size: number,
	maxPixels = 100_000_000,
): HeaderReader.Status<Image> {
	let reader = pngHeader(maxPixels);
	let status: HeaderReader.Status<Image> = { status: "more" };
	for (let at = 0; at < bytes.length && status.status === "more"; at += size) {
		status = reader.push(bytes.slice(at, at + size));
	}
	return status;
}

/** A file with an ICC profile and Exif, which the header completes asynchronously. */
async function withMetadata(): Promise<Uint8Array> {
	let data = new Uint8ClampedArray(24 * 8 * 4).map((_, index) => (index * 7) & 0xff);
	let icc = new Uint8Array(600).map((_, index) => index % 251);
	icc.set([0x52, 0x47, 0x42, 0x20], 16);
	let source = decoded({ width: 24, height: 8, data }, { metadata: { icc } });
	return unwrap(await encode(source, { metadata: "keep", thread: false }).bytes());
}

describe("pngHeader", () => {
	test("reads the info inline decoding reports, in chunks of any size", async () => {
		let files = await Promise.all(
			FIXTURES.map((name) => readFile(new URL(`./fixtures/${name}.png`, import.meta.url))),
		);
		for (let bytes of [...files.map((file) => new Uint8Array(file)), await withMetadata()]) {
			let info = unwrap(await decode(bytes, { thread: false }).info());
			for (let size of [1, 7, 64, bytes.length]) {
				let status = readHeader(bytes, size);
				expect(status.status).toBe("header");
				if (status.status !== "header") continue;
				expect(await (status.complete?.() ?? status.info)).toEqual(info);
				expect(status.image().data.length).toBe(info.width * info.height * 4);
			}
		}
	});

	test("hands back what the decoder reports: not a PNG, an image over maxPixels", async () => {
		let bytes = await withMetadata();
		expect(readHeader(new TextEncoder().encode("not a png at all"), 4).status).toBe("inline");
		expect(readHeader(bytes, bytes.length, 100).status).toBe("inline");
		expect(readHeader(bytes.subarray(0, 40), 40).status).toBe("more");
	});
});
