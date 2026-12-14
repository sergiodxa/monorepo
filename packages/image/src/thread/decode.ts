/**
 * A codec's decode on a thread. The caller's side reads the header itself, so `info()` and the
 * pause after it behave as inline, then hands the bytes to the thread and copies each batch of
 * rows it sends into the image; the thread runs the codec's own decoder, unsliced.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";
import type { TaskDeclaration } from "@sdxc/threads";

import { isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageInfo } from "../image.js";

import { readAll } from "../byte-stream.js";
import { ImageError } from "../image.js";

import type { Offloader } from "./offloader.js";
import type { DecodeRequest, DecodeTask, FromThread, ToThread } from "./protocol.js";
import type { Sender } from "./session.js";

import { poolOf, wantsThread } from "./offloader.js";
import { deserializeError, serializeError } from "./protocol.js";
import { UNAVAILABLE, runSession, sendFailure } from "./session.js";

/** Milliseconds of decoding a thread batches rows over before sending them, at most. */
const BATCH_MS = 2;

/** A signal that never aborts: a job on a thread is terminated instead. */
const NEVER = new AbortController().signal;

/**
 * Reads a header from a file's first chunks, as they arrive.
 *
 * @template Decoded - The pixels plus the format's own fields
 */
export interface HeaderReader<Decoded extends Image = Image> {
	/**
	 * Takes the next chunk: `"more"` while the header is incomplete, the header once it is read,
	 * or `"inline"` for anything the codec's decoder should report itself (a bad file, a frame
	 * over `maxPixels`).
	 */
	push(chunk: Uint8Array): HeaderReader.Status<Decoded>;
}

/** The types {@link HeaderReader} reports. */
export namespace HeaderReader {
	/**
	 * Where a header read stands; `image()` allocates the full-size image the rows fill, and
	 * `complete()`, where the codec gives one, resolves to the info once its asynchronous parts
	 * (an inflated profile) are read, `info` holding the size until then.
	 *
	 * @template Decoded - The pixels plus the format's own fields
	 */
	export type Status<Decoded extends Image> =
		| { status: "more" }
		| { status: "inline" }
		| { status: "header"; info: ImageInfo; image(): Decoded; complete?(): Promise<ImageInfo> };
}

/**
 * How a codec decodes on a thread.
 *
 * @template Decoded - The pixels plus the format's own fields
 */
export interface ThreadedDecode<Decoded extends Image = Image> {
	format: string;
	/** The codec's decoder: what runs inline, and what its task runs through `serveDecode`. */
	decoder: DecodedImage.Decoder<Decoded>;
	/** A fresh header reader for one decode, refusing frames over `maxPixels`. */
	header(maxPixels: number): HeaderReader<Decoded>;
	/** Decodes of fewer pixels run inline unless the caller asks for a thread. */
	minPixels: number;
	offloader: Offloader<TaskDeclaration<DecodeTask>>;
}

/**
 * The decoder a codec hands `DecodedImage`: inline for `thread: false`, on runtimes without
 * threads and for small images, and otherwise on a thread once the header is read and a reader
 * wants pixels. Rows, events, aborts and errors reach the readers as they do inline.
 *
 * @template Decoded - The pixels plus the format's own fields
 * @example return new DecodedImage("jpeg", input, options, threadedDecoder(JPEG_DECODE));
 */
export function threadedDecoder<Decoded extends Image>(
	spec: ThreadedDecode<Decoded>,
): DecodedImage.Decoder<Decoded> {
	return async (job) => {
		if (job.thread === false) return await spec.decoder(job);
		let pool = poolOf(job.thread);
		if (!pool.threaded) return await spec.decoder(job);
		let reader = job.input.getReader();
		let read = await readHeader(reader, spec.header(job.maxPixels));
		let { header } = read;
		let pixels = header ? header.info.width * header.info.height : 0;
		let runner =
			header && wantsThread(job.thread, pixels, spec.minPixels)
				? await spec.offloader.runner(pool)
				: undefined;
		if (!header || !runner) return await spec.decoder(replayJob(job, read, reader, spec.format));
		let image = header.image();
		let info = header.complete ? await header.complete() : header.info;
		let wanted = await job.header(info, image);
		if (isFailure(wanted)) {
			reader.cancel(wanted.error).catch(() => undefined);
			return wanted;
		}
		let stride = image.width * 4;
		let copies = read.chunks.map((chunk) => chunk.slice());
		let request: DecodeRequest = {
			format: spec.format,
			chunks: copies,
			ended: read.ended,
			maxPixels: job.maxPixels,
		};
		let outcome = await runSession({
			format: spec.format,
			role: "decoder",
			runner,
			declaration: spec.offloader.declaration,
			request,
			transfer: copies.map((chunk) => chunk.buffer),
			signal: job.signal,
			feed: () => undefined,
			output: (message, send) => {
				if (message.type === "pull") return void forward(reader, send);
				if (message.type !== "rows") return;
				image.data.set(message.data, message.y * stride);
				job.rows(message.y + message.rows);
			},
			done: (fields) => Object.assign(image, fields),
			disable: () => spec.offloader.disable(),
		});
		if (outcome !== UNAVAILABLE) {
			if (isFailure(outcome)) reader.cancel(outcome.error).catch(() => undefined);
			return outcome;
		}
		return await spec.decoder(intoImage(replayJob(job, read, reader, spec.format), image));
	};
}

