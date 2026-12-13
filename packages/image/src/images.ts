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

import type { Image, ImageCodec, ImageInfo, ImageStream } from "./image.js";

import { readHead, readRest, replay } from "./byte-stream.js";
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
 * @example let artwork = await images.decode(bytes);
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

	/** Pixels from the claiming codec; `"format"` when none claims the bytes. */
	async decode(bytes: Uint8Array): Promise<Result<Image, ImageError>> {
		let codec = this.find(bytes);
		if (!codec) return failure(this.#unclaimed());
		return await codec.decode(bytes);
	}

	/**
	 * The header's facts from the first bytes of a stream, which is then cancelled. A codec
	 * without `probeStream` is probed on the whole stream; `"format"` when none claims it.
	 *
	 * @example let info = await images.probeStream(response.body);
	 */
	async probeStream(input: ReadableStream<Uint8Array>): Promise<Result<ImageInfo, ImageError>> {
		let head = await readHead(input, SNIFF_BYTES);
		if (isFailure(head)) return head;
		let codec = this.find(head.data.bytes);
		if (!codec) {
			await head.data.reader.cancel();
			return failure(this.#unclaimed());
		}
		if (codec.probeStream) return await codec.probeStream(replay(head.data));
		let bytes = await readRest(head.data);
		if (isFailure(bytes)) return bytes;
		return codec.probe(bytes.data);
	}

	/**
	 * The header, then bands of rows as the bytes arrive, from the codec that claims the
	 * stream's first bytes. A codec without `decodeStream` decodes the whole stream and emits
	 * the image as one band; `"format"` when none claims it.
	 *
	 * @example let image = await collect(unwrap(await images.decodeStream(request.body!, { signal })));
	 */
	async decodeStream(
		input: ReadableStream<Uint8Array>,
		options?: ImageCodec.RunOptions,
	): Promise<Result<ImageStream, ImageError>> {
		let head = await readHead(input, SNIFF_BYTES);
		if (isFailure(head)) return head;
		let codec = this.find(head.data.bytes);
		if (!codec) {
			await head.data.reader.cancel();
			return failure(this.#unclaimed());
		}
		if (codec.decodeStream) return await codec.decodeStream(replay(head.data), options);
		let bytes = await readRest(head.data);
		if (isFailure(bytes)) return bytes;
		let info = codec.probe(bytes.data);
		if (isFailure(info)) return info;
		let image = await codec.decode(bytes.data, options);
		if (isFailure(image)) return image;
		return success({ info: info.data, bands: singleBand(image.data) });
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

/** A finished image as a band stream of one band holding every row. */
function singleBand(image: Image): ImageStream["bands"] {
	return new ReadableStream({
		start(controller) {
			controller.enqueue({ y: 0, width: image.width, height: image.height, data: image.data });
			controller.close();
		},
	});
}
