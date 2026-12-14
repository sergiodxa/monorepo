/**
 * Image operations on a thread compared with the same operations inline, observed once and
 * reported as plain data, so Node, the Bun probe and Chromium run the same scenarios: equal
 * pixels from pixels in memory and from a decode, a decode's errors, an abort and many at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { failure, isFailure, success } from "@sdxc/result";

import type { Image, ImageCodec, ImageInfo } from "../image.js";

import { DecodedImage } from "../decoded-image.js";
import { ImageError } from "../image.js";
import { resize } from "../resize/index.js";
import { blur, quantize, sharpen } from "../transform/offloaded.js";

/** What the scenarios saw; every `same` is true when threaded matched inline. */
export interface Observations {
	operations: Array<{ name: string; source: string; same: boolean; info: boolean }>;
	failed: { code: string | undefined; same: boolean };
	aborted: { code: string | undefined; ms: number };
	concurrent: { jobs: number; same: number };
}

/** One operation over a source, with the run options it is called with. */
type Run = (source: Image | DecodedImage, options: ImageCodec.RunOptions) => DecodedImage;

/** The operations that go to a thread, by name. */
const RUNS: Record<string, Run> = {
	resize: (source, options) => resize(source, { width: 333, filter: "lanczos3", ...options }),
	blur: (source, options) => blur(source, { sigma: 3, ...options }),
	sharpen: (source, options) => sharpen(source, { sigma: 1, amount: 0.8, ...options }),
	quantize: (source, options) => quantize(source, { colors: 48, ...options }),
};

/** Noise over gradients with a translucent band, `width` × `height`, the same on every runtime. */
function picture(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let seed = 0x2545f491;
	for (let index = 0; index < width * height; index++) {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		let x = index % width;
		let y = Math.floor(index / width);
		let alpha = y < 40 ? 128 : 255;
		data.set([(x * 255) / width + ((seed >>> 0) % 40), (y * 255) / height, 120, alpha], index * 4);
	}
	return { width, height, data };
}

/**
 * A decode of `image` that reports its rows 16 at a time across turns of the event loop, as a
 * streaming codec does, failing as corrupt at row `failAt` when given.
 */
function streaming(image: Image, failAt?: number): DecodedImage {
	let { width, height } = image;
	let info: ImageInfo = { format: "rgba", width, height, alpha: true };
	return new DecodedImage("rgba", undefined, undefined, async (job) => {
		let target: Image = { width, height, data: new Uint8ClampedArray(image.data.length) };
		let resumed = await job.header(info, target);
		if (isFailure(resumed)) return resumed;
		for (let y = 0; y < height; y += 16) {
			if (failAt !== undefined && y >= failAt) {
				return failure(new ImageError("rgba", "corrupt", `Row ${y} is damaged`));
			}
			let end = Math.min(height, y + 16);
			target.data.set(image.data.subarray(y * width * 4, end * width * 4), y * width * 4);
			job.rows(end);
			await new Promise((resolve) => setTimeout(resolve, 0));
		}
		return success(undefined);
	});
}

/** The pixels an operation made, or none for a failure. */
async function pixels(result: DecodedImage): Promise<Uint8ClampedArray> {
	let image = await result.image();
	return isFailure(image) ? new Uint8ClampedArray(0) : image.data.data;
}

/** Whether two arrays hold the same bytes, and any at all. */
function equal(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
	if (a.length !== b.length || a.length === 0) return false;
	for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return false;
	return true;
}

/** Runs every scenario on the current runtime. */
export async function observe(): Promise<Observations> {
	let image = picture(640, 400);
	let operations: Observations["operations"] = [];
	for (let [name, run] of Object.entries(RUNS)) {
		for (let source of ["image", "decode"]) {
			let make = () => (source === "image" ? image : streaming(image));
			let inline = run(make(), { thread: false });
			let threaded = run(make(), { thread: true });
			let [here, there] = await Promise.all([inline.info(), threaded.info()]);
			let info =
				!isFailure(here) &&
				!isFailure(there) &&
				equal(
					new TextEncoder().encode(JSON.stringify(here.data)),
					new TextEncoder().encode(JSON.stringify(there.data)),
				);
			operations.push({
				name,
				source,
				info,
				same: equal(await pixels(inline), await pixels(threaded)),
			});
		}
	}
	let broken = await RUNS.blur?.(streaming(image, 200), { thread: true }).image();
	let reference = await RUNS.blur?.(streaming(image, 200), { thread: false }).image();
	let failed = {
		code: broken && isFailure(broken) ? broken.error.code : undefined,
		same:
			!!broken &&
			!!reference &&
			isFailure(broken) &&
			isFailure(reference) &&
			broken.error.message === reference.error.message,
	};
	let controller = new AbortController();
	let pending = quantize(picture(1600, 1200), { signal: controller.signal, thread: true }).image();
	await new Promise((resolve) => setTimeout(resolve, 20));
	let started = performance.now();
	controller.abort(new Error("Not needed"));
	let stopped = await pending;
	let ms = performance.now() - started;
	let expected = await pixels(blur(image, { sigma: 3, thread: false }));
	let jobs = await Promise.all(
		Array.from({ length: 12 }, () => pixels(blur(image, { sigma: 3, thread: true }))),
	);
	return {
		operations,
		failed,
		aborted: { code: isFailure(stopped) ? stopped.error.code : undefined, ms },
		concurrent: { jobs: jobs.length, same: jobs.filter((job) => equal(job, expected)).length },
	};
}
