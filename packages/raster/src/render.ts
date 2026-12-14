/**
 * Where a render runs: the caller's `thread` option and the recording's estimated cost pick a
 * pool or the calling thread. Inline, the replay yields to the event loop between commands;
 * on a thread, the recording, its images and glyph outlines cross as copies made once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";
import type { Result } from "@sdxc/result";
import type { TaskHandler, ThreadError, Threads } from "@sdxc/threads";

import { createSlicer, ImageError } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";
import { createThreads, Pool } from "@sdxc/threads";

import type { RenderJob } from "./job.js";
import type { Raster } from "./types.js";

import { estimate } from "./estimate.js";
import { replay } from "./job.js";
import taskset from "./tasks.js";

/** The `format` every `ImageError` a render fails with reports. */
const FORMAT = "raster";

/**
 * Renders estimated at fewer nanoseconds stay inline unless the caller asks for a thread: a hop
 * costs 0.1–0.3 ms plus copying the images, a tenth of this or less.
 */
const THREAD_MIN_NS = 2_000_000;

/** The slicer counts nanoseconds of estimated work in place of pixels. */
const NS_PER_MS = 1_000_000;

/** Rows quantised to bytes between checks whether to yield. */
const READ_ROWS = 64;

/** One runner per pool, created on the first render sent to it. */
const RUNNERS = new WeakMap<Pool, Threads>();

/** The state of the handler file a thread imports, shared by every render. */
const HANDLER: {
	loading?: Promise<TaskHandler<typeof taskset.raster.render> | undefined>;
	broken: boolean;
} = { broken: false };

/** The runner on the shared pool, created on the first render that may run on a thread. */
let sharedRunner: Threads | undefined;

/**
 * Renders `job` on a thread when `options.thread` asks for one or, unset, when `cost` makes it
 * worth one, and otherwise here in slices. A thread that cannot load the handler, and every
 * runtime without threads, renders here.
 */
export async function renderJob(
	job: RenderJob,
	cost: number,
	options: Raster.RenderOptions,
): Promise<Result<Image, ImageError>> {
	let { signal, thread } = options;
	if (signal?.aborted) return failure(abortError(signal));
	if (thread === false || (thread === undefined && cost < THREAD_MIN_NS)) {
		return await renderInline(job, signal);
	}
	let runner = await runnerFor(thread instanceof Pool ? thread : undefined);
	if (!runner) return await renderInline(job, signal);
	let { copy, transfer } = detach(job);
	let result = await runner.offload(taskset.raster.render, { args: [copy], transfer, signal });
	if (isFailure(result)) {
		if (result.error.code !== "failed") return failure(fromThreadError(result.error, signal));
		HANDLER.broken = true;
		return await renderInline(job, signal);
	}
	if ("error" in result.data) {
		return failure(new ImageError(FORMAT, "corrupt", result.data.error));
	}
	return success(result.data.image);
}

/**
 * Replays `job` here, yielding to the event loop whenever about 8 ms of estimated work has run,
 * between commands and between bands of rows while quantising.
 */
async function renderInline(
	job: RenderJob,
	signal: AbortSignal | undefined,
): Promise<Result<Image, ImageError>> {
	let slicer = createSlicer(FORMAT, { signal, pixelsPerMs: NS_PER_MS });
	try {
		let steps = replay(job);
		let next = steps.next();
		while (!next.done) {
			if (slicer.due(next.value)) {
				let resumed = await slicer.yield();
				if (isFailure(resumed)) return resumed;
			}
			next = steps.next();
		}
		let surface = next.value;
		let data = new Uint8ClampedArray(surface.width * surface.height * 4);
		let [top, bottom] = surface.drawnRows;
		for (let row = top; row < bottom; row += READ_ROWS) {
			let end = Math.min(bottom, row + READ_ROWS);
			surface.read(data, row, end);
			if (slicer.due(estimate.read((end - row) * surface.width))) {
				let resumed = await slicer.yield();
				if (isFailure(resumed)) return resumed;
			}
		}
		if (signal?.aborted) return failure(abortError(signal));
		return success({ width: surface.width, height: surface.height, data });
	} catch (error) {
		return failure(new ImageError(FORMAT, "corrupt", "The render threw", { cause: error }));
	}
}

/**
 * The runner on `pool` (the shared one when unset) with the handler mapped, or `undefined` when
 * the render runs here: the pool has no threads, the handler shares the caller's file, which a
 * single-file bundle does, or a thread failed to load it.
 */
async function runnerFor(pool: Pool | undefined): Promise<Threads | undefined> {
	if (HANDLER.broken) return undefined;
	let runner = runnerOf(pool);
	if (!runner.pool.threaded) return undefined;
	HANDLER.loading ??= import("./render.task.js").then(
		(module) => (module.default.url === import.meta.url ? undefined : module.default),
		() => undefined,
	);
	let handler = await HANDLER.loading;
	if (!handler) return undefined;
	return runner.map(taskset.raster.render, handler);
}

/** The runner for `pool`, or the shared pool's, created once each. */
function runnerOf(pool: Pool | undefined): Threads {
	if (!pool) {
		sharedRunner ??= createThreads({ tasks: taskset });
		return sharedRunner;
	}
	let runner = RUNNERS.get(pool);
	if (!runner) {
		runner = createThreads({ tasks: taskset, pool });
		RUNNERS.set(pool, runner);
	}
	return runner;
}

/**
 * The job as a thread receives it: every buffer copied out of the canvas and the caller's
 * images, so moving them leaves both intact, and each image copied once however many fills
 * draw it.
 */
function detach(job: RenderJob): { copy: RenderJob; transfer: Transferable[] } {
	let images = job.images.map((image) => ({
		width: image.width,
		height: image.height,
		data: image.data.slice(),
	}));
	let copy: RenderJob = {
		width: job.width,
		height: job.height,
		commands: job.commands.slice(),
		images,
		outlines: job.outlines.slice(),
		glyphs: job.glyphs.slice(),
	};
	let transfer: Transferable[] = [
		copy.commands.buffer,
		copy.outlines.buffer,
		copy.glyphs.buffer,
		...images.map((image) => image.data.buffer),
	];
	return { copy, transfer };
}

/** The failure for an aborted signal, carrying its reason as `cause`. */
function abortError(signal: AbortSignal | undefined): ImageError {
	return new ImageError(FORMAT, "aborted", "The render was aborted", { cause: signal?.reason });
}

/** The `ImageError` for a render the thread ended: aborted, closed or crashed. */
function fromThreadError(error: ThreadError, signal: AbortSignal | undefined): ImageError {
	if (error.code === "aborted") return abortError(signal);
	if (error.code === "closed") {
		return new ImageError(FORMAT, "aborted", "The pool closed before the render finished", {
			cause: error,
		});
	}
	return new ImageError(FORMAT, "corrupt", "The thread rendering the canvas crashed", {
		cause: error,
	});
}
