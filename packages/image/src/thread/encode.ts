/**
 * A codec's encode on a thread. The caller's side reads the source's bands as they arrive and
 * sends each one, copied, to the thread, which runs the codec's own encoder unsliced and sends
 * the file's chunks back for the `EncodedImage` to keep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";
import type { TaskDeclaration } from "@sdxc/threads";

import { failure, isFailure, success } from "@sdxc/result";

import type { EncodedImage } from "../encoded-image.js";
import type { Image, ImageBand } from "../image.js";

import { abortError } from "../abort.js";
import { ImageError } from "../image.js";

import type { Offloader } from "./offloader.js";
import type { EncodeRequest, EncodeTask, FromThread, ToThread } from "./protocol.js";
import type { Sender } from "./session.js";

import { poolOf, wantsThread } from "./offloader.js";
import { deserializeError, serializeError } from "./protocol.js";
import { UNAVAILABLE, runSession, sendFailure } from "./session.js";

/** The run options every codec takes, which stay on the caller's side. */
const RUN_OPTIONS = new Set(["signal", "budget", "maxPixels", "thread"]);

/** A signal that never aborts: a job on a thread is terminated instead. */
const NEVER = new AbortController().signal;

/** How a codec encodes on a thread. */
export interface ThreadedEncode {
	format: string;
	/** The codec's encoder as it runs inline. */
	encoder: EncodedImage.Encoder;
	/**
	 * The caller's options; the codec's own are sent to the thread, where `serveEncode` passes
	 * them to its encoder, and the run options stay here.
	 */
	options: object;
	/** Encodes of fewer pixels run inline unless the caller asks for a thread. */
	minPixels: number;
	offloader: Offloader<TaskDeclaration<EncodeTask>>;
	/** Whether the source is pixels in memory, which the task reads from `request.whole`. */
	whole?: boolean;
}

/**
 * The encoder a codec hands `EncodedImage`: inline for `thread: false`, on runtimes without
 * threads and for small images, and otherwise on a thread, fed the source's rows as they decode.
 *
 * @example return new EncodedImage(FORMAT, input, options, threadedEncoder({ ... }));
 */
export function threadedEncoder(spec: ThreadedEncode): EncodedImage.Encoder {
	return async (job) => {
		if (job.thread === false) return await spec.encoder(job);
		let pool = poolOf(job.thread);
		if (!pool.threaded) return await spec.encoder(job);
		let info = await job.info();
		if (isFailure(info)) return await spec.encoder(job);
		let pixels = info.data.width * info.data.height;
		if (!wantsThread(job.thread, pixels, spec.minPixels)) return await spec.encoder(job);
		let runner = await spec.offloader.runner(pool);
		if (!runner) return await spec.encoder(job);
		let bands = await producing(job.bands().getReader(), job.signal);
		if (!bands) return failure(abortError(spec.format, job.signal));
		let request: EncodeRequest = {
			format: spec.format,
			info: info.data,
			whole: spec.whole ?? false,
			options: codecOptions(spec.options),
		};
		let outcome = await runSession({
			format: spec.format,
			role: "encoder",
			runner,
			declaration: spec.offloader.declaration,
			request,
			transfer: [],
			signal: job.signal,
			feed: (send) => void pump(bands, send),
			output: (message) => {
				if (message.type === "chunk") job.write(message.data);
			},
			done: () => undefined,
			disable: () => spec.offloader.disable(),
		});
		if (outcome !== UNAVAILABLE) return outcome;
		bands.cancel().catch(() => undefined);
		return await spec.encoder(job);
	};
}

/** The caller's options without the run options, which cannot or need not cross. */
export function codecOptions(options: object): Record<string, unknown> {
	let codec: Record<string, unknown> = {};
	for (let [key, value] of Object.entries(options)) {
		if (!RUN_OPTIONS.has(key) && value !== undefined) codec[key] = value;
	}
	return codec;
}

/** What `pump` reads: a source's bands, from the first one on. */
export interface BandReader {
	read(): Promise<{ done: false; value: ImageBand } | { done: true; value?: undefined }>;
	cancel(reason?: unknown): Promise<void>;
}

/**
 * `reader` once its first band, end or failure has arrived, replaying it to the next read; a
 * job waits here before it takes a thread, so every job holding a thread has a source already
 * producing on a thread or inline, and concurrent chains never fill the pool with jobs waiting
 * on sources queued behind them. Resolves `undefined` once `signal` aborts first.
 */
export async function producing(
	reader: ReadableStreamDefaultReader<ImageBand>,
	signal: AbortSignal,
): Promise<BandReader | undefined> {
	let first = reader.read().then(
		(result) => ({ result }),
		(error: unknown) => ({ error }),
	);
	let onAbort: () => void = () => undefined;
	let aborted = new Promise<undefined>((resolve) => {
		onAbort = () => resolve(undefined);
		if (signal.aborted) onAbort();
		signal.addEventListener("abort", onAbort, { once: true });
	});
	let arrived = await Promise.race([first, aborted]);
	signal.removeEventListener("abort", onAbort);
	if (!arrived) {
		reader.cancel(signal.reason).catch(() => undefined);
		return undefined;
	}
	let held: typeof arrived | undefined = arrived;
	return {
		read: async () => {
			let next = held;
			held = undefined;
			if (!next) return await reader.read();
			if ("error" in next) throw next.error;
			return next.result;
		},
		cancel: (reason) => reader.cancel(reason),
	};
}

