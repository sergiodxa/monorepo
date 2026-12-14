/**
 * The application `bundled.test.ts` bundles and runs: it decodes and encodes one picture on a
 * thread and inline, warm, and prints whether they match and how much of each job's wall time
 * the calling thread spent busy, as one line of JSON. It also prints a line when it starts, so a
 * thread that imported the whole bundle would show up as a second start.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";

import { decode } from "./decode.js";
import { encode } from "./encode.js";

process.stdout.write("started\n");

/** A 2400 × 1600 picture of noise and panels, heavy enough to time. */
function picture(): { width: number; height: number; data: Uint8ClampedArray } {
	let width = 2400;
	let height = 1600;
	let data = new Uint8ClampedArray(width * height * 4);
	let seed = 0x2545f491;
	for (let index = 0; index < width * height; index++) {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		let x = index % width;
		data.set([(x * 255) / width + ((seed >>> 0) % 32), (seed >>> 8) & 127, 140, 255], index * 4);
	}
	return { width, height, data };
}

/**
 * The share of `job`'s wall time the calling thread was busy, from how late a 1 ms interval
 * fires: a thread doing the work itself is busy almost throughout.
 */
async function busy<T>(job: () => Promise<T>): Promise<{ share: number; value: T }> {
	let late = 0;
	let last = performance.now();
	let interval = setInterval(() => {
		let now = performance.now();
		late += Math.max(0, now - last - 1);
		last = now;
	}, 1);
	let started = performance.now();
	let value = await job();
	let wall = performance.now() - started;
	clearInterval(interval);
	return { share: late / wall, value };
}

let image = picture();
let file = await encode(image, { effort: 0, thread: false }).bytes();
let bytes = isFailure(file) ? new Uint8Array(0) : file.data;
let report: Record<string, unknown> = {};
for (let thread of [false, true]) {
	await decode(bytes, { thread }).image();
	await encode(image, { effort: 0, thread }).bytes();
	let decoded = await busy(() => decode(bytes, { thread }).image());
	let encoded = await busy(() => encode(image, { effort: 0, thread }).bytes());
	report[String(thread)] = {
		decodeBusy: decoded.share,
		encodeBusy: encoded.share,
		pixels: isFailure(decoded.value)
			? 0
			: decoded.value.data.data.reduce((sum, value) => (sum + value) % 1_000_003, 0),
		bytes: isFailure(encoded.value) ? 0 : encoded.value.data.length,
	};
}
process.stdout.write(`${JSON.stringify(report)}\n`);
