/**
 * The pixel type, header facts, codec contract and error every image format package shares,
 * so a decoded PNG, JPEG or WebP passes to any drawing surface or encoder unchanged and a
 * caller reports a bad file the same way whatever its format.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

/**
 * Pixels in the web's `ImageData` layout: `width * height * 4` bytes of straight (not
 * premultiplied) RGBA, 8 bits per channel, row-major with the top row first.
 */
export interface Image {
	width: number;
	height: number;
	data: Uint8ClampedArray;
}

/** What a file's header declares, read without decoding a pixel. */
export interface ImageInfo {
	/** The reporting codec's `format`. */
	format: string;
	width: number;
	height: number;
	/** Whether the file carries an alpha channel, as its header declares. */
	alpha: boolean;
}

/**
 * One image format behind the calls every consumer needs: recognise the bytes, read the
 * header, decode to {@link Image}, and encode where the format writes.
 *
 * @template EncodeOptions - The format's own encoder options, so they are checked per format
 */
export interface ImageCodec<EncodeOptions = never> {
	/** A short name, `"png"`, `"jpeg"`, `"webp"`, that `ImageInfo.format` and errors report. */
	readonly format: string;
	readonly mimeType: string;
	/** File extensions without the dot, the preferred one first. */
	readonly extensions: ReadonlyArray<string>;
	/** Whether `bytes` start with this format's signature; reads at most the first 32 bytes. */
	sniff(bytes: Uint8Array): boolean;
	/** The header's facts, read without decoding pixels. */
	probe(bytes: Uint8Array): Result<ImageInfo, ImageError>;
	decode(bytes: Uint8Array): Promise<Result<Image, ImageError>>;
	/** Present on formats that write; a well-formed `Image` always encodes. */
	encode?(image: Image, options?: EncodeOptions): Promise<Uint8Array>;
}

/**
 * Why an image could not be read. The format detail sits in the message and `cause`, so a
 * caller branches on four codes and logs the rest.
 */
export class ImageError extends Error {
	override name = "ImageError";

	/**
	 * @param format - The codec's `format`, or `"unknown"` when no codec claimed the bytes
	 * @param code - What went wrong
	 * @param message - A description for logs, naming the marker, chunk or stream at fault
	 * @param options - The underlying error, as `cause`
	 */
	constructor(
		readonly format: string,
		readonly code: ImageError.Code,
		message: string,
		options?: ErrorOptions,
	) {
		super(message, options);
	}
}

/** The types {@link ImageError} carries. */
export namespace ImageError {
	/**
	 * `format` when the bytes are not this format, or no registered codec claims them;
	 * `truncated` when the file ends before the format says it should; `corrupt` for an
	 * invalid checksum, header or coded stream; `unsupported` for a valid file using a feature
	 * the codec does not implement, which the message names.
	 */
	export type Code = "format" | "truncated" | "corrupt" | "unsupported";
}
