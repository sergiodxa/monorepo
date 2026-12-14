/**
 * The application `bundled.test.ts` bundles and runs: it writes a poster of a large PNG and a
 * lossy WebP with its image work on a thread and inline, warm, and prints the files' checksums
 * and the calling thread's CPU time for each, as one line of JSON. It also
 * prints a line when it starts, so a thread that imported the whole bundle shows as a second.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { encode as encodePNG } from "@sdxc/png/encode";
import { isFailure, unwrap } from "@sdxc/result";
import { encode as encodeWebP } from "@sdxc/webp/encode";

import { PDF } from "./pdf.js";
import { picture } from "./threaded.cases.js";

process.stdout.write("started\n");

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

let large = picture(2400, 1600, true);
let png = unwrap(await encodePNG(large, { thread: false }).bytes());
let webp = unwrap(await encodeWebP(picture(1600, 1200, true), { thread: false }).bytes());

/** A poster drawing both images, written with its image work where `thread` says. */
async function poster(thread: boolean): Promise<Uint8Array> {
	let pdf = new PDF({ size: [1190, 1684], thread });
	for (let [index, file] of [png, webp].entries()) {
		let image = await pdf.image(file, { maxDpi: index === 1 ? 150 : undefined });
		if (isFailure(image)) return new Uint8Array(0);
		pdf.page().image(image.data, { x: 40, y: 40, width: 1100 - index * 600 });
	}
	return await pdf.bytes();
}

let report: Record<string, unknown> = {};
for (let thread of [false, true]) {
	await poster(thread);
	let cpu: number[] = [];
	for (let run = 0; run < 3; run++) cpu.push(await callerCpu(() => poster(thread)));
	let file = await poster(thread);
	report[String(thread)] = {
		cpu,
		length: file.length,
		sum: file.reduce((sum, value) => (sum * 31 + value) % 1_000_003, 0),
	};
}
process.stdout.write(`${JSON.stringify(report)}\n`);
