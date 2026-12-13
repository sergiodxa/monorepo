/**
 * Tests for the `jpeg` codec object, `sniff` and `probe`: the header facts each fixture
 * declares, the frames `decode` refuses reported as unsupported, and routing through `Images`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import { Images } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { jpeg } from "./codec.js";
import { probe } from "./probe.js";

/** Reads a fixture as bytes. */
async function fixture(name: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(new URL(`./fixtures/${name}`, import.meta.url)));
}

describe("jpeg", () => {
	test("describes the format", () => {
		expect(jpeg.format).toBe("jpeg");
		expect(jpeg.mimeType).toBe("image/jpeg");
		expect(jpeg.extensions).toEqual(["jpg", "jpeg"]);
	});

	test("sniffs the SOI marker and the first byte of the next", async () => {
		expect(jpeg.sniff(await fixture("baseline-420.jpg"))).toBe(true);
		expect(jpeg.sniff(new Uint8Array([0xff, 0xd8]))).toBe(false);
		expect(jpeg.sniff(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(false);
	});

	test.each([
		["baseline-420.jpg", { components: 3, adobe: false, progressive: false }],
		["grayscale.jpg", { components: 1, adobe: false, progressive: false }],
		["progressive-444.jpg", { components: 3, adobe: false, progressive: true }],
		["cmyk.jpg", { components: 4, adobe: true, progressive: false }],
	])("probes %s from its frame header", async (name, facts) => {
		expect(unwrap(probe(await fixture(name)))).toEqual({
			format: "jpeg",
			width: 35,
			height: 27,
			alpha: false,
			precision: 8,
			...facts,
		});
	});

	test("probes the first bytes of a download", async () => {
		let bytes = (await fixture("baseline-420.jpg")).subarray(0, 400);
		expect(unwrap(probe(bytes)).width).toBe(35);
	});

	test.each(["arithmetic.jpg", "precision-12.jpg", "lossless.jpg"])(
		"probes %s as unsupported",
		async (name) => {
			let result = probe(await fixture(name));
			expect(isFailure(result) && result.error.code).toBe("unsupported");
		},
	);

	test("probes a file that ends before its frame header as truncated", async () => {
		let result = probe((await fixture("baseline-420.jpg")).subarray(0, 20));
		expect(isFailure(result) && result.error.code).toBe("truncated");
	});

	test("decodes and encodes through Images", async () => {
		let images = new Images([jpeg]);
		let bytes = await fixture("baseline-444.jpg");
		expect(unwrap(images.probe(bytes)).format).toBe("jpeg");
		let image = unwrap(await images.decode(bytes).image());
		expect(jpeg.sniff(unwrap(await jpeg.encode(image).bytes()))).toBe(true);
	});
});
