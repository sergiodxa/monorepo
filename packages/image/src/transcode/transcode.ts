/**
 * `transcode`: a decode, the operations after it and an encode as one call. On a thread the
 * whole chain runs in one job, so only compressed bytes cross; inline it is the chained calls
 * themselves. Either way the file is byte for byte what the chained calls write.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";
import type { TaskDeclaration } from "@sdxc/threads";

import { failure, isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageCodec, ImageInfo } from "../image.js";
import type { AnyImageCodec, Images } from "../images.js";
import type { TranscodeRequest, TranscodeTask } from "../thread/protocol.js";

import { toByteSource } from "../byte-stream.js";
import { EncodedImage, NO_SOURCE } from "../encoded-image.js";
import { ImageError } from "../image.js";
import taskset from "../tasks.js";
import { forward } from "../thread/decode.js";
import { Offloader, poolOf } from "../thread/offloader.js";
import { UNAVAILABLE, runSession } from "../thread/session.js";

import type { Operation, StepOptions } from "./operations.js";

import { applyOperations, FORMAT, largestPixels } from "./operations.js";

/**
 * Pixels from which a transcode goes to a thread unless the caller says otherwise: only the
 * compressed file crosses, so the fixed 0.1–0.3 ms hop is a tenth of a 256 × 256 decode and
 * encode.
 */
const THREAD_MIN_PIXELS = 65_536;

/** Bytes every codec's `sniff` may read, so a stream is read this far before choosing a codec. */
const SNIFF_BYTES = 32;

/** The most bytes read on the calling thread looking for a header before giving up on it. */
const HEADER_BYTES = 1 << 20;

/** The transcode task and the file that handles it on a thread. */
const OFFLOADER = new Offloader(
	taskset.image.transcode,
	() => import("./transcode.task.js"),
	import.meta.url,
);

/**
 * What a transcode takes: the codecs at each end, the steps between, and how it runs.
 *
 * @template EncodeOptions - The target format's own encoder options
 */
export interface TranscodeOptions<EncodeOptions = never> extends ImageCodec.RunOptions {
	/** The input's codec, or a registry that picks one by the input's first bytes. */
	from: AnyImageCodec | Images;
	/** The output's codec, which must encode. */
	to: ImageCodec<EncodeOptions, Image>;
	/** The target codec's own options, as its `encode` takes them. */
	encode?: NoInfer<EncodeOptions>;
	/** The operations between the decode and the encode, in order. */
	operations?: ReadonlyArray<Operation>;
}

/**
 * Decodes `input`, applies `operations` and encodes the result, byte for byte as the chained
 * calls would. Unset, `thread` sends a source of 65 536 pixels or more to a thread, where the
 * whole chain runs in one job; never throws, failing the readers with the step's `ImageError`.
 *
 * @param input - A file, or a stream of its bytes, read no faster than it decodes
 * @param options - The codecs, `encode` options, `operations`, and the run options for every step
 * @returns The readers: `bytes()`, `stream()` and `blob()`, typed with the target's MIME type
 * @example let file = transcode(request.body, { from: jpeg, to: webp, operations: [["orient"], ["resize", { width: 1600 }]] });
 * @example let png = await transcode(bytes, { from: images, to: png, encode: { metadata: "keep" } }).bytes();
 */
export function transcode<EncodeOptions = never>(
	input: DecodedImage.Input,
	options: TranscodeOptions<EncodeOptions>,
): EncodedImage {
	return new EncodedImage(options.to, NO_SOURCE as unknown as Image, options, (job) =>
		run(input, options as TranscodeOptions<unknown>, job),
	);
}

