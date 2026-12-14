/**
 * Tests for the `webp` codec: `sniff` on the RIFF signature, `probe` on each first-chunk
 * header, and decoding and encoding through `Images` alongside other codecs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import { Images } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { webp } from "./codec.js";
import { probe } from "./probe.js";
import { sniff } from "./sniff.js";

/** The bytes of `fixtures/<name>`. */
async function fixture(name: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(new URL(`./fixtures/${name}`, import.meta.url)));
}

describe("sniff", () => {
	test("claims RIFF WEBP files and nothing else", async () => {
		expect(sniff(await fixture("lossy-strong.webp"))).toBe(true);
		expect(sniff((await fixture("lossy-strong.webp")).subarray(0, 12))).toBe(true);
		expect(sniff(new TextEncoder().encode("RIFF\0\0\0\0WAVE"))).toBe(false);
		expect(sniff(new TextEncoder().encode("RIFF"))).toBe(false);
	});
});

describe("probe", () => {
	test.each([
		["lossy-strong.webp", 45, 37, false],
		["lossless-z9.webp", 45, 37, false],
		["lossless-alpha.webp", 37, 29, true],
		["lossy-alpha.webp", 37, 29, true],
		["animated.webp", 24, 20, false],
	])("reads %s's header", async (name, width, height, alpha) => {
		expect(unwrap(probe(await fixture(name)))).toEqual({ format: "webp", width, height, alpha });
	});

	test("reads only the first chunk's header", async () => {
		let bytes = await fixture("lossy-strong.webp");
		expect(unwrap(probe(bytes.subarray(0, 30))).width).toBe(45);
	});

	test("fails as format, truncated or corrupt", async () => {
		let bytes = await fixture("lossless-z9.webp");
		let code = (input: Uint8Array) => {
			let result = probe(input);
			return isFailure(result) ? result.error.code : undefined;
		};
		expect(code(new Uint8Array(4))).toBe("format");
		expect(code(bytes.subarray(0, 16))).toBe("truncated");
		expect(code(bytes.subarray(0, 22))).toBe("truncated");
		let renamed = bytes.slice();
		renamed.set(new TextEncoder().encode("JUNK"), 12);
		expect(code(renamed)).toBe("corrupt");
	});
});

describe("webp", () => {
	test("describes WebP as a codec that decodes and encodes", () => {
		expect([webp.format, webp.mimeType, webp.extensions]).toEqual(["webp", "image/webp", ["webp"]]);
		expect(typeof webp.encode).toBe("function");
	});

	test("decodes through Images by content", async () => {
		let images = new Images([webp]);
		let bytes = await fixture("lossless-pal4.webp");
		expect(images.find(bytes)).toBe(webp);
		expect(images.byMimeType("image/webp")).toBe(webp);
		let image = unwrap(await images.decode(bytes).image());
		expect([image.width, image.height]).toEqual([29, 21]);
		let decoded = unwrap(await webp.decode(bytes).image());
		expect(decoded.animated).toBe(false);
	});

	test("encodes a lossy file that Images finds and decodes", async () => {
		let images = new Images([webp]);
		let data = new Uint8ClampedArray(24 * 16 * 4).map((_, index) =>
			(index & 3) === 3 ? 255 : 200,
		);
		let bytes = unwrap(await webp.encode({ width: 24, height: 16, data }).bytes());
		expect(images.find(bytes)).toBe(webp);
		expect(unwrap(images.probe(bytes))).toMatchObject({ width: 24, height: 16, alpha: false });
		let image = unwrap(await images.decode(bytes).image());
		expect([image.width, image.height]).toEqual([24, 16]);
	});
});
