/**
 * Encodes inline at every effort while a ticker shares the event loop, to show an encode hands
 * the loop back within a few budgets even through its whole-image passes, which is all a
 * runtime without threads, such as Cloudflare Workers, ever runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { WebP } from "./webp.js";

import { encode } from "./encode.js";

/** The slice budget every encode runs with, in milliseconds. */
const BUDGET = 8;

/** The most work between turns of the loop, generous enough for a slow CI machine. */
const LIMIT = BUDGET * 4;

/**
 * Value noise with hard-edged panels, `width` × `height`, whose repeated colors build long
 * match chains; with `alpha`, the panels are translucent.
 */
function picture(width: number, height: number, alpha = false): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let seed = 0x2545f491;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			seed ^= seed << 13;
			seed ^= seed >>> 17;
			seed ^= seed << 5;
			let grain = (seed >>> 0) % 24;
			let panel = (Math.floor(x / 80) + Math.floor(y / 60)) % 2 === 0;
			let at = (y * width + x) * 4;
			data[at] = (panel ? 200 : (x * 255) / width) + grain;
			data[at + 1] = (y * 255) / height;
			data[at + 2] = panel ? 40 : 160 + grain;
			data[at + 3] = alpha && panel ? 128 : 255;
		}
	}
	return { width, height, data };
}

/**
 * The most CPU time, in milliseconds, this thread spends between turns of a ticker queued as
 * the slicer queues its own yields, while `image` encodes inline with `options`. CPU time
 * leaves out the moments a loaded machine runs other processes.
 */
async function longestBlock(image: Image, options: WebP.EncodeOptions): Promise<number> {
	let longest = 0;
	let last = process.threadCpuUsage();
	let running = true;

	/** Records the CPU time since the previous turn and queues the next one. */
	let tick = () => {
		let spent = process.threadCpuUsage(last);
		longest = Math.max(longest, (spent.user + spent.system) / 1000);
		last = process.threadCpuUsage();
		if (running) setImmediate(tick);
	};

	setImmediate(tick);
	unwrap(await encode(image, { ...options, thread: false, budget: BUDGET }).bytes());
	running = false;
	return longest;
}

describe("webp inline encode", () => {
	let opaque = picture(640, 480);
	let translucent = picture(640, 480, true);
	let cases: Array<[string, Image, WebP.EncodeOptions]> = [
		...[0, 2, 4, 6].map((effort): [string, Image, WebP.EncodeOptions] => [
			`lossless at effort ${effort}`,
			opaque,
			{ lossless: true, effort },
		]),
		...[0, 4, 6].map((effort): [string, Image, WebP.EncodeOptions] => [
			`lossy at effort ${effort}`,
			opaque,
			{ effort },
		]),
		["lossy with alpha at effort 4", translucent, { effort: 4 }],
	];

	test.each(cases)("%s hands the loop back within a few budgets", async (_, image, options) => {
		let block = await longestBlock(image, options);
		if (block >= LIMIT) block = Math.min(block, await longestBlock(image, options));
		expect(block).toBeLessThan(LIMIT);
	});
});
