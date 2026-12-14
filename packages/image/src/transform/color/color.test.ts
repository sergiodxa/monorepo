/**
 * Tests ICC parsing and conversion against lcms2 and `toSRGB`'s streaming contract. Fixtures:
 * the Display P3, Adobe RGB compatible, ProPhoto, sGrey, sRGB and CGATS001 compatible profiles
 * of Compact-ICC-Profiles (CC0 1.0); the rest generated with lcms2; `reference.json` from lcms2.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import { isFailure, isSuccess, success, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image, ImageInfo } from "../../image.js";

import { DecodedImage } from "../../decoded-image.js";
import { ImageError } from "../../image.js";
import { crop } from "../geometry.js";
import { held } from "../transform.cases.js";

import { parametric, readCurve } from "./curves.js";
import { decodeSRGB } from "./math.js";

import { ColorProfile, toSRGB } from "./index.js";

/** One profile's lcms2 conversions: device samples in, 8-bit sRGB out, both base64. */
interface Reference {
	channels: number;
	input: string;
	output: string;
}

/** A fixture's bytes. */
async function fixture(name: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(new URL(`./fixtures/${name}`, import.meta.url)));
}

/** Base64 as bytes. */
function bytesOf(base64: string): Uint8Array {
	return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

/** Device samples of `channels` per pixel as RGBA, gray repeated across RGB, CMYK as is. */
function toPixels(input: Uint8Array, channels: number): Uint8ClampedArray {
	let count = input.length / channels;
	let pixels = new Uint8ClampedArray(count * 4);
	for (let index = 0; index < count; index++) {
		for (let c = 0; c < 4; c++) {
			let value = channels === 1 ? input[index] : input[index * channels + c];
			pixels[index * 4 + c] = c < channels || (channels === 1 && c < 3) ? (value ?? 0) : 255;
		}
	}
	return pixels;
}

/** The largest difference between converted RGBA pixels and packed RGB expectations. */
function maxError(pixels: Uint8ClampedArray, expected: Uint8Array): number {
	let max = 0;
	for (let index = 0; index < expected.length / 3; index++) {
		for (let c = 0; c < 3; c++) {
			max = Math.max(max, Math.abs((pixels[index * 4 + c] ?? 0) - (expected[index * 3 + c] ?? 0)));
		}
	}
	return max;
}

/** A decode that reports `info` with `image` and publishes its rows, as a codec would. */
function source(image: Image, metadata: ImageInfo.Metadata | undefined): DecodedImage {
	let info: ImageInfo = {
		format: "test",
		width: image.width,
		height: image.height,
		alpha: true,
		metadata,
	};
	return new DecodedImage("test", undefined, undefined, async (job) => {
		let resumed = await job.header(info, image);
		if (isFailure(resumed)) return resumed;
		job.rows(image.height);
		return success(undefined);
	});
}

/** A 2×2 image of distinct colors, alpha varying. */
function sample(): Image {
	let data = Uint8ClampedArray.from([
		255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 0, 200, 150, 100, 64,
	]);
	return { width: 2, height: 2, data };
}

/** `profile` with its tag table replaced by the one tag `A2B0` holding `tag`. */
function withLut(profile: Uint8Array, tag: Uint8Array): Uint8Array {
	let size = 144 + tag.length;
	let bytes = new Uint8Array(size);
	bytes.set(profile.subarray(0, 128));
	let view = new DataView(bytes.buffer);
	view.setUint32(0, size);
	view.setUint32(128, 1);
	bytes.set([0x41, 0x32, 0x42, 0x30], 132);
	view.setUint32(136, 144);
	view.setUint32(140, tag.length);
	bytes.set(tag, 144);
	return bytes;
}

/**
 * The `mft2` table of the CGATS001 profile rewritten as `mft1`: input curves resampled to 256
 * entries, the table and an identity output curve in 8 bits, Lab moved to the 8-bit encoding.
 */
function asLut8(mft2: Uint8Array): Uint8Array {
	let view = new DataView(mft2.buffer, mft2.byteOffset, mft2.byteLength);
	let inputs = mft2[8] ?? 0;
	let points = mft2[10] ?? 0;
	let inEntries = view.getUint16(48);
	let outEntries = view.getUint16(50);
	let nodes = points ** inputs * 3;
	let tag = new Uint8Array(48 + inputs * 256 + nodes + 3 * 256);
	tag.set(mft2.subarray(0, 48));
	tag.set([0x6d, 0x66, 0x74, 0x31], 0);
	for (let c = 0; c < inputs; c++) {
		for (let index = 0; index < 256; index++) {
			let position = (index / 255) * (inEntries - 1);
			let low = Math.min(Math.floor(position), inEntries - 2);
			let a = view.getUint16(52 + (c * inEntries + low) * 2);
			let b = view.getUint16(52 + (c * inEntries + low + 1) * 2);
			tag[48 + c * 256 + index] = Math.round(((a + (b - a) * (position - low)) / 65535) * 255);
		}
	}
	let clut = 52 + inputs * inEntries * 2;
	for (let index = 0; index < nodes; index++) {
		let value = view.getUint16(clut + index * 2);
		let scaled = index % 3 === 0 ? (value / 65280) * 255 : value / 256;
		tag[48 + inputs * 256 + index] = Math.min(255, Math.round(scaled));
	}
	expect(outEntries).toBe(2);
	for (let c = 0; c < 3; c++) {
		for (let index = 0; index < 256; index++)
			tag[48 + inputs * 256 + nodes + c * 256 + index] = index;
	}
	return tag;
}

describe("ColorProfile", () => {
	test.each([
		"DisplayP3-v4.icc",
		"DisplayP3-v2-micro.icc",
		"AdobeCompat-v2.icc",
		"ProPhoto-v4.icc",
		"sGrey-v4.icc",
		"gray-gamma22.icc",
		"CGATS001Compat-v2-micro.icc",
		"cmyk-v4.icc",
		"p3-lut-v2.icc",
		"p3-lut-v4.icc",
	])("%s converts within 2 levels of lcms2", async (name) => {
		let references = JSON.parse(
			new TextDecoder().decode(await fixture("reference.json")),
		) as Record<string, Reference>;
		let reference = references[name];
		if (!reference) return expect.fail(`No reference for ${name}`);
		let profile = unwrap(ColorProfile.parse(await fixture(name)));
		let pixels = toPixels(bytesOf(reference.input), reference.channels);
		profile.convert(pixels);
		expect(maxError(pixels, bytesOf(reference.output))).toBeLessThanOrEqual(2);
	});

	test("reports the color space and whether the profile is sRGB", async () => {
		let srgb = unwrap(ColorProfile.parse(await fixture("sRGB-v4.icc")));
		let p3 = unwrap(ColorProfile.parse(await fixture("DisplayP3-v4.icc")));
		let cmyk = unwrap(ColorProfile.parse(await fixture("CGATS001Compat-v2-micro.icc")));
		let gray = unwrap(ColorProfile.parse(await fixture("sGrey-v4.icc")));
		expect([srgb.colorSpace, srgb.isSRGB]).toEqual(["RGB", true]);
		expect([p3.colorSpace, p3.isSRGB]).toEqual(["RGB", false]);
		expect([cmyk.colorSpace, cmyk.isSRGB]).toEqual(["CMYK", false]);
		expect([gray.colorSpace, gray.isSRGB]).toEqual(["GRAY", true]);
	});

	test("keeps alpha for RGB and writes opaque pixels for CMYK", async () => {
		let p3 = unwrap(ColorProfile.parse(await fixture("DisplayP3-v4.icc")));
		let rgb = sample().data;
		p3.convert(rgb);
		expect([rgb[3], rgb[7], rgb[11], rgb[15]]).toEqual([255, 128, 0, 64]);
		let cmyk = unwrap(ColorProfile.parse(await fixture("CGATS001Compat-v2-micro.icc")));
		let ink = Uint8ClampedArray.from([0, 0, 0, 0, 0, 0, 0, 255]);
		cmyk.convert(ink);
		expect(ink[0]).toBeGreaterThan(240);
		expect(ink[4]).toBeLessThan(40);
		expect([ink[3], ink[7]]).toEqual([255, 255]);
	});

	test("converts only the pixels between start and end", async () => {
		let p3 = unwrap(ColorProfile.parse(await fixture("DisplayP3-v4.icc")));
		let pixels = sample().data;
		p3.convert(pixels, 12, 16);
		expect([...pixels.subarray(0, 12)]).toEqual([...sample().data.subarray(0, 12)]);
		expect([...pixels.subarray(12, 15)]).not.toEqual([200, 150, 100]);
	});

	test("reads an mft1 table like the mft2 it was made from", async () => {
		let profile = await fixture("CGATS001Compat-v2-micro.icc");
		let mft2 = unwrap(ColorProfile.parse(profile));
		let tag = new DataView(profile.buffer, profile.byteOffset).getUint32(132 + 3 * 12 + 4);
		let size = new DataView(profile.buffer, profile.byteOffset).getUint32(132 + 3 * 12 + 8);
		let lut8 = withLut(profile, asLut8(profile.subarray(tag, tag + size)));
		let mft1 = unwrap(ColorProfile.parse(lut8));
		let inputs = new Uint8ClampedArray(4 * 625);
		for (let index = 0; index < 625; index++) {
			for (let c = 0; c < 4; c++) inputs[index * 4 + c] = (Math.floor(index / 5 ** c) % 5) * 63.75;
		}
		let expected = inputs.slice();
		mft2.convert(expected);
		mft1.convert(inputs);
		let max = 0;
		for (let index = 0; index < inputs.length; index++) {
			max = Math.max(max, Math.abs((inputs[index] ?? 0) - (expected[index] ?? 0)));
		}
		expect(max).toBeLessThanOrEqual(6);
	});

	test("fails as an ImageError without throwing on malformed profiles", async () => {
		let p3 = await fixture("DisplayP3-v4.icc");
		let cmyk = await fixture("CGATS001Compat-v2-micro.icc");
		expect(ColorProfile.parse(new Uint8Array(0))).toMatchObject({ status: "failure" });
		let cut = ColorProfile.parse(p3.subarray(0, 200));
		expect(isFailure(cut) && cut.error).toMatchObject({ format: "icc", code: "truncated" });
		let forged = p3.slice();
		new DataView(forged.buffer).setUint32(128 + 4 + 4, 0xfffffff0);
		expect(isFailure(ColorProfile.parse(forged)) && "failed").toBe("failed");
		let lab = p3.slice();
		lab.set([0x4c, 0x61, 0x62, 0x20], 16);
		let unsupported = ColorProfile.parse(lab);
		expect(isFailure(unsupported) && unsupported.error.code).toBe("unsupported");
		let seed = 7;
		for (let round = 0; round < 200; round++) {
			let bytes = (round % 8 ? p3 : cmyk).slice();
			for (let flip = 0; flip < 8; flip++) {
				seed = (seed * 1103515245 + 12345) >>> 0;
				bytes[(seed >>> 8) % bytes.length] = seed & 255;
			}
			let parsed = ColorProfile.parse(bytes);
			if (isSuccess(parsed)) parsed.data.convert(sample().data);
		}
	});
});

describe("curves", () => {
	test("evaluates the five para function types", () => {
		let x = 0.6;
		expect(parametric(0, 2.2, 0, 0, 0, 0, 0, 0)(x)).toBeCloseTo(x ** 2.2, 6);
		expect(parametric(1, 2, 1.5, -0.5, 0, 0, 0, 0)(0.2)).toBe(0);
		expect(parametric(1, 2, 1.5, -0.5, 0, 0, 0, 0)(x)).toBeCloseTo(0.16, 6);
		expect(parametric(2, 2, 1.5, -0.5, 0.1, 0, 0, 0)(0.2)).toBeCloseTo(0.1, 6);
		expect(parametric(3, 2.4, 1 / 1.055, 0.055 / 1.055, 1 / 12.92, 0.04045, 0, 0)(x)).toBeCloseTo(
			decodeSRGB(x),
			6,
		);
		expect(parametric(4, 1, 1, 0, 0.5, 0.5, 0.1, 0.2)(0.2)).toBeCloseTo(0.3, 6);
		expect(parametric(4, 1, 1, 0, 0.5, 0.5, 0.1, 0.2)(x)).toBeCloseTo(0.7, 6);
	});

	test("reads curv identity, gamma and table curves with their padded sizes", () => {
		let identity = Uint8Array.from([0x63, 0x75, 0x72, 0x76, 0, 0, 0, 0, 0, 0, 0, 0]);
		expect(unwrap(readCurve(identity)).size).toBe(12);
		let gamma = Uint8Array.from([0x63, 0x75, 0x72, 0x76, 0, 0, 0, 0, 0, 0, 0, 1, 2, 0x33]);
		let read = unwrap(readCurve(gamma));
		expect(read.size).toBe(16);
		expect(read.curve(0.5)).toBeCloseTo(0.5 ** 2.19921875, 6);
		let table = Uint8Array.from([
			0x63, 0x75, 0x72, 0x76, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0x40, 0, 0xff, 0xff,
		]);
		expect(unwrap(readCurve(table)).curve(0.25)).toBeCloseTo(0x4000 / 65535 / 2, 6);
		expect(isFailure(readCurve(table.subarray(0, 15)))).toBe(true);
		let para = Uint8Array.from([0x70, 0x61, 0x72, 0x61, 0, 0, 0, 0, 0, 9, 0, 0]);
		expect(isFailure(readCurve(para)) && "unsupported").toBe("unsupported");
	});
});

describe("toSRGB", () => {
	test("hands the same image through when there is no profile", async () => {
		let image = sample();
		let result = unwrap(await toSRGB(image).image());
		expect(result).toBe(image);
		let decode = unwrap(await toSRGB(source(image, { exif: new Uint8Array(1) })).image());
		expect(decode).toBe(image);
	});

	test("hands sRGB, CMYK and unreadable profiles through untouched", async () => {
		for (let icc of [
			await fixture("sRGB-v4.icc"),
			await fixture("CGATS001Compat-v2-micro.icc"),
			new Uint8Array(10),
		]) {
			let image = sample();
			let converting = toSRGB(source(image, { icc }));
			expect(unwrap(await converting.image())).toBe(image);
			expect(unwrap(await converting.info()).metadata?.icc).toBe(icc);
		}
	});

	test("converts through the profile and drops it from the info", async () => {
		let icc = await fixture("DisplayP3-v4.icc");
		let exif = new Uint8Array(4);
		let image = sample();
		let converting = toSRGB(source(image, { icc, exif }));
		let converted = unwrap(await converting.image());
		let expected = sample().data;
		unwrap(ColorProfile.parse(icc)).convert(expected);
		expect(converted.data).toEqual(expected);
		expect(converted.data).not.toBe(image.data);
		expect(image.data).toEqual(sample().data);
		let info = unwrap(await converting.info());
		expect(info.format).toBe("toSRGB");
		expect(info.metadata).toEqual({ exif });
		expect("icc" in (info.metadata ?? {})).toBe(false);
	});

	test("converts an Image in memory through the profile option", async () => {
		let icc = await fixture("AdobeCompat-v2.icc");
		let converted = unwrap(await toSRGB(sample(), { profile: icc }).image());
		let expected = sample().data;
		unwrap(ColorProfile.parse(icc)).convert(expected);
		expect(converted.data).toEqual(expected);
	});

	test("streams bands as the source's rows arrive", async () => {
		let icc = await fixture("DisplayP3-v4.icc");
		let width = 4;
		let height = 4;
		let image = { width, height, data: new Uint8ClampedArray(width * height * 4).fill(200) };
		let release: () => void = () => undefined;
		let gate = new Promise<void>((resolve) => {
			release = resolve;
		});
		let streaming = new DecodedImage("test", undefined, undefined, async (job) => {
			let resumed = await job.header(
				{ format: "test", width, height, alpha: true, metadata: { icc } },
				image,
			);
			if (isFailure(resumed)) return resumed;
			job.rows(2);
			await gate;
			job.rows(4);
			return success(undefined);
		});
		let reader = toSRGB(streaming).bands().getReader();
		let first = await reader.read();
		expect(first.value?.y).toBe(0);
		expect(first.value?.height).toBe(2);
		release();
		let rest = 0;
		for (;;) {
			let next = await reader.read();
			if (next.done) break;
			rest += next.value.height;
		}
		expect(rest).toBe(2);
	});

	test("converts through the profile a crop carries over", async () => {
		let icc = await fixture("DisplayP3-v4.icc");
		let image = sample();
		let cropped = crop(source(image, { icc }), { left: 0, top: 0, width: image.width, height: 1 });
		let converted = unwrap(await toSRGB(cropped).image());
		let expected = sample().data.slice(0, image.width * 4);
		unwrap(ColorProfile.parse(icc)).convert(expected);
		expect(converted.data).toEqual(expected);
	});

	test("streams a source with nothing to convert before its input ends", async () => {
		for (let metadata of [undefined, { icc: await fixture("sRGB-v4.icc") }]) {
			let image = sample();
			let input = held(image, 1, metadata ? { metadata } : {});
			let passing = toSRGB(input.decode);
			expect(unwrap(await passing.info()).metadata).toEqual(metadata);
			let reader = passing.bands().getReader();
			let first = await reader.read();
			expect(first.value).toMatchObject({ y: 0, height: 1 });
			input.release();
			expect(unwrap(await passing.image()).data).toEqual(image.data);
		}
	});

	test("aborts with the signal and releases the source", async () => {
		let icc = await fixture("DisplayP3-v4.icc");
		let controller = new AbortController();
		let sourceSignal: AbortSignal | undefined;
		let stalled = new DecodedImage("test", undefined, undefined, async (job) => {
			sourceSignal = job.signal;
			let resumed = await job.header(
				{ format: "test", width: 1, height: 2, alpha: true, metadata: { icc } },
				{ width: 1, height: 2, data: new Uint8ClampedArray(8) },
			);
			if (isFailure(resumed)) return resumed;
			job.rows(1);
			await new Promise((resolve) => job.signal.addEventListener("abort", resolve));
			return success(undefined);
		});
		let converting = toSRGB(stalled, { signal: controller.signal });
		let reader = converting.bands().getReader();
		await reader.read();
		controller.abort();
		let result = await converting.image();
		expect(isFailure(result) && result.error.code).toBe("aborted");
		await Promise.resolve();
		expect(sourceSignal?.aborted).toBe(true);
	});

	test("passes a failed source's error through", async () => {
		let error = new ImageError("test", "corrupt", "broken");
		let failing = new DecodedImage("test", undefined, undefined, async () => ({
			status: "failure",
			error,
		}));
		let result = await toSRGB(failing).image();
		expect(isFailure(result) && result.error).toBe(error);
	});
});
