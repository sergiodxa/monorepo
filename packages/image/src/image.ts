/**
 * The pixel type, header facts, codec contract and error every image format package shares,
 * so a decoded PNG, JPEG or WebP passes to any drawing surface or encoder unchanged and a
 * caller reports a bad file the same way whatever its format.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";
import type { Pool } from "@sdxc/threads";

import type { DecodedImage } from "./decoded-image.js";
import type { EncodedImage } from "./encoded-image.js";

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
	/**
	 * The Exif orientation a viewer applies to the stored pixels; `orient` applies it.
	 *
	 * @default 1
	 */
	orientation?: ImageInfo.Orientation;
	/** The metadata the file carries, as raw bytes, describing the pixels as they are stored. */
	metadata?: ImageInfo.Metadata;
}

/** The types {@link ImageInfo} carries. */
export namespace ImageInfo {
	/**
	 * The Exif orientation tag: 1 is upright, 3 is upside down, 6 and 8 are rotated a quarter
	 * turn, and 2, 4, 5 and 7 are those orientations mirrored.
	 */
	export type Orientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

	/** Metadata blocks as their bytes, each absent when the file carries none. */
	export interface Metadata {
		/** A TIFF structure starting with `II` or `MM`, without JPEG's `Exif\0\0` prefix. */
		exif?: Uint8Array;
		/** An ICC color profile, which `toSRGB` converts through. */
		icc?: Uint8Array;
		/** An XMP packet, UTF-8 XML. */
		xmp?: Uint8Array;
	}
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
	 * Present on formats that write; a well-formed image always encodes unless aborted, and an
	 * invalid image or option fails the readers. A `DecodedImage` input is encoded as its rows
	 * decode, where the format allows.
	 */
	encode?(
		input: Image | DecodedImage,
		options?: EncodeOptions & ImageCodec.RunOptions,
	): EncodedImage;
	/**
	 * Loads the files a thread imports to run this codec inside a larger job on one thread, such
	 * as a transcode; each resolves to a module of its own whose `default` names its URL. A codec
	 * without them still transcodes, step by step on the calling thread.
	 */
	readonly modules?: ImageCodec.Modules<EncodeOptions>;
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
		/**
		 * The most pixels a decode, or a transform's output, may hold. A larger header fails the
		 * readers with code `"unsupported"` before any pixel buffer is allocated; `Infinity` lifts
		 * the limit. `probe` and encoders ignore it.
		 *
		 * @default 100_000_000
		 */
		maxPixels?: number;
		/**
		 * Where the work runs. Unset, the codec sends a job worth a thread (a large decode, an
		 * encode) to the shared pool and runs a small one here in slices; `false` keeps it here,
		 * `true` sends it to the pool, and a `Pool` sends it to that pool. Where the runtime has
		 * no threads (Cloudflare Workers), every job runs here.
		 */
		thread?: Thread;
	}

	/** Where a decode or encode runs: the codec decides, here, the shared pool, or a given pool. */
	export type Thread = boolean | Pool;

	/**
	 * The modules {@link ImageCodec.modules} loads, each a file a thread can import by the URL its
	 * `default` export names, holding the codec's own `decode` or `encode`.
	 *
	 * @template EncodeOptions - The format's own encoder options
	 */
	export interface Modules<EncodeOptions = never> {
		decode(): Promise<DecodeModule>;
		encode?(): Promise<EncodeModule<EncodeOptions>>;
	}

	/** A module holding a codec's `decode`, as {@link Modules.decode} loads it. */
	export interface DecodeModule {
		readonly default: { readonly url: string };
		decode(input: DecodedImage.Input, options?: RunOptions): DecodedImage;
	}

	/**
	 * A module holding a codec's `encode`, as {@link Modules.encode} loads it.
	 *
	 * @template EncodeOptions - The format's own encoder options
	 */
	export interface EncodeModule<EncodeOptions = never> {
		readonly default: { readonly url: string };
		encode(input: Image | DecodedImage, options?: EncodeOptions & RunOptions): EncodedImage;
	}
}

/**
 * Why an image could not be read. The format detail sits in the message and `cause`, so a
 * caller branches on five codes and logs the rest.
 */
export class ImageError extends Error {
	override name = "ImageError";

	/** The codec's `format`, or `"unknown"` when no codec claimed the bytes. */
	readonly format: string;
	/** What went wrong, the field a caller branches on. */
	readonly code: ImageError.Code;

	/**
	 * @param format - The codec's `format`, or `"unknown"` when no codec claimed the bytes
	 * @param code - What went wrong
	 * @param message - A description for logs, naming the marker, chunk or stream at fault
	 * @param options - The underlying error, as `cause`
	 */
	constructor(format: string, code: ImageError.Code, message: string, options?: ErrorOptions) {
		super(message, options);
		this.format = format;
		this.code = code;
	}
}

/** The types {@link ImageError} carries. */
export namespace ImageError {
	/**
	 * `format` when the bytes are not this format, or no registered codec claims them;
	 * `truncated` when the file ends before the format says it should; `corrupt` for an
	 * invalid checksum, header, coded stream or image to encode; `unsupported` for a feature or
	 * encode option the codec does not implement, which the message names; `aborted` when the
	 * caller's `signal` aborted, with its reason as `cause`.
	 */
	export type Code = "format" | "truncated" | "corrupt" | "unsupported" | "aborted";
}
