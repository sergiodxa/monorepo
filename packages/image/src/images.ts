/**
 * `Images` gathers the codecs an app accepts and routes bytes to the one whose signature
 * claims them, so an upload or a remote file is read by its content instead of a name or a
 * `Content-Type` a client controls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure } from "@sdxc/result";

import type { Image, ImageCodec, ImageInfo } from "./image.js";

import { ImageError } from "./image.js";

/**
 * A codec of any format, as `Images` holds it; encoding goes through the codec object itself,
 * where its options are typed.
 */
export type AnyImageCodec = ImageCodec<unknown>;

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