/** One transcode for its `EncodedImage`: inline, or on a thread once the input's header is read. */
async function run(
	input: DecodedImage.Input,
	options: TranscodeOptions<unknown>,
	job: EncodedImage.Job,
): Promise<Result<void, ImageError>> {
	let steps: StepOptions = {
		signal: job.signal,
		budget: job.budget,
		maxPixels: options.maxPixels,
		thread: job.thread,
	};
	let source = toByteSource(input);
	let pool = poolOf(job.thread);
	if (job.thread === false || !pool.threaded) return await inline(source, options, steps, job);
	let head = await readHead(source, options, job);
	let replayed = replay(head);
	let codec = head.codec;
	if (!codec || (job.thread === undefined && !head.info)) {
		return await inline(replayed, options, steps, job);
	}
	if (head.info && job.thread === undefined) {
		let pixels = largestPixels(head.info, options.operations ?? []);
		if (pixels < THREAD_MIN_PIXELS) {
			return await inline(replayed, options, { ...steps, thread: false }, job);
		}
	}
	let urls = await moduleURLs(codec, options.to);
	let runner = urls ? await OFFLOADER.runner(pool) : undefined;
	if (!urls || !runner) return await inline(replayed, options, steps, job);
	let copies = head.chunks.map((chunk) => chunk.slice());
	let request: TranscodeRequest = {
		format: options.to.format,
		decode: urls.decode,
		encode: urls.encode,
		chunks: copies,
		ended: head.ended,
		maxPixels: options.maxPixels,
		operations: (options.operations ?? []) as TranscodeRequest["operations"],
		options: { ...(options.encode as object | undefined) },
	};
	let { reader } = head;
	let outcome = await runSession({
		format: options.to.format,
		role: "transcode",
		runner,
		declaration: OFFLOADER.declaration as TaskDeclaration<TranscodeTask>,
		request,
		transfer: copies.map((chunk) => chunk.buffer),
		signal: job.signal,
		feed: () => undefined,
		output: (message, send) => {
			if (message.type === "pull" && reader) return void forward(reader, send);
			if (message.type === "chunk") job.write(message.data);
		},
		done: () => undefined,
		disable: () => OFFLOADER.disable(),
	});
	if (outcome === UNAVAILABLE) return await inline(replayed, options, steps, job);
	if (isFailure(outcome)) reader?.cancel(outcome.error).catch(() => undefined);
	return outcome;
}

/**
 * The chained calls on this thread, each step with `steps`, their file's chunks written into
 * the transcode's own as the encoder writes them.
 */
async function inline(
	input: Uint8Array | ReadableStream<Uint8Array>,
	options: TranscodeOptions<unknown>,
	steps: StepOptions,
	job: EncodedImage.Job,
): Promise<Result<void, ImageError>> {
	let { from, to } = options;
	if (typeof to.encode !== "function") {
		if (input instanceof ReadableStream) input.cancel().catch(() => undefined);
		return failure(new ImageError(FORMAT, "unsupported", `The ${to.format} codec cannot encode`));
	}
	let decoded = from.decode(input, steps);
	let output = await applyOperations(decoded, options.operations ?? [], steps);
	if (isFailure(output)) {
		if (input instanceof ReadableStream) input.cancel(output.error).catch(() => undefined);
		return output;
	}
	let file = to.encode(output.data, { ...(options.encode as object), ...steps } as never);
	let reader = file.stream().getReader();
	try {
		for (;;) {
			let next = await reader.read();
			if (next.done) return success(undefined);
			job.write(next.value);
		}
	} catch {
		let bytes = await file.bytes();
		if (isFailure(bytes)) return bytes;
		return failure(new ImageError(to.format, "corrupt", "The encoder's stream failed"));
	}
}

/** What the calling thread read before choosing where the transcode runs. */
interface Head {
	chunks: Uint8Array[];
	ended: boolean;
	/** Why the input failed, replayed to the decoder that reports it. */
	error?: unknown;
	/** The rest of a stream input, positioned after `chunks`. */
	reader?: ReadableStreamDefaultReader<Uint8Array>;
	/** The codec that reads the input, once its first bytes chose it. */
	codec?: AnyImageCodec;
	/** The input's header, when `thread` is unset and the codec's `probe` read it. */
	info?: ImageInfo;
}

/**
 * Reads the input until the codec is known and, when `thread` is unset, its header with it,
 * stopping at a failure, the end, or `HEADER_BYTES`; an abort meanwhile cancels the input.
 */
