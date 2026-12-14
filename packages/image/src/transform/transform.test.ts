/**
 * Tests every transform holds to the `DecodedImage` contract: a tiny budget slices the work
 * without changing a pixel, an abort at any moment fails the readers with `"aborted"` and
 * disposes a streamed source, a failed source passes its error through, a broken `Image` fails
 * with `"corrupt"` instead of throwing, and the source's orientation and metadata carry over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { failure, isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { ImageCodec } from "../image.js";

import { DecodedImage, decoded } from "../decoded-image.js";
import { ImageError } from "../image.js";

import type { Source } from "./run.js";

import { crop, extend, flip, flop, rotate, trim } from "./geometry.js";
import { blur, sharpen } from "./offloaded.js";
import { smartCrop } from "./smart-crop.js";
import {
	contrast,
	duotone,
	flatten,
	gamma,
	grayscale,
	invert,
	modulate,
	normalize,
	tint,
} from "./tone.js";
import { errorOf, pixels, randomImage, seeded, streamed } from "./transform.cases.js";

/** Every transform, with options that make it do real work on a 40 × 30 image. */
const OPERATIONS: Array<[string, (source: Source, run?: ImageCodec.RunOptions) => DecodedImage]> = [
	["crop", (source, run) => crop(source, { left: 3, top: 4, width: 30, height: 20, ...run })],
	["extend", (source, run) => extend(source, { top: 2, left: 5, background: "#fff", ...run })],
	["rotate", (source, run) => rotate(source, 90, run)],
	["flip", (source, run) => flip(source, run)],
	["flop", (source, run) => flop(source, run)],
	["trim", (source, run) => trim(source, { threshold: 40, ...run })],
	["smartCrop", (source, run) => smartCrop(source, { aspect: 1, ...run })],
	["blur", (source, run) => blur(source, { sigma: 3, ...run })],
	["sharpen", (source, run) => sharpen(source, run)],
	["grayscale", (source, run) => grayscale(source, run)],
	["modulate", (source, run) => modulate(source, { hue: 90, ...run })],
	["contrast", (source, run) => contrast(source, 1.3, run)],
	["gamma", (source, run) => gamma(source, 1.5, run)],
	["invert", (source, run) => invert(source, run)],
	["tint", (source, run) => tint(source, "#c08040", run)],
	["duotone", (source, run) => duotone(source, "#000", "#fc0", run)],
	["normalize", (source, run) => normalize(source, run)],
	["flatten", (source, run) => flatten(source, "#000", run)],
];

describe.each(OPERATIONS)("%s", (_name, operation) => {
	let source = randomImage(40, 30, 77);

	test("slices its work without changing a pixel", async () => {
		let whole = await pixels(operation(source, { budget: Infinity }));
		let sliced = operation(streamed(source, 5), { budget: 0 });
		let progress = 0;
		sliced.addEventListener("progress", () => progress++);
		expect(await pixels(sliced)).toEqual(whole);
		expect(progress).toBeGreaterThan(0);
	});

	test("fails with aborted at a random moment and releases a streamed source", async () => {
		let next = seeded(source.data[0] as number);
		let whole = await pixels(operation(source));
		let aborted = 0;
		for (let round = 0; round < 6; round++) {
			let controller = new AbortController();
			let input = streamed(source, round);
			let output = operation(input, { signal: controller.signal, budget: 0 });
			let delay = Math.floor(next() * 6);
			let reading = output.image();
			for (let tick = 0; tick < delay; tick++)
				await new Promise((resolve) => setTimeout(resolve, 0));
			controller.abort(new Error("stop"));
			let result = await reading;
			if (isFailure(result)) {
				expect(result.error.code).toBe("aborted");
				let read = await input.image();
				if (isFailure(read)) expect(read.error.code).toBe("aborted");
				aborted++;
			} else {
				expect(result.data).toEqual(whole);
			}
		}
		expect(aborted).toBeGreaterThan(0);
	});

	test("fails at once with a signal aborted before it starts", async () => {
		expect((await errorOf(operation(source, { signal: AbortSignal.abort() })))?.code).toBe(
			"aborted",
		);
	});

	test("passes a failed source's error through", async () => {
		let broken = new DecodedImage("png", undefined, undefined, async () =>
			failure(new ImageError("png", "truncated", "cut short")),
		);
		let error = await errorOf(operation(broken));
		expect(error).toMatchObject({ format: "png", code: "truncated" });
	});

	test("fails on an Image that breaks the contract", async () => {
		let error = await errorOf(operation({ width: 4, height: 4, data: new Uint8ClampedArray(3) }));
		expect(error?.code).toBe("corrupt");
	});

	test("keeps the source's orientation and metadata, ICC profile included", async () => {
		let metadata = {
			exif: new Uint8Array([0x4d, 0x4d, 0, 42]),
			icc: new Uint8Array([1, 2, 3]),
			xmp: new Uint8Array([4]),
		};
		let output = operation(decoded(source, { format: "jpeg", orientation: 6, metadata }));
		let info = await output.info();
		expect(isSuccess(info) && info.data).toMatchObject({ format: "transform", orientation: 6 });
		expect(isSuccess(info) && info.data.metadata).toEqual(metadata);
	});

	test("fails with truncated when the source's rows stop short", async () => {
		let short = new DecodedImage("short", undefined, undefined, async (job) => {
			let image = randomImage(40, 30, 1);
			let resumed = await job.header(
				{ format: "short", width: 40, height: 30, alpha: true },
				image,
			);
			if (isFailure(resumed)) return resumed;
			job.rows(10);
			return failure(new ImageError("short", "truncated", "ten rows"));
		});
		expect((await errorOf(operation(short)))?.code).toBe("truncated");
	});
});
