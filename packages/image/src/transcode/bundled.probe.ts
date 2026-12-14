/**
 * The application `bundled.test.ts` bundles and runs: it transcodes a JPEG photo to a resized
 * WebP and a PNG to a JPEG, inline and on a thread, three times each once warm, and prints one
 * line of JSON with a checksum of each file and the CPU time each run took on the calling thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EncodedImage } from "@sdxc/image";

import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { unwrap } from "@sdxc/result";
import { webp } from "@sdxc/webp";

import type { Image } from "../image.js";

import { transcode } from "./index.js";

process.stdout.write("started\n");

/** A 1200 × 900 picture of noise and gradients, heavy enough to time. */
function picture(): Image {
	let width = 1200;
	let height = 900;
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
 * Milliseconds of CPU time the calling thread spends while `job` runs, its threads' work left
 * out, so the figure holds on a machine busy with other work.
 */
async function callerCpu(job: () => Promise<unknown>): Promise<number> {
	let start = process.threadCpuUsage();
	await job();
	let used = process.threadCpuUsage(start);
	return (used.user + used.system) / 1000;
}

/** A checksum of a file's bytes. */
async function checksum(file: EncodedImage): Promise<number> {
	let bytes = unwrap(await file.bytes());
	return bytes.reduce((sum, value) => (sum * 31 + value) % 1_000_003, bytes.length);
}

let image = picture();
let photo = unwrap(await jpeg.encode(image, { quality: 85, thread: false }).bytes());
let graphic = unwrap(await png.encode(image, { thread: false }).bytes());
let jobs: Record<string, (thread: boolean) => EncodedImage> = {
	"jpeg-webp": (thread) =>
		transcode(photo, {
			from: jpeg,
			to: webp,
			operations: [["resize", { width: 800 }]],
			encode: { quality: 75, effort: 1 },
			thread,
		}),
	"png-jpeg": (thread) => transcode(graphic, { from: png, to: jpeg, thread }),
};
let report: Record<string, Record<string, { cpu: number[]; checksum: number }>> = {};
for (let [name, run] of Object.entries(jobs)) {
	report[name] = {};
	for (let thread of [false, true]) {
		await run(thread).bytes();
		let cpu: number[] = [];
		for (let index = 0; index < 3; index++) cpu.push(await callerCpu(() => run(thread).bytes()));
		let entry = report[name];
		if (entry) entry[String(thread)] = { cpu, checksum: await checksum(run(thread)) };
	}
}
process.stdout.write(`${JSON.stringify(report)}\n`);
