/**
 * The application `bundled.test.ts` bundles and runs: it decodes and encodes one picture inline
 * and on a thread, three times each once warm, and prints one line of JSON with what they made
 * and the CPU time each job took on the calling thread. It also prints a line when it starts,
 * so a thread importing the whole bundle shows as a second start.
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
 * Milliseconds of CPU time the calling thread spends while `job` runs, its threads' work left
 * out, so the figure holds on a machine busy with other work.
 */
async function callerCpu(job: () => Promise<unknown>): Promise<number> {
	let start = process.threadCpuUsage();
	await job();
	let used = process.threadCpuUsage(start);
	return (used.user + used.system) / 1000;
}

let image = picture();
let file = await encode(image, { effort: 0, thread: false }).bytes();
let bytes = isFailure(file) ? new Uint8Array(0) : file.data;
let report: Record<string, unknown> = {};
for (let thread of [false, true]) {
	await decode(bytes, { thread }).image();
	await encode(image, { effort: 0, thread }).bytes();
	let decodeCpu: number[] = [];
	let encodeCpu: number[] = [];
	for (let run = 0; run < 3; run++) {
		decodeCpu.push(await callerCpu(() => decode(bytes, { thread }).image()));
		encodeCpu.push(await callerCpu(() => encode(image, { effort: 0, thread }).bytes()));
	}
	let decoded = await decode(bytes, { thread }).image();
	let encoded = await encode(image, { effort: 0, thread }).bytes();
	report[String(thread)] = {
		decodeCpu,
		encodeCpu,
		pixels: isFailure(decoded)
			? 0
			: decoded.data.data.reduce((sum, value) => (sum + value) % 1_000_003, 0),
		bytes: isFailure(encoded) ? 0 : encoded.data.length,
	};
}
process.stdout.write(`${JSON.stringify(report)}\n`);
