/**
 * Tests of `decode` and `decodeAnimation` against files written by Pillow and ffmpeg, whose
 * pixels Pillow read, and against files that are cut, damaged, too large or arrive in pieces.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { GIF } from "./gif.js";

import { decodeAnimation } from "./decode-animation.js";
import { decode } from "./decode.js";
import { encodeAnimation } from "./encode-animation.js";
import { fileOf, noise, randomFrom } from "./images.testing.js";

/** Files of other encoders, and the SHA-256 of the RGBA of all their frames as Pillow reads them. */
const FIXTURES = [
	["pillow-keep", 8, "a15e3f68e83aa870391fb05925be67b19d119d81a21862b0bbe9a9d62537d1f1"],
	["pillow-clear", 8, "b1779ec30fe8ad4f7572700adaa0885586ae8b47cdbfd89c342ce82dc0168c26"],
	["pillow-interlaced", 1, "c6767b1edc609bc2f24ea4840c6004378d31f840acf5ce51af2e866516f726d5"],
	["ffmpeg-palettes", 6, "39f1ee5280c157d630915e12acf3753ba43579575b2d42a2c2a3e54638a2029b"],
] as const;

/** Red, green, blue and white as a color table. */
const TABLE = [255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255];

/** The codes a damaged file may fail with. */
const CODES = ["format", "truncated", "corrupt", "unsupported"];

/** The bytes of a fixture. */
async function fixture(name: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(new URL(`fixtures/${name}.gif`, import.meta.url)));
}

/** `bytes` as a stream of pieces. */
function inPieces(bytes: Uint8Array, size: number): ReadableStream<Uint8Array> {
	let offset = 0;
	return new ReadableStream({
		pull(controller) {
			if (offset >= bytes.length) return controller.close();
			controller.enqueue(bytes.slice(offset, offset + size));
			offset += size;
		},
	});
}

/** One frame of a single pixel, its data written with the shortest codes. */
function dot(x: number, color: number, disposal: number): number[] {
	let data = 4 | (color << 3) | (5 << 6);
	let control = [0x21, 0xf9, 4, disposal << 2, 5, 0, 0, 0];
	return [...control, 0x2c, x, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, data & 255, data >> 8, 0];
}

/** A file of three pixels by one, made of dots. */
function dots(...frames: number[][]): Uint8Array {
	let head = [...new TextEncoder().encode("GIF89a"), 3, 0, 1, 0, 0x81, 0, 0, ...TABLE];
	return Uint8Array.from([...head, ...frames.flat(), 0x3b]);
}

/** Each frame as a letter for each pixel, `.` where it is transparent. */
function letters({ frames }: GIF.Animation): string[] {
	return frames.map(({ image: { data, width } }) =>
		Array.from({ length: width }, (_, x) => {
			let [red, green, , alpha] = data.subarray(x * 4, x * 4 + 4);
			if (alpha === 0) return ".";
			if (red) return "r";
			return green ? "g" : "b";
		}).join(""),
	);
}

/** The code a result failed with. */
function codeOf(result: Result<unknown, ImageError>): string | undefined {
	return isFailure(result) ? result.error.code : undefined;
}