/** What the caller's side read before deciding where the decode runs. */
interface HeaderRead<Decoded extends Image> {
	chunks: Uint8Array[];
	ended: boolean;
	/** Why the input failed, replayed to the decoder that reports it. */
	error?: unknown;
	header?: Extract<HeaderReader.Status<Decoded>, { status: "header" }>;
}

/** Reads chunks until the header is complete, the codec gives up on it, or the input ends. */
async function readHeader<Decoded extends Image>(
	reader: ReadableStreamDefaultReader<Uint8Array>,
	header: HeaderReader<Decoded>,
): Promise<HeaderRead<Decoded>> {
	let read: HeaderRead<Decoded> = { chunks: [], ended: false };
	while (true) {
		let next: Awaited<ReturnType<typeof reader.read>>;
		try {
			next = await reader.read();
		} catch (error) {
			read.error = error;
			return read;
		}
		if (next.done) {
			read.ended = true;
			return read;
		}
		read.chunks.push(next.value);
		let status = header.push(next.value);
		if (status.status === "inline") return read;
		if (status.status === "header") {
			read.header = status;
			return read;
		}
	}
}

/** `job` reading the chunks already read, then the rest of `reader`, or the error it hit. */
function replayJob<Decoded extends Image>(
	job: DecodedImage.Job<Decoded>,
	read: HeaderRead<Decoded>,
	reader: ReadableStreamDefaultReader<Uint8Array>,
	format: string,
): DecodedImage.Job<Decoded> {
	let pending = [...read.chunks];
	let input = new ReadableStream<Uint8Array>(
		{
			async pull(controller) {
				let chunk = pending.shift();
				if (chunk) return controller.enqueue(chunk);
				if (read.error !== undefined) return controller.error(read.error);
				if (read.ended) return controller.close();
				try {
					let next = await reader.read();
					if (next.done) controller.close();
					else controller.enqueue(next.value);
				} catch (error) {
					controller.error(error);
				}
			},
			cancel: (reason) => reader.cancel(reason),
		},
		{ highWaterMark: 0 },
	);
	let whole = read.ended && read.chunks.length === 1 ? read.chunks[0] : undefined;
	return {
		...job,
		input,
		bytes: async () => (whole ? success(whole) : await readAll(input, format, job.signal)),
	};
}

/**
 * `job` with the decoder writing into an image of its own whose rows are copied into `image`,
 * the one the caller's side already reported; used when a thread could not take the decode.
 */
function intoImage<Decoded extends Image>(
	job: DecodedImage.Job<Decoded>,
	image: Decoded,
): DecodedImage.Job<Decoded> {
	let source: Decoded | undefined;
	let copied = 0;
	return {
		...job,
		header: async (_info, decoded) => {
			source = decoded;
			return success(undefined);
		},
		rows: (count) => {
			if (!source) return;
			let rows = Math.min(count, image.height);
			let stride = image.width * 4;
			image.data.set(source.data.subarray(copied * stride, rows * stride), copied * stride);
			copied = Math.max(copied, rows);
			Object.assign(image, fields(source));
			job.rows(rows);
		},
	};
}

/**
 * Sends the job the input's next chunk, copied so the caller keeps its own, or its end or
 * failure; the job asks for each chunk as it needs it, so the input is read no faster than it
 * decodes, as it is inline.
 */
export async function forward(
	reader: ReadableStreamDefaultReader<Uint8Array>,
	send: Sender,
): Promise<void> {
	try {
		let next = await reader.read();
		if (next.done) return send({ type: "end" });
		let copy = next.value.slice();
		send({ type: "chunk", data: copy }, [copy.buffer]);
	} catch (error) {
		sendFailure(send, error);
	}
}

/** An image's own fields beyond its pixels, such as JPEG's orientation. */
function fields(image: Image): Record<string, unknown> {
	let rest: Record<string, unknown> = {};
	for (let [key, value] of Object.entries(image)) {
		if (key !== "width" && key !== "height" && key !== "data") rest[key] = value;
	}
	return rest;
}

/**
 * Runs a codec's decoder on the thread for one job: reads the input from the request and the
 * port, sends rows in batches as they become final, then the outcome. Call it from the codec's
 * task handler; the decoder runs unsliced, since nothing else waits on this thread.
 *
 * @param port - The job's port, the first argument of the task
 * @param request - The second argument of the task
 * @param decoder - The codec's decoder, the same one that runs inline
 * @example export default createTask(import.meta.url, taskset.jpeg.decode, (port, request) => serveDecode(port, request, decodeJPEG));
 */
