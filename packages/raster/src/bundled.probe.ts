/**
 * The application `bundled.test.ts` bundles and runs: it renders one card inline and on a
 * thread, three times each once warm, and prints one line of JSON with a checksum of the pixels
 * and the CPU time each render took on the calling thread. It also prints a line when it
 * starts, so a thread importing the whole bundle shows as a second start.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";

import { Canvas } from "./canvas.js";
import { color, TRANSPARENT } from "./color.js";
import { imagePattern, linearGradient, radialGradient } from "./paint.js";
import { Path } from "./path.js";

process.stdout.write("started\n");

/** An opaque 800 × 600 photo of smooth colour and fine stripes. */
function photo(): { width: number; height: number; data: Uint8ClampedArray } {
	let width = 800;
	let height = 600;
	let data = new Uint8ClampedArray(width * height * 4);
	for (let index = 0; index < width * height; index++) {
		let x = index % width;
		data.set([(x * 255) / width, x % 2 === 0 ? 220 : 30, 140, 255], index * 4);
	}
	return { width, height, data };
}

/** A 1200 × 630 card of gradients, a minified photo and rounded shapes. */
function card(image: ReturnType<typeof photo>): Canvas {
	let canvas = new Canvas(1200, 630);
	canvas.fillRect(
		0,
		0,
		1200,
		630,
		linearGradient({
			from: [0, 0],
			to: [1200, 630],
			stops: [
				[0, color("#0b0c10")],
				[1, color("#1d2a44")],
			],
		}),
	);
	for (let index = 0; index < 4; index++) {
		canvas.fillRect(
			0,
			0,
			1200,
			630,
			radialGradient({
				center: [index * 300, 0],
				radius: [700, 500],
				stops: [
					[0, color("#f0a6")],
					[1, TRANSPARENT],
				],
			}),
		);
	}
	canvas.fillPath(
		Path.roundedRect(760, 120, 380, 380, 32),
		imagePattern({ image, transform: [380 / 800, 0, 0, 380 / 600, 760, 120] }),
	);
	return canvas;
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

let image = photo();
let report: Record<string, unknown> = {};
for (let thread of [false, true]) {
	await card(image).render({ thread });
	let cpu: number[] = [];
	for (let run = 0; run < 3; run++) cpu.push(await callerCpu(() => card(image).render({ thread })));
	let rendered = await card(image).render({ thread });
	report[String(thread)] = {
		cpu,
		pixels: isFailure(rendered)
			? 0
			: rendered.data.data.reduce((sum, value) => (sum + value) % 1_000_003, 0),
	};
}
process.stdout.write(`${JSON.stringify(report)}\n`);
process.exit(0);
