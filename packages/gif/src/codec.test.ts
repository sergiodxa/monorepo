/**
 * Tests of what a registry asks of `gif`: recognising a file, reading its header without its
 * pixels, and standing beside other formats in `Images`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { Images } from "@sdxc/image";
import { isFailure, success, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { fileOf, noise } from "./images.testing.js";

import { gif } from "./index.js";

/** The failure code `probe` reports, or `undefined` when it reads the header. */
function codeOf(bytes: Uint8Array): string | undefined {
	let info = gif.probe(bytes);
	return isFailure(info) ? info.error.code : undefined;
}

describe("sniff", () => {
	test.each(["GIF87a", "GIF89a"])("claims %s", (signature) => {
		expect(gif.sniff(new TextEncoder().encode(`${signature}…`))).toBe(true);
	});

	test.each(["GIF90a", "GIF8", "", "\x89PNG\r\n"])("refuses %j", (signature) => {
		expect(gif.sniff(new TextEncoder().encode(signature))).toBe(false);
	});
});

describe("probe", () => {
	test("reads the size and transparency from the start of a file", async () => {
		let opaque = await fileOf(gif.encode(noise(300, 20, 200)));
		let clear = await fileOf(gif.encode(noise(300, 20, 4, true)));
		expect(gif.probe(opaque.subarray(0, 800))).toEqual(
			success({ format: "gif", width: 300, height: 20, alpha: false }),
		);
		expect(gif.probe(clear.subarray(0, 100))).toEqual(
			success({ format: "gif", width: 300, height: 20, alpha: true }),
		);
	});

	test("names what is wrong", async () => {
		let file = await fileOf(gif.encode(noise(3, 3, 2)));
		expect(codeOf(file.subarray(0, 15))).toBe("truncated");
		expect(codeOf(new TextEncoder().encode("<svg></svg>  a longer file"))).toBe("format");
		expect(codeOf(Uint8Array.of(...file.subarray(0, 19), 0x3b))).toBe("corrupt");
	});
});

test("a registry decodes a GIF by its content", async () => {
	let images = new Images([gif]);
	let image = noise(9, 7, 5);
	let decoded = unwrap(await images.decode(await fileOf(gif.encode(image))).image());
	expect(decoded).toEqual(image);
	expect(images.byMimeType("image/gif")).toBe(gif);
});
