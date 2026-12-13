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
 * A horizontal strip of a decoding image, laid out like {@link Image.data}, so a caller can
 * draw or forward rows while the rest of the file is still arriving.
 */
export interface ImageBand {
	/** The band's first row in the image. */
	y: number;
	width: number;
	height: number;
	/** `width * height * 4` bytes, laid out like `Image.data`. */
	data: Uint8ClampedArray;
}

/**
 * A decode in progress: the header's facts at once, then the pixels as bands from the top row
 * down. A decoding error after the header errors `bands` with the {@link ImageError}.
 */
export interface ImageStream {
	info: ImageInfo;
	bands: ReadableStream<ImageBand>;
}

/**
 * One image format behind the calls every consumer needs: recognise the bytes, read the
 * header, decode to {@link Image}, and encode where the format writes. The stream methods
 * are optional, and `Images` falls back to the whole-buffer ones where a codec lacks them.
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
	/** Pixels, computed in slices of `options.budget` milliseconds between yields. */
	decode(bytes: Uint8Array, options?: ImageCodec.RunOptions): Promise<Result<Image, ImageError>>;
	/** Present on formats that write; a well-formed `Image` always encodes. */
	encode?(image: Image, options?: EncodeOptions & ImageCodec.RunOptions): Promise<Uint8Array>;
	/** Reads the header from the stream, then cancels it. */
	probeStream?(input: ReadableStream<Uint8Array>): Promise<Result<ImageInfo, ImageError>>;
	/** The header, then bands of rows from the top as the bytes arrive. */
	decodeStream?(
		input: ReadableStream<Uint8Array>,
		options?: ImageCodec.RunOptions,
	): Promise<Result<ImageStream, ImageError>>;
	/** The file's bytes as the encoder writes them. */
	encodeStream?(
		input: Image | ImageStream,
		options?: EncodeOptions & ImageCodec.RunOptions,
	): ReadableStream<Uint8Array>;
}

/** The types {@link ImageCodec} methods take. */
export namespace ImageCodec {
	/** How a decode or encode shares the thread and when it stops. */
	export interface RunOptions {
		/** Stops the work at its next unit, resolving to an `ImageError` with code `"aborted"`. */
		signal?: AbortSignal;
		/**
		 * Milliseconds of work between yields to the event loop; `Infinity` runs to the end.
		 *
		 * @default 8
		 */
		budget?: number;
	}
}

/**
 * Why an image could not be read. The format detail sits in the message and `cause`, so a
 * caller branches on five codes and logs the rest.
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
	 * the codec does not implement, which the message names; `aborted` when the caller's
	 * `signal` aborted, with its reason as `cause`.
	 */
	export type Code = "format" | "truncated" | "corrupt" | "unsupported" | "aborted";
}
