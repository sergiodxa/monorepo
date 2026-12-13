/**
 * `Images` gathers the codecs an app accepts and routes bytes to the one whose signature
 * claims them, so an upload or a remote file is read by its content instead of a name or a
 * `Content-Type` a client controls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Image, ImageBand, ImageCodec, ImageInfo } from "./image.js";

import { readHead, replay } from "./byte-stream.js";
import { DecodedImage, failedDecode, registerCanceller } from "./decoded-image.js";
import { ImageError } from "./image.js";

/** Bytes every codec's `sniff` may read, so a stream is read this far before routing. */
const SNIFF_BYTES = 32;

/**
 * A codec of any format, as `Images` holds it. Its `encode` takes no options, since they differ
 * per format; encoding with options goes through the codec object itself, where they are typed.
 */
export type AnyImageCodec = ImageCodec<never>;

/**
 * The codecs one app reads, built once in an initializer and shared. Codecs are tried in the
 * order given, so the first whose `sniff` claims the bytes decodes them.
 *
 * @example let images = new Images([png, jpeg, webp]);
 * @example let artwork = await images.decode(bytes).image();
 * @example let info = await images.decode(response.body).info();
 */
export class Images {
	readonly codecs: ReadonlyArray<AnyImageCodec>;

	/** @param codecs - The formats this instance reads, in sniffing order */
	constructor(codecs: ReadonlyArray<AnyImageCodec>) {
		this.codecs = [...codecs];
	}

	/** The codec whose signature `bytes` start with, if one is registered. */
	find(bytes: Uint8Array): AnyImageCodec | undefined {
		return this.codecs.find((codec) => codec.sniff(bytes));
	}

	/**
	 * The codec registered for a MIME type, for a caller that knows the format already;
	 * parameters and case are ignored, so `"image/JPEG; q=1"` finds JPEG.
	 */
	byMimeType(mimeType: string): AnyImageCodec | undefined {
		let essence = mimeType.split(";")[0]?.trim().toLowerCase();
		return this.codecs.find((codec) => codec.mimeType === essence);
	}

	/** The header's facts from the claiming codec; `"format"` when none claims the bytes. */
	probe(bytes: Uint8Array): Result<ImageInfo, ImageError> {
		let codec = this.find(bytes);
		if (!codec) return failure(this.#unclaimed());
		return codec.probe(bytes);
	}

	/**
	 * Pixels from the codec that claims the input. A stream is read only once a reader is
	 * called, until its first 32 bytes have arrived, then handed to the codec replaying them
	 * first; input no codec claims fails every reader with `"format"`.
	 *
	 * @example let image = await images.decode(request.body, { signal: request.signal }).image();
	 */
	decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage {
		if (input instanceof ReadableStream) {
			return new SniffedDecode(
				input,
				options,
				(bytes) => this.find(bytes),
				() => this.#unclaimed(),
			);
		}
		let codec = this.find(input);
		if (!codec) return failedDecode(this.#unclaimed());
		return codec.decode(input, options);
	}

	/** The error for bytes no registered codec recognises, listing the formats tried. */
	#unclaimed(): ImageError {
		let formats = this.codecs.map((codec) => codec.format).join(", ");
		return new ImageError(
			"unknown",
			"format",
			`No registered codec (${formats}) claims these bytes`,
		);
	}
}

/**
 * A decode of a stream whose format is known only once its first bytes arrive. The first
 * reader starts sniffing; every reader then forwards to the claiming codec's decode.
 */
class SniffedDecode extends DecodedImage {
	#target: Promise<Result<DecodedImage, ImageError>> | undefined;
	#own = new AbortController();
	#signal: AbortSignal;
	#input: ReadableStream<Uint8Array>;
	#options: ImageCodec.RunOptions | undefined;
	#route: (bytes: Uint8Array) => AnyImageCodec | undefined;
	#unclaimed: () => ImageError;

	/** Holds the stream and the routing; nothing is read until a reader is called. */
	constructor(
		input: ReadableStream<Uint8Array>,
		options: ImageCodec.RunOptions | undefined,
		route: (bytes: Uint8Array) => AnyImageCodec | undefined,
		unclaimed: () => ImageError,
	) {
		super("unknown", undefined, undefined, async () => failure(unclaimed()));
		this.#input = input;
		this.#options = options;
		this.#route = route;
		this.#unclaimed = unclaimed;
		this.#signal = options?.signal
			? AbortSignal.any([options.signal, this.#own.signal])
			: this.#own.signal;
		registerCanceller(this, (reason) => this.#own.abort(reason));
	}

	/** The claiming codec's header. */
	override async info(): Promise<Result<ImageInfo, ImageError>> {
		let target = await this.#resolve();
		if (isFailure(target)) return target;
		return await target.data.info();
	}

	/** The claiming codec's pixels. */
	override async image(): Promise<Result<Image, ImageError>> {
		let target = await this.#resolve();
		if (isFailure(target)) return target;
		return await target.data.image();
	}

	/**
	 * The claiming codec's bands. The codec's `bands()` is called as soon as it is known, so a
	 * decode paused after the header by an earlier `info()` resumes without waiting for a pull.
	 */
	override bands(): ReadableStream<ImageBand> {
		let reader = this.#resolve().then((target) =>
			isFailure(target) ? target : success(target.data.bands().getReader()),
		);
		return new ReadableStream<ImageBand>(
			{
				async pull(controller) {
					let ready = await reader;
					if (isFailure(ready)) return controller.error(ready.error);
					try {
						let next = await ready.data.read();
						if (next.done) controller.close();
						else controller.enqueue(next.value);
					} catch (error) {
						controller.error(error);
					}
				},
				async cancel(reason) {
					let ready = await reader;
					if (!isFailure(ready)) await ready.data.cancel(reason);
				},
			},
			{ highWaterMark: 0 },
		);
	}

	/** The claiming codec's decode, sniffed once. */
	#resolve(): Promise<Result<DecodedImage, ImageError>> {
		this.#target ??= this.#sniff();
		return this.#target;
	}

	/** Reads the first bytes, picks the codec and hands it a stream that replays them. */
	async #sniff(): Promise<Result<DecodedImage, ImageError>> {
		let head = await readHead(this.#input, SNIFF_BYTES, this.#signal);
		if (isFailure(head)) return head;
		let codec = this.#route(head.data.bytes);
		if (!codec) {
			await head.data.reader.cancel();
			return failure(this.#unclaimed());
		}
		return success(codec.decode(replay(head.data), { ...this.#options, signal: this.#signal }));
	}
}
