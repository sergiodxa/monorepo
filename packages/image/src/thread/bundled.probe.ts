/**
 * The application `bundled.test.ts` bundles and runs: it resizes, blurs and quantizes one
 * picture inline and on a thread, three times each once warm, and prints one line of JSON with
 * a checksum of each output and the CPU time each run took on the calling thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image } from "../image.js";

import { resize } from "../resize/index.js";
import { blur, quantize } from "../transform/index.js";

process.stdout.write("started\n");

/** A 1600 × 1200 picture of noise and gradients, heavy enough to time. */
function picture(): Image {
	let width = 1600;
	let height = 1200;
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

/** A checksum of an operation's pixels, 0 for a failure. */
async function checksum(output: DecodedImage): Promise<number> {
	let image = await output.image();
	if (isFailure(image)) return 0;
	return image.data.data.reduce((sum, value) => (sum + value) % 1_000_003, 0);
}

let image = picture();
let operations: Record<string, (thread: boolean) => DecodedImage> = {
	resize: (thread) => resize(image, { width: 700, thread }),
	blur: (thread) => blur(image, { sigma: 4, thread }),
	quantize: (thread) => quantize(image, { colors: 64, thread }),
};
let report: Record<string, Record<string, { cpu: number[]; checksum: number }>> = {};
for (let [name, run] of Object.entries(operations)) {
	report[name] = {};
	for (let thread of [false, true]) {
		await run(thread).image();
		let cpu: number[] = [];
		for (let index = 0; index < 3; index++) cpu.push(await callerCpu(() => run(thread).image()));
		let entry = report[name];
		if (entry) entry[String(thread)] = { cpu, checksum: await checksum(run(thread)) };
	}
}
process.stdout.write(`${JSON.stringify(report)}\n`);