export async function serveDecode<Decoded extends Image>(
	port: MessagePort,
	request: DecodeRequest,
	decoder: DecodedImage.Decoder<Decoded>,
): Promise<void> {
	let rows = new RowSender<Decoded>(port);
	let input = inputStream(port, request, () => rows.flush());
	let whole = request.ended && request.chunks.length === 1 ? request.chunks[0] : undefined;
	let job: DecodedImage.Job<Decoded> = {
		input,
		bytes: async () => (whole ? success(whole) : await readAll(input, request.format)),
		signal: NEVER,
		budget: Infinity,
		maxPixels: request.maxPixels,
		thread: false,
		header: async (_info, decoded) => {
			rows.image = decoded;
			return success(undefined);
		},
		rows: (count) => rows.rows(count),
	};
	rows.ready();
	rows.finish(request.format, await decoder(job));
}

/**
 * Sends the caller the rows of an image a thread fills, in batches over at most `BATCH_MS` of
 * work, then the outcome, and closes the port.
 *
 * @template Decoded - The pixels plus the format's own fields
 */
export class RowSender<Decoded extends Image = Image> {
	/** The image the rows land in, once its header has been reported. */
	image: Decoded | undefined;
	#port: MessagePort;
	#ready = 0;
	#sent = 0;
	#flushed = performance.now();
	#timer: ReturnType<typeof setTimeout> | undefined;

	/** @param port - The job's port */
	constructor(port: MessagePort) {
		this.#port = port;
	}

	/** Tells the caller the handler runs, so it starts feeding the job. */
	ready(): void {
		this.#send({ type: "ready" });
	}

	/** Records that the top `count` rows are final, sending them once a batch's time is up. */
	rows(count: number): void {
		if (!this.image) return;
		this.#ready = Math.max(this.#ready, Math.min(Math.floor(count), this.image.height));
		if (performance.now() - this.#flushed >= BATCH_MS) this.flush();
		else this.#timer ??= setTimeout(() => this.flush(), 0);
	}

	/**
	 * Sends the final rows not sent yet, copied so the image stays whole, or for the `last`
	 * batch moved out of it.
	 */
	flush(last = false): void {
		clearTimeout(this.#timer);
		this.#timer = undefined;
		let { image } = this;
		if (!image || this.#ready <= this.#sent) return;
		let stride = image.width * 4;
		let from = this.#sent * stride;
		let to = this.#ready * stride;
		let data = last ? image.data.subarray(from, to) : image.data.slice(from, to);
		let message: FromThread = { type: "rows", y: this.#sent, rows: this.#ready - this.#sent, data };
		this.#send(message, [data.buffer]);
		this.#sent = this.#ready;
		this.#flushed = performance.now();
	}

	/** Sends the last rows and the outcome, or the failure, and closes the port. */
	finish(format: string, result: Result<void, ImageError>): void {
		let { image } = this;
		if (isFailure(result)) this.#send({ type: "error", error: serializeError(result.error) });
		else if (!image) {
			let missing = new ImageError(format, "corrupt", "The decoder finished without a header");
			this.#send({ type: "error", error: serializeError(missing) });
		} else {
			this.#ready = image.height;
			this.flush(true);
			this.#send({ type: "done", fields: fields(image) });
		}
		this.#port.close();
	}

	/** Posts to the caller, moving `transfer`. */
	#send(message: FromThread, transfer: Transferable[] = []): void {
		this.#port.postMessage(message, transfer);
	}
}

/**
 * The job's input: the request's chunks, then each chunk it asks the caller for as the decoder
 * reads, ending or failing as the caller's own input did. `waiting` runs before each request,
 * so rows decoded so far reach the caller while the decode waits for bytes.
 */
export function inputStream(
	port: MessagePort,
	request: Pick<DecodeRequest, "chunks" | "ended">,
	waiting: () => void,
): ReadableStream<Uint8Array> {
	let pending = [...request.chunks];
	let arrived: (() => void) | undefined;
	return new ReadableStream<Uint8Array>(
		{
			start(controller) {
				port.onmessage = (event: MessageEvent<ToThread>) => {
					let message = event.data;
					if (message.type === "chunk") controller.enqueue(message.data);
					else if (message.type === "end") controller.close();
					else if (message.type === "fail") controller.error(deserializeError(message.error));
					arrived?.();
				};
			},
			pull(controller) {
				let chunk = pending.shift();
				if (chunk) return controller.enqueue(chunk);
				if (request.ended) return controller.close();
				waiting();
				port.postMessage({ type: "pull" } satisfies FromThread);
				return new Promise<void>((resolve) => {
					arrived = resolve;
				});
			},
		},
		{ highWaterMark: 0 },
	);
}
