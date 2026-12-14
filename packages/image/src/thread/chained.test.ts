/**
 * Chained calls on threads under load: twice as many concurrent decode → resize → encode
 * pipelines as the pool has threads, with the real codecs, each settle with the pixels the
 * same chain gives inline, since a consumer takes a thread only once its source is producing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { unwrap } from "@sdxc/result";
import { Pool } from "@sdxc/threads";
import { webp } from "@sdxc/webp";
import { afterAll, describe, expect, test } from "vitest";

import type { Image } from "../image.js";

import { resize } from "../resize/index.js";
import { blur } from "../transform/offloaded.js";

/** A pool of its own, so the pipelines fill exactly its threads. */
const POOL = new Pool({ size: 2 });

/** Pipelines started at once: twice the pool's threads. */
const PIPELINES = POOL.size * 2;

afterAll(() => POOL.close());

/** Noise over gradients, the same on every run. */
function picture(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let seed = 0x2545f491;
	for (let index = 0; index < width * height; index++) {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		let x = index % width;
		let y = Math.floor(index / width);
		data.set([(x * 255) / width + ((seed >>> 0) % 40), (y * 255) / height, 120, 255], index * 4);
	}
	return { width, height, data };
}

/** The same `count` pipelines' files, run concurrently. */
async function all(count: number, pipeline: () => Promise<unknown>): Promise<unknown[]> {
	return await Promise.all(Array.from({ length: count }, pipeline));
}

describe("chained calls on a full pool", () => {
	let source = picture(640, 480);

	test("PNG decode → resize → JPEG encode settles at twice the pool size", async () => {
		let file = unwrap(await png.encode(source, { thread: false }).bytes());
		let chain = (thread: Pool | false) =>
			jpeg.encode(resize(png.decode(file, { thread }), { width: 320, thread }), { thread }).bytes();
		let expected = unwrap(await chain(false));
		let files = await all(PIPELINES, async () => unwrap(await chain(POOL)));
		expect(files).toEqual(Array.from({ length: PIPELINES }, () => expected));
	}, 60_000);

	test("JPEG decode → resize → blur → WebP encode settles at twice the pool size", async () => {
		let file = unwrap(await jpeg.encode(source, { thread: false }).bytes());
		let chain = (thread: Pool | false) => {
			let resized = resize(jpeg.decode(file, { thread }), { width: 320, thread });
			let blurred = blur(resized, { sigma: 1.5, thread });
			return webp.encode(blurred, { quality: 75, effort: 1, thread }).bytes();
		};
		let expected = unwrap(await chain(false));
		let files = await all(PIPELINES, async () => unwrap(await chain(POOL)));
		expect(files).toEqual(Array.from({ length: PIPELINES }, () => expected));
	}, 60_000);
});
