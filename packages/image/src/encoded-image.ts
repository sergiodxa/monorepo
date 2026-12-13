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

import type { DecodedImage } from "./decoded-image.js";
import type { Image, ImageBand, ImageCodec, ImageInfo } from "./image.js";

import { abortError } from "./abort.js";
import { cancelDecode, decoded, isDecodedImage } from "./decoded-image.js";
import { ImageError } from "./image.js";

/**
 * An encode, returned at once like a `Response` body. Readers may be called any number of
 * times in any order; `encoder` runs once, on the first call. An abort fails every reader with
 * `"aborted"` and aborts a `DecodedImage` source too.
 *
 * @example return new EncodedImage("png", input, options, (job) => encodePNG(job, options));
 * @example if (output instanceof EncodedImage) return new Response(output.stream());
 */
export class EncodedImage {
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

	/**
	 * Holds what the encoder needs; nothing runs until a reader is called. A source with an
	 * `image()` method is read as a decode, so a `DecodedImage` from another installed copy of
	 * this package encodes too.
	 *
	 * @param format - The codec's `format`, which errors report
	 * @param source - The pixels, whole or still decoding
	 * @param options - The caller's signal and budget
	 * @param encoder - The codec's work
	 */
	constructor(
		format: string,
		source: Image | DecodedImage,
		options: ImageCodec.RunOptions | undefined,
		encoder: EncodedImage.Encoder,
	) {
		this.#format = format;
		this.#source = isDecodedImage(source) ? source : decoded(source);
		this.#signal = options?.signal ?? new AbortController().signal;
		this.#budget = options?.budget;
		this.#encoder = encoder;
	}

	/** The file's bytes as the encoder writes them; every call replays from the first byte. */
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

	/** The whole file once the encoder has finished, joined once and shared by every call. */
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

	/** Wakes every reader parked on {@link EncodedImage.next}. */
	#wake(): void {
		let waiters = this.#waiters;
		this.#waiters = [];
		for (let resolve of waiters) resolve();
	}
}

/** The types a codec's encoder works with. */
export namespace EncodedImage {
	/**
	 * One run of a codec's encoder, as the `EncodedImage` constructor hands it over: read the
	 * pixels whole or in bands, write the file's bytes in order, then resolve.
	 */
	export interface Job {
		/** Size and alpha of the source, from its header when it is still decoding. */
		info(): Promise<Result<ImageInfo, ImageError>>;
		/** The source's rows from the top, as they decode. */
		bands(): ReadableStream<ImageBand>;
		/** Every pixel of the source. */
		image(): Promise<Result<Image, ImageError>>;
		/** Appends bytes to the file; the encoder must not change them afterwards. */
		write(chunk: Uint8Array): void;
		/** Aborts when the caller aborts; pass it to `createSlicer`. */
		readonly signal: AbortSignal;
		/** The caller's `budget`, for `createSlicer`. */
		readonly budget: number | undefined;
	}

	/**
	 * A codec's encoder: writes the file through the job, then resolves once the last byte is
	 * written, or to the `ImageError` that stopped it.
	 */
	export interface Encoder {
		(job: Job): Promise<Result<void, ImageError>>;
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
