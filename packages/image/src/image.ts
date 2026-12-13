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
 * A decode, returned at once like a `Response` body: the caller awaits the reader it wants.
 * Readers may be called any number of times in any order; the work starts on the first call
 * and runs once, and a failure reaches every reader.
 *
 * @template Decoded - The pixels plus any fields the format reports, such as JPEG's orientation
 */
export interface DecodedImage<Decoded extends Image = Image> {
	/**
	 * The header's facts, as soon as the header has arrived. A decode read only through `info()`
	 * pauses after the header, holding its input until `bands()` or `image()` resumes it or the
	 * caller's signal aborts.
	 */
	info(): Promise<Result<ImageInfo, ImageError>>;
	/**
	 * Rows from the top as they decode, as views of the one full-size buffer; every call
	 * replays from the first row. A failure errors the stream with the `ImageError`.
	 */
	bands(): ReadableStream<ImageBand>;
	/** Every pixel, once the last row has decoded. */
	image(): Promise<Result<Decoded, ImageError>>;
}

/** The types a codec's decoder works with. */
export namespace DecodedImage {
	/** What `decode` reads: a whole file in memory, or its bytes as they arrive. */
	export type Input = Uint8Array | ReadableStream<Uint8Array>;

	/**
	 * One run of a codec's decoder, as `createDecodedImage` hands it over: read the input
	 * through `input` or `bytes()` (one of them), report the header, publish rows, then resolve.
	 *
	 * @template Decoded - The pixels plus the format's own fields
	 */
	export interface Job<Decoded extends Image = Image> {
		/** The file's bytes as they arrive; errors with `"aborted"` once the work stops. */
		readonly input: ReadableStream<Uint8Array>;
		/** The whole file, read from `input`; the bytes themselves when the input was a buffer. */
		bytes(): Promise<Result<Uint8Array, ImageError>>;
		/** Aborts when the caller aborts or the run ends; pass it to `createSlicer`. */
		readonly signal: AbortSignal;
		/** The caller's `budget`, for `createSlicer`. */
		readonly budget: number | undefined;
		/**
		 * Reports the header and the full-size image the rows are written into; `info()` resolves
		 * here. Await it before decoding rows: it resolves once a reader wants pixels, or to the
		 * failure that ended the decode (`"aborted"`, a mismatched header), which the decoder returns.
		 */
		header(info: ImageInfo, image: Decoded): Promise<Result<void, ImageError>>;
		/** The number of rows from the top now final in the image's buffer. */
		rows(count: number): void;
	}

	/**
	 * A codec's decoder: reports the header and rows through the job, then resolves once the
	 * last row is final, or to the `ImageError` that stopped it.
	 *
	 * @template Decoded - The pixels plus the format's own fields
	 */
	export interface Decoder<Decoded extends Image = Image> {
		(job: Job<Decoded>): Promise<Result<void, ImageError>>;
	}
}

/**
 * An encode, returned at once like a `Response` body. Readers may be called any number of
 * times in any order; the work starts on the first call and runs once.
 */
export interface EncodedImage {
	/** The file's bytes as the encoder writes them; every call replays from the first byte. */
	stream(): ReadableStream<Uint8Array>;
	/** The whole file, once the encoder has finished. */
	bytes(): Promise<Result<Uint8Array, ImageError>>;
}

/** The types a codec's encoder works with. */
export namespace EncodedImage {
	/**
	 * One run of a codec's encoder, as `createEncodedImage` hands it over: read the pixels whole
	 * or in bands, write the file's bytes in order, then resolve.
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

/**
 * One image format behind the calls every consumer needs: recognise the bytes, read the
 * header, decode to {@link Image}, and encode where the format writes.
 *
 * @template EncodeOptions - The format's own encoder options, so they are checked per format
 * @template Decoded - The pixels plus any fields the format's decoder reports
 */
export interface ImageCodec<EncodeOptions = never, Decoded extends Image = Image> {
	/** A short name, `"png"`, `"jpeg"`, `"webp"`, that `ImageInfo.format` and errors report. */
	readonly format: string;
	readonly mimeType: string;
	/** File extensions without the dot, the preferred one first. */
	readonly extensions: ReadonlyArray<string>;
	/** Whether `bytes` start with this format's signature; reads at most the first 32 bytes. */
	sniff(bytes: Uint8Array): boolean;
	/** The header's facts, read without decoding pixels. */
	probe(bytes: Uint8Array): Result<ImageInfo, ImageError>;
	/** Bytes or a stream to pixels, in slices of `options.budget` milliseconds between yields. */
	decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage<Decoded>;
	/**
	 * Present on formats that write; a well-formed image always encodes unless aborted. A
	 * `DecodedImage` input is encoded as its rows decode, where the format allows.
	 */
	encode?(
		input: Image | DecodedImage,
		options?: EncodeOptions & ImageCodec.RunOptions,
	): EncodedImage;
}

/** The types {@link ImageCodec} methods take. */
export namespace ImageCodec {
	/** How a decode or encode shares the thread, and when it stops. */
	export interface RunOptions {
		/**
		 * Stops the work at its next unit, or at once while it waits for bytes: readers fail with
		 * an `ImageError` with code `"aborted"`, and the input is cancelled.
		 */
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
