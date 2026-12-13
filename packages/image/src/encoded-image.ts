/**
 * The machinery behind every `EncodedImage`: a codec supplies an encoder that writes the file
 * in chunks, and this module runs it once on the first reader, keeps the chunks so every
 * `stream()` replays from the first byte, and stops the decode feeding it on abort.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { DecodedImage, EncodedImage, Image, ImageCodec } from "./image.js";

import { abortError } from "./abort.js";
import { cancelDecode, decoded } from "./decoded-image.js";
import { ImageError } from "./image.js";

/**
 * An `EncodedImage` whose work is `encoder`, run once when a reader is first called. An abort
 * fails every reader with `"aborted"` and aborts a `DecodedImage` source too.
 *
 * @param format - The codec's `format`, which errors report
 * @param source - The pixels, whole or still decoding
 * @param options - The caller's signal and budget
 * @param encoder - The codec's work
 * @example return createEncodedImage("png", input, options, (job) => encodePNG(job, options));
 */
export function createEncodedImage(
	format: string,
	source: Image | DecodedImage,
	options: ImageCodec.RunOptions | undefined,
	encoder: EncodedImage.Encoder,
): EncodedImage {
	return new Encoding(format, source, options, encoder);
}

/** The readers of one encode and the chunks written so far. */
class Encoding implements EncodedImage {
	#chunks: Uint8Array[] = [];
	#length = 0;
	#outcome: Result<void, ImageError> | undefined;
	#bytes: Uint8Array | undefined;
	#started = false;
	#waiters: Array<() => void> = [];
	#format: string;
	#source: DecodedImage;
	#signal: AbortSignal;
	#budget: number | undefined;
	#encoder: EncodedImage.Encoder;
	#onAbort = () => {
		cancelDecode(this.#source, this.#signal.reason);
		this.#settle(failure(abortError(this.#format, this.#signal)));
	};

	/** Holds what the encoder needs; nothing runs until a reader is called. */
	constructor(
		format: string,
		source: Image | DecodedImage,
		options: ImageCodec.RunOptions | undefined,
		encoder: EncodedImage.Encoder,
	) {
		this.#format = format;
		this.#source = "data" in source ? decoded(source) : source;
		this.#signal = options?.signal ?? new AbortController().signal;
		this.#budget = options?.budget;
		this.#encoder = encoder;
	}

	/** The bytes as they are written, replayed from the first chunk. */
	stream(): ReadableStream<Uint8Array> {
		this.#start();
		let index = 0;
		return new ReadableStream<Uint8Array>(
			{
				pull: async (controller) => {
					while (true) {
						let chunk = this.#chunks[index];
						if (chunk) {
							index += 1;
							return controller.enqueue(chunk);
						}
						let outcome = this.#outcome;
						if (outcome && isFailure(outcome)) return controller.error(outcome.error);
						if (outcome) return controller.close();
						await this.#next();
					}
				},
			},
			{ highWaterMark: 0 },
		);
	}

	/** The whole file, joined once and shared by every call. */
	async bytes(): Promise<Result<Uint8Array, ImageError>> {
		this.#start();
		while (!this.#outcome) await this.#next();
		if (isFailure(this.#outcome)) return this.#outcome;
		this.#bytes ??= join(this.#chunks, this.#length);
		return success(this.#bytes);
	}

	/** Runs the encoder once; an already-aborted signal fails without starting it. */
	#start(): void {
		if (this.#started) return;
		this.#started = true;
		if (this.#signal.aborted) return this.#onAbort();
		this.#signal.addEventListener("abort", this.#onAbort, { once: true });
		let source = this.#source;
		let encoding: Promise<Result<void, ImageError>>;
		try {
			encoding = this.#encoder({
				info: () => source.info(),
				bands: () => source.bands(),
				image: () => source.image(),
				write: (chunk) => this.#write(chunk),
				signal: this.#signal,
				budget: this.#budget,
			});
		} catch (error) {
			encoding = Promise.reject(error);
		}
		encoding.then(
			(result) => this.#settle(result),
			(error) =>
				this.#settle(
					failure(new ImageError(this.#format, "corrupt", "The encoder threw", { cause: error })),
				),
		);
	}

	/** Keeps a chunk for every reader; writes after the outcome are dropped. */
	#write(chunk: Uint8Array): void {
		if (this.#outcome || chunk.length === 0) return;
		this.#chunks.push(chunk);
		this.#length += chunk.length;
		this.#wake();
	}

	/** Records the first outcome and wakes every reader. */
	#settle(outcome: Result<void, ImageError>): void {
		if (this.#outcome) return;
		this.#outcome = outcome;
		this.#signal.removeEventListener("abort", this.#onAbort);
		this.#wake();
	}

	/** Resolves on the next chunk or the outcome. */
	#next(): Promise<void> {
		return new Promise((resolve) => this.#waiters.push(resolve));
	}

	/** Wakes every reader parked on {@link Encoding.next}. */
	#wake(): void {
		let waiters = this.#waiters;
		this.#waiters = [];
		for (let resolve of waiters) resolve();
	}
}

/** `chunks` as one buffer of `length` bytes, reusing a lone chunk. */
function join(chunks: ReadonlyArray<Uint8Array>, length: number): Uint8Array {
	if (chunks.length === 1 && chunks[0]) return chunks[0];
	let bytes = new Uint8Array(length);
	let offset = 0;
	for (let chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.length;
	}
	return bytes;
}