async function readHead(
	source: Uint8Array | ReadableStream<Uint8Array>,
	options: TranscodeOptions<unknown>,
	job: EncodedImage.Job,
): Promise<Head> {
	let probing = job.thread === undefined;
	if (source instanceof Uint8Array) {
		let head: Head = { chunks: [source], ended: true, codec: codecFor(options.from, source) };
		let info = probing && head.codec ? probed(head.codec, source, true) : undefined;
		if (info !== "more") head.info = info;
		return head;
	}
	let reader = source.getReader();
	let cancel = () => reader.cancel(job.signal.reason).catch(() => undefined);
	job.signal.addEventListener("abort", cancel, { once: true });
	let head: Head = { chunks: [], ended: false, reader };
	let length = 0;
	try {
		while (length < HEADER_BYTES) {
			let next = await reader.read();
			if (next.done) head.ended = true;
			else {
				head.chunks.push(next.value);
				length += next.value.length;
			}
			if (length < SNIFF_BYTES && !head.ended) continue;
			let bytes = joined(head.chunks, length);
			head.codec ??= codecFor(options.from, bytes);
			if (!head.codec || !probing) return head;
			let info = probed(head.codec, bytes, head.ended);
			if (info !== "more") {
				head.info = info;
				return head;
			}
			if (head.ended) return head;
		}
		return head;
	} catch (error) {
		head.error = error;
		return head;
	} finally {
		job.signal.removeEventListener("abort", cancel);
	}
}

/** The codec `from` names, or the registry's codec whose `sniff` claims `bytes`. */
function codecFor(from: AnyImageCodec | Images, bytes: Uint8Array): AnyImageCodec | undefined {
	if (typeof (from as Partial<Images>).find === "function") return (from as Images).find(bytes);
	return from as AnyImageCodec;
}

/**
 * The header `codec.probe` reads from `bytes`; `"more"` while it is cut short and more may
 * arrive, and `undefined` for anything the decoder should report itself.
 */
function probed(
	codec: AnyImageCodec,
	bytes: Uint8Array,
	ended: boolean,
): ImageInfo | "more" | undefined {
	let info = codec.probe(bytes);
	if (!isFailure(info)) return info.data;
	return info.error.code === "truncated" && !ended ? "more" : undefined;
}

/** `chunks` as one buffer of `length` bytes, the lone chunk itself when there is one. */
function joined(chunks: ReadonlyArray<Uint8Array>, length: number): Uint8Array {
	let [only] = chunks;
	if (chunks.length === 1 && only) return only;
	let bytes = new Uint8Array(length);
	let offset = 0;
	for (let chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.length;
	}
	return bytes;
}

/**
 * The input as the calling thread received it: the chunks already read, then the rest of the
 * stream, or the error it hit; a whole file stays a buffer.
 */
function replay(head: Head): Uint8Array | ReadableStream<Uint8Array> {
	let { reader, chunks } = head;
	let [only] = chunks;
	if (!reader && only) return only;
	let pending = [...chunks];
	return new ReadableStream<Uint8Array>(
		{
			async pull(controller) {
				let chunk = pending.shift();
				if (chunk) return controller.enqueue(chunk);
				if (head.error !== undefined) return controller.error(head.error);
				if (head.ended || !reader) return controller.close();
				try {
					let next = await reader.read();
					if (next.done) controller.close();
					else controller.enqueue(next.value);
				} catch (error) {
					controller.error(error);
				}
			},
			cancel: (reason) => reader?.cancel(reason),
		},
		{ highWaterMark: 0 },
	);
}

/**
 * The URLs a thread imports for `from`'s decode and `to`'s encode, or `undefined` when a codec
 * offers none, one fails to load, or one shares this file, as under a single-file bundle.
 */
async function moduleURLs(
	from: AnyImageCodec,
	to: ImageCodec<unknown, Image>,
): Promise<{ decode: string; encode: string } | undefined> {
	let source = from.modules;
	let target = to.modules;
	if (!source || typeof target?.encode !== "function") return undefined;
	try {
		let [decoder, encoder] = await Promise.all([source.decode(), target.encode()]);
		let urls = { decode: decoder.default.url, encode: encoder.default.url };
		if (urls.decode === import.meta.url || urls.encode === import.meta.url) return undefined;
		return urls;
	} catch {
		return undefined;
	}
}