/** Sends the source's bands to the job as they decode, each copied out of the source's buffer. */
export async function pump(reader: BandReader, send: Sender): Promise<void> {
	try {
		while (true) {
			let next = await reader.read();
			if (next.done) return send({ type: "end" });
			let { y, height } = next.value;
			let data = next.value.data.slice();
			send({ type: "band", y, height, data }, [data.buffer]);
		}
	} catch (error) {
		sendFailure(send, error);
	}
}

/**
 * Runs a codec's encoder on the thread for one job: the source arrives as bands on the port,
 * the file goes back in chunks, then the outcome. Call it from the codec's task handler; the
 * encoder runs unsliced, since nothing else waits on this thread.
 *
 * @param port - The job's port, the first argument of the task
 * @param request - The second argument of the task
 * @param encoder - Runs the codec's encoder with its options and the request
 * @example export default createTask(import.meta.url, taskset.jpeg.encode, (port, request) => serveEncode(port, request, (job, options) => encodeJPEG(job, options)));
 */
export async function serveEncode(
	port: MessagePort,
	request: EncodeRequest,
	encoder: (
		job: EncodedImage.Job,
		options: Record<string, unknown>,
		request: EncodeRequest,
	) => Promise<Result<void, ImageError>>,
): Promise<void> {
	let source = new BandSource(request);
	port.onmessage = (event: MessageEvent<ToThread>) => source.receive(event.data);
	let send = (message: FromThread, transfer: Transferable[] = []) =>
		port.postMessage(message, transfer);
	let job: EncodedImage.Job = {
		info: async () => success(request.info),
		bands: () => source.bands(),
		image: () => source.image(),
		write: (chunk) => {
			if (chunk.length === 0) return;
			let data = chunk.slice();
			send({ type: "chunk", data }, [data.buffer]);
		},
		signal: NEVER,
		budget: Infinity,
		thread: false,
	};
	send({ type: "ready" });
	let result = await encoder(job, request.options, request);
	if (isFailure(result)) send({ type: "error", error: serializeError(result.error) });
	else send({ type: "done", fields: {} });
	port.close();
}

/** The source's bands as they arrive on the thread, replayed to every reader. */
export class BandSource {
	#bands: ImageBand[] = [];
	#ended = false;
	#error: Error | undefined;
	#waiters: Array<() => void> = [];
	#request: Pick<EncodeRequest, "format" | "info">;

	/** @param request - The job's request, whose header sizes the image */
	constructor(request: Pick<EncodeRequest, "format" | "info">) {
		this.#request = request;
	}

	/** Records a band, the end of the source, or why it failed. */
	receive(message: ToThread): void {
		let { width } = this.#request.info;
		if (message.type === "band") {
			this.#bands.push({ y: message.y, width, height: message.height, data: message.data });
		} else if (message.type === "end") this.#ended = true;
		else if (message.type === "fail") this.#error = deserializeError(message.error);
		else return;
		let waiters = this.#waiters;
		this.#waiters = [];
		for (let wake of waiters) wake();
	}

	/** The bands from the top, as they arrive. */
	bands(): ReadableStream<ImageBand> {
		let index = 0;
		return new ReadableStream<ImageBand>(
			{
				pull: async (controller) => {
					while (true) {
						let band = this.#bands[index];
						if (band) {
							index += 1;
							return controller.enqueue(band);
						}
						if (this.#error) return controller.error(this.#error);
						if (this.#ended) return controller.close();
						await this.#next();
					}
				},
			},
			{ highWaterMark: 0 },
		);
	}

	/** Every pixel, once the last band has arrived; a lone band is the image itself. */
	async image(): Promise<Result<Image, ImageError>> {
		while (!this.#ended && !this.#error) await this.#next();
		let { format, info } = this.#request;
		if (this.#error) {
			if (this.#error instanceof ImageError) return failure(this.#error);
			return failure(
				new ImageError(format, "corrupt", "The source failed", { cause: this.#error }),
			);
		}
		let { width, height } = info;
		let [first] = this.#bands;
		if (this.#bands.length === 1 && first && first.y === 0 && first.height === height) {
			return success({ width, height, data: first.data });
		}
		let data = new Uint8ClampedArray(width * height * 4);
		for (let band of this.#bands) data.set(band.data, band.y * width * 4);
		return success({ width, height, data });
	}

	/** Resolves on the next band, the end or a failure. */
	#next(): Promise<void> {
		return new Promise((resolve) => this.#waiters.push(resolve));
	}
}
