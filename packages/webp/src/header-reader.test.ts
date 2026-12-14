/**
 * Tests for `webpHeader`: fed a file in chunks of any size, it reports the header the inline
 * decode reports, and leaves to the decoder every file it would fail or whose metadata has not
 * arrived, so a decode on a thread reports the same `info()` and errors as inline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readdir, readFile } from "node:fs/promises";

import type { HeaderReader } from "@sdxc/image/thread";

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { WebP } from "./webp.js";

import { decode } from "./decode.js";
import { webpHeader } from "./header-reader.js";

/** The fixture files, by name. */
const FIXTURES = new URL("./fixtures/", import.meta.url);

/** Feeds `bytes` to a fresh reader `size` bytes at a time until it stops asking for more. */
async function readHeader(bytes: Uint8Array, size: number, maxPixels = 2 ** 28) {
	let reader = webpHeader(maxPixels);
	let status: HeaderReader.Status<WebP.Image> = { status: "more" };
	for (let at = 0; at < bytes.length && status.status === "more"; at += size) {
		status = await reader.push(bytes.slice(at, at + size));
	}
	return status;
}

/** Every WebP fixture's name. */
async function fixtures(): Promise<string[]> {
	return (await readdir(FIXTURES)).filter((name) => name.endsWith(".webp"));
}

describe("webpHeader", () => {
	test("reports the inline decode's header for every fixture, in chunks of any size", async () => {
		for (let name of await fixtures()) {
			let bytes = new Uint8Array(await readFile(new URL(name, FIXTURES)));
			let info = unwrap(await decode(bytes, { thread: false }).info());
			let image = unwrap(await decode(bytes, { thread: false }).image());
			for (let size of [1, 7, 64, bytes.length]) {
				let status = await readHeader(bytes, size);
				expect(status.status, `${name} in ${size}-byte chunks`).toBe("header");
				if (status.status !== "header") continue;
				expect(status.info, name).toEqual(info);
				let blank = status.image();
				expect([blank.width, blank.height, blank.animated], name).toEqual([
					image.width,
					image.height,
					image.animated,
				]);
				expect(blank.data.length).toBe(image.data.length);
			}
		}
	});

	test("leaves a frame over maxPixels to the decoder, which reports it", async () => {
		let bytes = new Uint8Array(await readFile(new URL("lossy-simple.webp", FIXTURES)));
		expect((await readHeader(bytes, bytes.length, 16)).status).toBe("inline");
	});

	test("leaves a file that is not WebP, or is cut short in its header, to the decoder", async () => {
		let text = new TextEncoder().encode("RIFF\u0010\u0000\u0000\u0000WAVEfmt nothing here");
		expect((await readHeader(text, text.length)).status).toBe("inline");
		let riff = new Uint8Array([...new TextEncoder().encode("RIFF"), 30, 0, 0, 0]);
		let short = new Uint8Array([...riff, ...new TextEncoder().encode("WEBPVP8L"), 40, 0, 0, 0]);
		expect((await readHeader(short, short.length)).status).toBe("inline");
	});

	test("leaves an extended file whose Exif follows the image to the decoder", async () => {
		let bytes = new Uint8Array(await readFile(new URL("lossy-alpha.webp", FIXTURES)));
		let extended = withTrailingExif(bytes);
		let status = await readHeader(extended.subarray(0, extended.length - 20), 1 << 20);
		expect(status.status).toBe("inline");
		let whole = await readHeader(extended, extended.length);
		expect(whole.status).toBe("header");
	});
});

/** `file`, a `VP8X` file, declaring Exif and with an `EXIF` chunk appended after its image. */
function withTrailingExif(file: Uint8Array): Uint8Array {
	let exif = new Uint8Array([
		...new TextEncoder().encode("EXIF"),
		12,
		0,
		0,
		0,
		...new TextEncoder().encode("MM"),
		0,
		42,
		0,
		0,
		0,
		8,
		0,
		0,
		0,
		0,
	]);
	let bytes = new Uint8Array(file.length + exif.length);
	bytes.set(file);
	bytes.set(exif, file.length);
	let view = new DataView(bytes.buffer);
	view.setUint32(4, bytes.length - 8, true);
	bytes[20] = (bytes[20] ?? 0) | 0x08;
	return bytes;
}
