/**
 * What every analysis shares: the same answer for pixels in memory and for a decode read band
 * by band, the `"aborted"` failure at any point a signal aborts, and failures instead of throws
 * for an invalid image or a decode that breaks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image, ImageCodec } from "../image.js";

import { DecodedImage } from "../decoded-image.js";
import { ImageError } from "../image.js";

import { random, scene, streamed } from "./images.cases.js";

import * as analyze from "./index.js";

/** One analysis under a common signature. */
type Analysis = (
	source: Image | DecodedImage,
	options?: ImageCodec.RunOptions,
) => Promise<Result<unknown, ImageError>>;

const ANALYSES: Array<[string, Analysis]> = [
	["averageColor", analyze.averageColor],
	["histogram", analyze.histogram],
	["isOpaque", analyze.isOpaque],
	["palette", analyze.palette],
	["dominantColor", analyze.dominantColor],
	["blurhash", analyze.blurhash],
	["thumbhash", analyze.thumbhash],
	["perceptualHash", analyze.perceptualHash],
];

/** Resolves after `turns` turns of the event loop. */
async function turns(count: number): Promise<void> {
	for (let turn = 0; turn < count; turn++) {
		await new Promise((resolve) => setImmediate(resolve));
	}
}

describe.each(ANALYSES)("%s", (_name, run) => {
	let image = scene(160, 120, 11, true);

	test("answers the same for pixels in memory and a streamed decode", async () => {
		let whole = unwrap(await run(image));
		expect(unwrap(await run(streamed(image, 5)))).toEqual(whole);
		expect(unwrap(await run(image, { budget: 0 }))).toEqual(whole);
	});

	test("fails with aborted for an already-aborted signal", async () => {
		let result = await run(image, { signal: AbortSignal.abort() });
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});

	test("either finishes with the same answer or fails with aborted, wherever it aborts", async () => {
		let opaque = scene(160, 120, 12);
		let expected = unwrap(await run(opaque));
		let next = random(7);
		let aborted = 0;
		for (let attempt = 0; attempt < 12; attempt++) {
			let controller = new AbortController();
			let source = attempt % 2 === 0 ? opaque : streamed(opaque, 3);
			let running = run(source, { signal: controller.signal, budget: 0 });
			await turns(Math.floor(next() * 40));
			controller.abort(new Error("stop"));
			let result = await running;
			if (isSuccess(result)) expect(result.data).toEqual(expected);
			else {
				aborted++;
				expect(result.error.code).toBe("aborted");
				expect(result.error.cause).toEqual(new Error("stop"));
			}
		}
		expect(aborted).toBeGreaterThan(0);
	});

	test("fails with corrupt for an image that breaks the contract", async () => {
		let broken = { width: 4, height: 4, data: new Uint8ClampedArray(10) };
		let result = await run(broken);
		expect(isFailure(result) && result.error.code).toBe("corrupt");
		let zero = await run({ width: 0, height: 4, data: new Uint8ClampedArray(0) });
		expect(isFailure(zero) && zero.error.message).toContain("width");
	});

	test("fails with the decode's own error", async () => {
		let error = new ImageError("toy", "truncated", "The file ends early");
		let broken = new DecodedImage("toy", undefined, undefined, async () => failure(error));
		let result = await run(broken);
		expect(isFailure(result) && result.error).toBe(error);
	});
});

test("aborting an analysis cancels the decode it reads", async () => {
	let controller = new AbortController();
	let source = streamed(scene(100, 400, 1), 2);
	let running = analyze.averageColor(source, { signal: controller.signal });
	await turns(3);
	controller.abort();
	let result = await running;
	expect(isFailure(result) && result.error.code).toBe("aborted");
	let image = await source.image();
	expect(isFailure(image) && image.error.code).toBe("aborted");
});
