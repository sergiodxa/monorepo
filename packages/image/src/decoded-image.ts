/**
 * The machinery behind every `DecodedImage`: a codec supplies a decoder that reports the header
 * and publishes rows into one full-size buffer, and this module runs it once on the first
 * reader, replays bands, stops after the header when only `info()` is read, and fans out errors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, isSuccess, success } from "@sdxc/result";

import type { DecodedImage, Image, ImageBand, ImageCodec, ImageInfo } from "./image.js";

import { abortable, abortError, settle } from "./abort.js";
import { readAll } from "./byte-stream.js";
import { ImageError } from "./image.js";

/** How to stop a decode from outside, for an encode whose caller aborted while reading it. */
const CANCELLERS = new WeakMap<object, (reason: unknown) => void>();

/** Lets {@link cancelDecode} stop `target`; `cancel` aborts its work with `reason`. */
export function registerCanceller(target: object, cancel: (reason: unknown) => void): void {
	CANCELLERS.set(target, cancel);
}

/** Aborts the decode behind `target` with `reason`, when this package created it. */
export function cancelDecode(target: object, reason: unknown): void {
	CANCELLERS.get(target)?.(reason);
}

/**
 * A `DecodedImage` whose work is `decoder`, run once when a reader is first called. A decode
 * read only through `info()` stops after the header and cancels `input`; a later `image()` or
 * `bands()` decodes a buffer input again, and fails with `"truncated"` for a stream.
 *
 * @param format - The codec's `format`, which errors report
 * @param input - What the decoder reads through its job
 * @param options - The caller's signal and budget
 * @param decoder - The codec's work
 * @template Decoded - The pixels plus the format's own fields
 * @example return createDecodedImage("png", input, options, (job) => decodePNG(job));
 */
export function createDecodedImage<Decoded extends Image = Image>(
	format: string,
	input: DecodedImage.Input | undefined,
	options: ImageCodec.RunOptions | undefined,
	decoder: DecodedImage.Decoder<Decoded>,
): DecodedImage<Decoded> {
	return new Decoding(format, input, options, decoder);
}

/**
 * An `Image` already in memory as a `DecodedImage`, for a codec whose rows all arrive at once
 * and for tests. The header reports `format` (default `"rgba"`) and `alpha` (default `true`).
 *
 * @template Decoded - The pixels plus any fields they carry
 * @example let source = decoded(canvas.toImage());
 */
export function decoded<Decoded extends Image>(
	image: Decoded,
	info: { format?: string; alpha?: boolean } = {},
): DecodedImage<Decoded> {
	let format = info.format ?? "rgba";
	let { width, height } = image;
	return createDecodedImage<Decoded>(format, undefined, undefined, async (job) => {
		job.header({ format, width, height, alpha: info.alpha ?? true }, image);
		job.rows(height);
		return success(undefined);
	});
}

/** A `DecodedImage` whose every reader fails with `error`. */
export function failedDecode(error: ImageError): DecodedImage {
	return createDecodedImage(error.format, undefined, undefined, async () => failure(error));
}

/**
 * The readers of one decode. It keeps the current run, and replaces a run that stopped after
 * the header when pixels are asked for later.
 *
 * @template Decoded - The pixels plus the format's own fields
 */
class Decoding<Decoded extends Image> implements DecodedImage<Decoded> {
	#run: DecodeRun<Decoded> | undefined;
	#own = new AbortController();
	#signal: AbortSignal;
	#format: string;
	#input: DecodedImage.Input | undefined;
	#budget: number | undefined;
	#decoder: DecodedImage.Decoder<Decoded>;