describe("decodeAnimation", () => {
	test.each(FIXTURES)("reads every pixel of %s", async (name, count, expected) => {
		let { frames } = unwrap(await decodeAnimation(await fixture(name)));
		let hash = createHash("sha256");
		for (let { image } of frames) hash.update(image.data);
		expect(frames).toHaveLength(count);
		expect(hash.digest("hex")).toBe(expected);
	});

	test("reads the times and how many times it plays, as a browser shows them", async () => {
		let { frames, plays } = unwrap(await decodeAnimation(await fixture("pillow-keep")));
		expect(frames.map(({ duration }) => duration)).toEqual([50, 70, 100, 100, 120, 30, 40, 200]);
		expect(plays).toBe(4);
	});

	test("keeps, clears or restores what is under a frame", async () => {
		let kept = await decodeAnimation(dots(dot(0, 0, 1), dot(1, 1, 1), dot(2, 2, 1)));
		let cleared = await decodeAnimation(dots(dot(0, 0, 1), dot(1, 1, 2), dot(2, 2, 1)));
		let restored = await decodeAnimation(dots(dot(0, 0, 1), dot(0, 1, 3), dot(2, 2, 1)));
		expect(letters(unwrap(kept))).toEqual(["r..", "rg.", "rgb"]);
		expect(letters(unwrap(cleared))).toEqual(["r..", "rg.", "r.b"]);
		expect(letters(unwrap(restored))).toEqual(["r..", "g..", "r.b"]);
	});

	test("draws the part of a frame that is inside", async () => {
		let animation = await decodeAnimation(dots(dot(0, 0, 1), dot(9, 1, 2), dot(2, 2, 1)));
		expect(letters(unwrap(animation))).toEqual(["r..", "r..", "r.b"]);
	});

	test("reads a file without its last byte, and no less than that", async () => {
		let file = dots(dot(0, 0, 1), dot(1, 1, 1));
		expect(unwrap(await decodeAnimation(file.subarray(0, -1))).frames).toHaveLength(2);
		expect(codeOf(await decodeAnimation(file.subarray(0, -3)))).toBe("truncated");
	});

	test("counts every frame against maxPixels", async () => {
		let file = await fixture("pillow-keep");
		expect(codeOf(await decodeAnimation(file, { maxPixels: 60 * 40 * 7 }))).toBe("unsupported");
		expect(isSuccess(await decodeAnimation(file, { maxPixels: 60 * 40 * 8 }))).toBe(true);
	});
});

describe("decode", () => {
	test.each(FIXTURES)("answers the first image of %s, however it arrives", async (name) => {
		let file = await fixture(name);
		let [first] = unwrap(await decodeAnimation(file)).frames;
		for (let size of [1, 7, 300, file.length])
			expect(unwrap(await decode(inPieces(file, size)).image())).toEqual(first?.image);
	});

	test("answers rows before the file ends, and leaves the other frames unread", async () => {
		let images = [200, 201].map((count) => noise(64, 400, count));
		let file = await fileOf(
			encodeAnimation({ frames: images.map((image) => ({ image, duration: 100 })) }),
		);
		let isReleased = false;
		let sent = 0;
		let input = new ReadableStream<Uint8Array>(
			{
				pull(controller) {
					controller.enqueue(file.slice(sent, sent + 500));
					sent += 500;
				},
				cancel() {
					isReleased = true;
				},
			},
			{ highWaterMark: 0 },
		);
		let bands = 0;
		for await (let band of decode(input).bands()) bands += Math.sign(band.height);
		expect(bands).toBeGreaterThan(1);
		expect(isReleased).toBe(true);
		expect(sent).toBeLessThan(file.length * 0.6);
	});

	test("reports the header before the pixels", async () => {
		let decoding = decode(await fixture("pillow-keep"));
		expect(unwrap(await decoding.info())).toEqual({
			format: "gif",
			width: 60,
			height: 40,
			alpha: true,
		});
	});

	test("refuses an image over maxPixels, and stops when it is aborted", async () => {
		let file = await fixture("pillow-keep");
		expect(codeOf(await decode(file, { maxPixels: 100 }).image())).toBe("unsupported");
		expect(codeOf(await decode(file, { signal: AbortSignal.abort() }).image())).toBe("aborted");
	});
});

test("a damaged file answers pixels or an error, and never throws", async () => {
	let random = randomFrom(7);
	for (let [name] of FIXTURES) {
		let file = await fixture(name);
		for (let turn = 0; turn < 150; turn++) {
			let damaged = file.slice(0, random(4) === 0 ? random(file.length) : file.length);
			for (let count = random(6); count > 0; count--) damaged[random(damaged.length)] = random(256);
			let result = await decodeAnimation(damaged, { maxPixels: 2_000_000 });
			if (isFailure(result)) expect(CODES, result.error.stack).toContain(result.error.code);
			if (isFailure(result)) expect(result.error.message).not.toContain("threw");
		}
	}
});