	/** Watches the caller's signal from the start, so an abort before any reader frees `input`. */
	constructor(
		format: string,
		input: DecodedImage.Input | undefined,
		options: ImageCodec.RunOptions | undefined,
		decoder: DecodedImage.Decoder<Decoded>,
	) {
		this.#format = format;
		this.#input = input;
		this.#budget = options?.budget;
		this.#decoder = decoder;
		this.#signal = options?.signal
			? AbortSignal.any([options.signal, this.#own.signal])
			: this.#own.signal;
		registerCanceller(this, (reason) => this.#own.abort(reason));
		if (input instanceof ReadableStream) this.#cancelInputOnEarlyAbort(input);
	}

	/** The header's facts; starts the work, which stops after the header if nothing else reads. */
	info(): Promise<Result<ImageInfo, ImageError>> {
		return this.#ensure(false).header();
	}

	/** Rows as they decode, replayed from the top. */
	bands(): ReadableStream<ImageBand> {
		return this.#ensure(true).bands();
	}

	/** Every pixel. */
	image(): Promise<Result<Decoded, ImageError>> {
		return this.#ensure(true).finished();
	}

	/** The run that serves a reader, started and told whether pixels are wanted. */
	#ensure(pixels: boolean): DecodeRun<Decoded> {
		let run = this.#run;
		if (run?.stopped && pixels) {
			if (this.#input instanceof ReadableStream) {
				run.fail(
					new ImageError(
						this.#format,
						"truncated",
						"The input stream was cancelled once info() had read the header",
					),
				);
				return run;
			}
			run = undefined;
		}
		if (!run) {
			run = new DecodeRun(this.#format, this.#input, this.#signal, this.#budget, this.#decoder);
			this.#run = run;
		}
		if (pixels) run.wantPixels();
		run.start();
		return run;
	}

	/** Cancels `input` with the signal's reason if the caller aborts before any reader starts. */
	#cancelInputOnEarlyAbort(input: ReadableStream<Uint8Array>): void {
		let signal = this.#signal;
		let cancel = () => {
			if (!this.#run) settle(input.cancel(signal.reason));
		};
		if (signal.aborted) cancel();
		else signal.addEventListener("abort", cancel, { once: true });
	}
}

/**
 * One execution of a decoder: the header, the rows published so far and the outcome, with the
 * waiters every reader parks on until one of them changes.
 *
 * @template Decoded - The pixels plus the format's own fields
 */
class DecodeRun<Decoded extends Image> {
	info: ImageInfo | undefined;
	image: Decoded | undefined;
	rows = 0;
	outcome: Result<Decoded, ImageError> | undefined;
	/** Set when the run ended after the header because only `info()` was read. */
	stopped = false;
	#wantsPixels = false;
	#started = false;
	#waiters: Array<() => void> = [];
	#inner = new AbortController();
	#input: ReadableStream<Uint8Array> | undefined;
	#format: string;
	#source: DecodedImage.Input | undefined;
	#signal: AbortSignal;
	#budget: number | undefined;
	#decoder: DecodedImage.Decoder<Decoded>;
	#onAbort = () => this.fail(abortError(this.#format, this.#signal), this.#signal.reason);

	/** Holds what the decoder needs; nothing runs until {@link DecodeRun.start}. */
	constructor(
		format: string,
		source: DecodedImage.Input | undefined,
		signal: AbortSignal,
		budget: number | undefined,
		decoder: DecodedImage.Decoder<Decoded>,
	) {
		this.#format = format;
		this.#source = source;
		this.#signal = signal;
		this.#budget = budget;
		this.#decoder = decoder;
	}

	/** Marks that a reader needs rows, so the header does not end the run. */
	wantPixels(): void {
		this.#wantsPixels = true;
	}

	/** Runs the decoder once; an already-aborted signal fails the run without starting it. */
	start(): void {
		if (this.#started) return;
		this.#started = true;
		if (this.#signal.aborted) return this.#onAbort();
		this.#signal.addEventListener("abort", this.#onAbort, { once: true });
		let decoding: Promise<Result<void, ImageError>>;
		try {
			decoding = this.#decoder(this.#job());
		} catch (error) {
			decoding = Promise.reject(error);
		}
		decoding.then(
			(result) => this.#finish(result),
			(error) =>
				this.fail(new ImageError(this.#format, "corrupt", "The decoder threw", { cause: error })),
		);
	}

	/** The header once it arrives, or the failure that came first. */
	header(): Promise<Result<ImageInfo, ImageError>> {
		return this.#until(() => {
			if (this.info) return success(this.info);
			if (this.outcome && isFailure(this.outcome)) return this.outcome;
			return undefined;
		});
	}

	/** The outcome once the run ends. */
	finished(): Promise<Result<Decoded, ImageError>> {
		return this.#until(() => this.outcome);
	}

	/**
	 * A fresh stream over the rows: what is final now as one band, then each later batch; a
	 * failure errors it once the rows that were final are out.
	 */
	bands(): ReadableStream<ImageBand> {
		let emitted = 0;
		return new ReadableStream<ImageBand>(
			{
				pull: async (controller) => {
					while (true) {
						let outcome = this.outcome;
						let image = this.image;
						if (image && this.rows > emitted) {
							controller.enqueue(band(image, emitted, this.rows));
							emitted = this.rows;
							if (outcome && isSuccess(outcome) && emitted >= image.height) controller.close();
							return;
						}
						if (outcome && isFailure(outcome)) return controller.error(outcome.error);
						if (outcome) return controller.close();
						await this.#next();
					}
				},
			},
			{ highWaterMark: 0 },
		);
	}

	/**
	 * Ends the run with `error` and cancels the input with `reason`; the first outcome wins.
	 *
	 * @param reason - What the input stream is cancelled with; the error itself by default
	 */
	fail(error: ImageError, reason: unknown = error): void {
		if (this.outcome) return;
		this.outcome = failure(error);
		this.#release(reason);
		this.#wake();
	}

	/** The job the decoder reads its input through and reports progress to. */
	#job(): DecodedImage.Job<Decoded> {
		return {
			input: this.#stream(),
			bytes: () => this.#bytes(),
			signal: this.#inner.signal,
			budget: this.#budget,
			header: (info, image) => this.#header(info, image),
			rows: (count) => this.#rows(count),
		};
	}

	/** The input as a stream behind the run's signal, created once when the decoder starts. */
	#stream(): ReadableStream<Uint8Array> {
		if (this.#input) return this.#input;
		let source = this.#source;
		let raw =
			source instanceof ReadableStream
				? source
				: new ReadableStream<Uint8Array>({
						start(controller) {
							if (source && source.length > 0) controller.enqueue(source);
							controller.close();
						},
					});
		this.#input = abortable(raw, this.#format, this.#inner.signal);
		return this.#input;
	}

	/** The whole input, without a copy when it was a buffer. */
	async #bytes(): Promise<Result<Uint8Array, ImageError>> {
		if (!(this.#source instanceof ReadableStream)) {
			return success(this.#source ?? new Uint8Array(0));
		}
		return await readAll(this.#stream(), this.#format, this.#inner.signal);
	}

	/** Publishes the header; with no reader wanting pixels, the run stops here. */
	#header(info: ImageInfo, image: Decoded): void {
		if (this.outcome || this.stopped || this.info) return;
		let problem = headerProblem(info, image);
		if (problem) return this.fail(new ImageError(this.#format, "corrupt", problem));
		this.info = info;
		this.image = image;
		if (!this.#wantsPixels) {
			this.stopped = true;
			this.#release(new ImageError(this.#format, "aborted", "Only the header was read"));
		}
		this.#wake();
	}

	/** Publishes the rows final so far, ignoring a count that goes backwards or past the end. */
	#rows(count: number): void {
		let image = this.image;
		if (!image || this.outcome || this.stopped) return;
		let rows = Math.min(Math.floor(count), image.height);
		if (rows <= this.rows) return;
		this.rows = rows;
		this.#wake();
	}

	/** Settles the run from the decoder's result, unless it already ended. */
	#finish(result: Result<void, ImageError>): void {
		if (this.outcome || this.stopped) return;
		if (isFailure(result)) return this.fail(result.error);
		let image = this.image;
		if (!image) {
			return this.fail(
				new ImageError(this.#format, "corrupt", "The decoder finished without a header"),
			);
		}
		this.rows = image.height;
		this.outcome = success(image);
		this.#release(undefined);
		this.#wake();
	}

	/** Stops watching the caller's signal and cancels whatever input is left. */
	#release(reason: unknown): void {
		this.#signal.removeEventListener("abort", this.#onAbort);
		if (!this.#inner.signal.aborted) this.#inner.abort(reason);
		if (!this.#input && this.#source instanceof ReadableStream) {
			settle(this.#source.cancel(reason));
		}
	}

	/**
	 * The first value `read` returns, rechecked after every change.
	 *
	 * @template T - What the reader waits for
	 */
	async #until<T>(read: () => T | undefined): Promise<T> {
		while (true) {
			let value = read();
			if (value !== undefined) return value;
			await this.#next();
		}
	}

	/** Resolves on the run's next change. */
	#next(): Promise<void> {
		return new Promise((resolve) => this.#waiters.push(resolve));
	}

	/** Wakes every reader parked on {@link DecodeRun.next}. */
	#wake(): void {
		let waiters = this.#waiters;
		this.#waiters = [];
		for (let resolve of waiters) resolve();
	}
}

/** Rows `from` to `to` of `image` as a band viewing its buffer. */
function band(image: Image, from: number, to: number): ImageBand {
	let stride = image.width * 4;
	return {
		y: from,
		width: image.width,
		height: to - from,
		data: image.data.subarray(from * stride, to * stride),
	};
}

/** Why a reported header cannot describe `image`, or `undefined` when they agree. */
function headerProblem(info: ImageInfo, image: Image): string | undefined {
	if (info.width !== image.width || info.height !== image.height) {
		return `The header says ${info.width}×${info.height}, the image is ${image.width}×${image.height}`;
	}
	if (image.data.length !== image.width * image.height * 4) {
		return `The image holds ${image.data.length} bytes, expected ${image.width * image.height * 4}`;
	}
	return undefined;
}
