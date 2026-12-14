/**
 * The image work behind `pdf.image()` and `maxDpi`: decoding, downscaling, splitting pixels
 * into color and alpha samples, and compressing them. It runs the same on the calling thread
 * and on a pool thread, and answers plain data, so a result crosses threads unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, ImageCodec } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError, Images, createSlicer } from "@sdxc/image";
import { resize } from "@sdxc/image/resize";
import { jpeg } from "@sdxc/jpeg";
import { encode as encodeJPEG } from "@sdxc/jpeg/encode";
import { png } from "@sdxc/png";
import { failure, isFailure, isSuccess, success } from "@sdxc/result";
import { webp } from "@sdxc/webp";

import type { Dict } from "./objects.js";
import type { ColorSpace, FlateImage } from "./png.js";

import { deflater } from "./objects.js";
import { PDFError } from "./pdf-error.js";
import { embedPNG } from "./png.js";

/**
 * The formats a document reads, chosen by each file's signature: JPEG is only probed and
 * passes through, every other format is decoded to pixels.
 */
export const FORMATS = new Images([jpeg, png, webp]);

/** The JPEG quality a lossy source is written at when the caller names none. */
const DEFAULT_QUALITY = 90;

/**
 * Pixels split and handed to the compressor per batch, about a millisecond of work: small
 * enough to yield often, large enough that each compressor write carries real data.
 */
const BATCH_PIXELS = 1 << 16;

/** Whether this machine stores a `Uint32Array` element's low byte first, as every target does. */
const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/** An image's samples, already compressed, with the filter and color space that read them. */
export interface XObjectSource {
	/** Pixels across the samples, which a downscale makes fewer than the source's. */
	width: number;
	height: number;
	filter: "DCTDecode" | "FlateDecode";
	colorSpace: ColorSpace;
	/** @default 8 */
	bitsPerComponent?: number;
	/** How to undo the PNG row filters a passed-through PNG keeps. */
	parms?: Dict;
	data: Uint8Array;
	/** An Adobe `APP14` marker on a CMYK JPEG, whose samples are stored inverted. */
	inverted: boolean;
	/** The deflated alpha channel, `null` for an opaque image. */
	mask: FlateImage | null;
}

/** One image to compress, as plain data a thread can receive. */
export interface PrepareRequest {
	/** A file's bytes, or straight RGBA pixels. */
	source: Uint8Array | Image;
	/**
	 * The JPEG quality of a lossy source (a JPEG or a lossy WebP file), and of pixels when set;
	 * other sources are written without loss.
	 */
	quality?: number;
	/** The pixel size to scale the source to, for a `maxDpi` that caps it. */
	size?: { width: number; height: number };
	/** Whether pixels may be changed in place; a caller's own are copied first. */
	owned: boolean;
}

/** Where and how the work shares its thread. */
export interface PrepareOptions {
	/** Passed to the codecs, which decide on their own where their part runs. */
	thread?: ImageCodec.Thread;
	signal?: AbortSignal;
	/** Milliseconds of work between yields; `Infinity` on a pool thread, which nothing shares. */
	budget?: number;
}

/**
 * Compresses one image: a PNG through PNG predictors when its layout allows, a lossy file as a
 * JPEG at the request's quality, and everything else without loss, scaled first when the
 * request names a size.
 *
 * @param request - The source and how to write it.
 * @param options - Where codecs run, the budget between yields and the signal that stops it.
 * @returns The samples, or the `PDFError` the source earns: `unsupported-image`,
 *   `invalid-image` with the codec's `ImageError` as `cause`, or `aborted`.
 */
export async function prepare(
	request: PrepareRequest,
	options: PrepareOptions = {},
): Promise<Result<XObjectSource, PDFError>> {
	let { source, quality, size } = request;
	let run = { thread: options.thread, signal: options.signal, budget: options.budget };
	if (!(source instanceof Uint8Array)) {
		let image = source;
		let owned = request.owned;
		if (size !== undefined) {
			let scaled = await resize(image, { ...size, fit: "fill", ...run }).image();
			if (isFailure(scaled)) return failure(imageFailure(scaled.error, options.signal));
			image = scaled.data;
			owned = true;
		}
		return await compress(image, quality, owned, options);
	}
	let codec = FORMATS.find(source);
	if (codec === png && size === undefined) {
		let embedded = await embedPNG(source, options);
		if (options.signal?.aborted) return failure(aborted(options.signal));
		if (embedded !== null) {
			let { width, height, color, mask } = embedded;
			return success({
				width,
				height,
				filter: "FlateDecode",
				colorSpace: color.colorSpace,
				bitsPerComponent: color.bitsPerComponent,
				parms: color.parms,
				data: color.data,
				inverted: false,
				mask,
			});
		}
	}
	let lossy = codec === jpeg || (codec === webp && isLossyWebP(source));
	let decoding: DecodedImage = FORMATS.decode(source, run);
	if (size !== undefined) decoding = resize(decoding, { ...size, fit: "fill", ...run });
	let decoded = await decoding.image();
	if (isFailure(decoded)) return failure(imageFailure(decoded.error, options.signal));
	return await compress(
		decoded.data,
		lossy ? (quality ?? DEFAULT_QUALITY) : undefined,
		true,
		options,
	);
}

/**
 * Whether a WebP file's image is VP8, the lossy bitstream, read from its chunk list: a simple
 * file starts with its `VP8 ` chunk, an extended one lists `VP8X`, maybe `ALPH`, then it.
 *
 * @param bytes - A file the WebP codec claims.
 */
export function isLossyWebP(bytes: Uint8Array): boolean {
	let offset = 12;
	while (offset + 8 <= bytes.length) {
		let tag = String.fromCharCode(
			bytes[offset] ?? 0,
			bytes[offset + 1] ?? 0,
			bytes[offset + 2] ?? 0,
			bytes[offset + 3] ?? 0,
		);
		if (tag === "VP8 ") return true;
		if (tag === "VP8L") return false;
		if (tag === "ANMF") offset += 24;
		else {
			let size =
				((bytes[offset + 4] ?? 0) |
					((bytes[offset + 5] ?? 0) << 8) |
					((bytes[offset + 6] ?? 0) << 16) |
					((bytes[offset + 7] ?? 0) << 24)) >>>
				0;
			offset += 8 + size + (size & 1);
		}
	}
	return false;
}

/**
 * The `PDFError` for a decode that failed: `aborted` once the signal fired, `unsupported-image`
 * for bytes no codec claims, `invalid-image` naming the format otherwise.
 *
 * @param error - The decoder's error, kept as `cause`.
 * @param signal - The caller's signal, whose reason an abort carries.
 */
export function imageFailure(error: ImageError, signal?: AbortSignal): PDFError {
	if (error.code === "aborted" || signal?.aborted) return aborted(signal);
	if (error.code === "format") {
		return new PDFError("unsupported-image", "The image is not a JPEG, PNG or WebP.", {
			cause: error,
		});
	}
	let format = error.format.toUpperCase();
	return new PDFError("invalid-image", `The ${format} cannot be read: ${error.message}`, {
		cause: error,
	});
}

/**
 * The `PDFError` for work the caller's signal stopped, carrying its reason.
 *
 * @param signal - The signal that fired.
 */
export function aborted(signal?: AbortSignal): PDFError {
	return new PDFError("aborted", "Reading the image was aborted.", { cause: signal?.reason });
}

/**
 * Pixels as a JPEG at `quality` when one is given, otherwise without loss.
 *
 * @param image - Straight RGBA.
 * @param quality - The JPEG quality, or `undefined` for lossless samples.
 * @param owned - Whether the pixels may be changed in place.
 * @param options - Where the JPEG encoder runs, the budget and the signal.
 */
async function compress(
	image: Image,
	quality: number | undefined,
	owned: boolean,
	options: PrepareOptions,
): Promise<Result<XObjectSource, PDFError>> {
	let result =
		quality === undefined
			? await flate(image, options)
			: await reencode(image, quality, owned, options);
	if (options.signal?.aborted) return failure(aborted(options.signal));
	return result;
}

/** What a pass over the pixels found: whether every pixel is gray, and whether every one is opaque. */
interface Scan {
	gray: boolean;
	opaque: boolean;
}

/**
 * The image's pixels as 32-bit words, red in the low byte, or `null` when the buffer cannot be
 * viewed that way (an unaligned view or a big-endian machine), which sends callers to bytes.
 *
 * @param data - Straight RGBA.
 */
function words(data: Uint8ClampedArray): Uint32Array | null {
	if (!LITTLE_ENDIAN || data.byteOffset % 4 !== 0) return null;
	return new Uint32Array(data.buffer, data.byteOffset, data.length >> 2);
}

/**
 * Finds whether an image is all gray and all opaque, stopping each test at its first
 * counterexample and yielding whenever the budget is spent; an abort ends the pass early.
 *
 * @param data - Straight RGBA.
 * @param options - The budget between yields and the signal that stops it.
 */
async function scan(data: Uint8ClampedArray, options: PrepareOptions): Promise<Scan> {
	let slicer = createSlicer("pdf", options);
	let pixels = data.length >> 2;
	let word = words(data);
	let bytes = new Uint8Array(data.buffer, data.byteOffset, data.length);
	let gray = true;
	let opaque = true;
	for (let start = 0; start < pixels && (gray || opaque); start += BATCH_PIXELS) {
		let end = Math.min(pixels, start + BATCH_PIXELS);
		if (word !== null) {
			for (let pixel = start; pixel < end; pixel++) {
				let value = word[pixel] as number;
				if (opaque && value >>> 24 !== 255) opaque = false;
				if (gray && ((value ^ (value >>> 8)) & 0xffff) !== 0) gray = false;
			}
		} else {
			for (let index = start * 4; index < end * 4; index += 4) {
				let red = bytes[index] as number;
				if (red !== bytes[index + 1] || red !== bytes[index + 2]) gray = false;
				if (bytes[index + 3] !== 255) opaque = false;
			}
		}
		if (slicer.due(end - start) && isFailure(await slicer.yield())) break;
	}
	return { gray, opaque };
}

/**
 * Compresses an image without loss: one gray sample per pixel when every pixel has equal red,
 * green and blue, which keeps scans and black-and-white art a third the size, RGB otherwise,
 * and the alpha channel as a mask only when some pixel is not opaque.
 *
 * @param image - Straight RGBA.
 * @param options - The budget between yields and the signal that stops it.
 */
async function flate(
	image: Image,
	options: PrepareOptions,
): Promise<Result<XObjectSource, PDFError>> {
	let { gray, opaque } = await scan(image.data, options);
	let channels = gray ? 1 : 3;
	let color = deflater();
	let alpha = opaque ? null : deflater();
	await split(image.data, options, (start, end, word, bytes) => {
		let samples = new Uint8Array((end - start) * channels);
		let mask = alpha === null ? null : new Uint8Array(end - start);
		if (word !== null) splitWords(word, start, end, gray, samples, mask);
		else splitBytes(bytes, start, end, gray, samples, mask);
		return Promise.all([color.write(samples), mask && alpha?.write(mask)]);
	});
	let [data, mask] = await Promise.all([color.finish(), alpha?.finish() ?? null]);
	return success({
		width: image.width,
		height: image.height,
		filter: "FlateDecode",
		colorSpace: gray ? "DeviceGray" : "DeviceRGB",
		data,
		inverted: false,
		mask: mask === null ? null : alphaMask(mask),
	});
}

/**
 * Writes a lossy image as a JPEG at `quality`, with its alpha channel as a deflated mask. The
 * pixels are made opaque first, in place when `owned`, so the JPEG keeps each pixel's own
 * color rather than one composited onto a background, which is what the soft mask expects.
 *
 * @param image - Straight RGBA.
 * @param quality - JPEG quality, 1 to 100.
 * @param owned - Whether the pixels may be changed; a caller's are copied first.
 * @param options - Where the JPEG encoder runs, the budget and the signal.
 */
async function reencode(
	image: Image,
	quality: number,
	owned: boolean,
	options: PrepareOptions,
): Promise<Result<XObjectSource, PDFError>> {
	let { opaque } = await scan(image.data, options);
	let mask: FlateImage | null = null;
	let pixels: Image = image;
	if (!opaque) {
		let alpha = deflater();
		let copy = owned ? image.data : new Uint8ClampedArray(image.data);
		await split(copy, options, (start, end, word, bytes) => {
			let plane = new Uint8Array(end - start);
			if (word !== null) {
				for (let pixel = start; pixel < end; pixel++) {
					let value = word[pixel] as number;
					plane[pixel - start] = value >>> 24;
					word[pixel] = value | 0xff000000;
				}
			} else {
				for (let pixel = start; pixel < end; pixel++) {
					plane[pixel - start] = bytes[pixel * 4 + 3] as number;
					bytes[pixel * 4 + 3] = 255;
				}
			}
			return alpha.write(plane);
		});
		mask = alphaMask(await alpha.finish());
		pixels = { width: image.width, height: image.height, data: copy };
	}
	let { thread, signal, budget } = options;
	let encoded = await encodeJPEG(
		{ width: pixels.width, height: pixels.height, data: pixels.data },
		{ quality, optimize: false, thread, signal, budget },
	).bytes();
	if (isFailure(encoded)) {
		if (signal?.aborted) return failure(aborted(signal));
		return failure(
			new PDFError(
				"invalid-image",
				`The image cannot be written as a JPEG: ${encoded.error.message}`,
				{ cause: encoded.error },
			),
		);
	}
	return success({
		width: image.width,
		height: image.height,
		filter: "DCTDecode",
		colorSpace: "DeviceRGB",
		data: encoded.data,
		inverted: false,
		mask,
	});
}

/**
 * A deflated 8-bit alpha channel as the soft mask it becomes.
 *
 * @param data - One deflated sample per pixel, unfiltered.
 */
function alphaMask(data: Uint8Array): FlateImage {
	return { colorSpace: "DeviceGray", bitsPerComponent: 8, data };
}

/**
 * Walks an image in batches of pixels, handing each to `batch` with a word view (when the
 * buffer allows one) and a byte view, awaiting it, and yielding whenever the budget is spent;
 * an abort ends the walk at the next yield.
 *
 * @param data - Straight RGBA.
 * @param options - The budget between yields and the signal that stops it.
 * @param batch - Receives the pixel range `[start, end)` and the views to read it through.
 */
async function split(
	data: Uint8ClampedArray,
	options: PrepareOptions,
	batch: (
		start: number,
		end: number,
		word: Uint32Array | null,
		bytes: Uint8Array,
	) => Promise<unknown>,
): Promise<void> {
	let slicer = createSlicer("pdf", options);
	let pixels = data.length >> 2;
	let word = words(data);
	let bytes = new Uint8Array(data.buffer, data.byteOffset, data.length);
	for (let start = 0; start < pixels; start += BATCH_PIXELS) {
		let end = Math.min(pixels, start + BATCH_PIXELS);
		await batch(start, end, word, bytes);
		if (slicer.due(end - start) && !isSuccess(await slicer.yield())) return;
	}
}

/**
 * Copies pixels `[start, end)` into color samples and, when given, alpha, reading each pixel
 * as one word.
 *
 * @param word - The pixels as words, red in the low byte.
 * @param start - First pixel.
 * @param end - One past the last pixel.
 * @param gray - Whether to write one sample per pixel rather than three.
 * @param color - Receives the color samples from index 0.
 * @param alpha - Receives the alpha samples from index 0, or `null`.
 */
function splitWords(
	word: Uint32Array,
	start: number,
	end: number,
	gray: boolean,
	color: Uint8Array,
	alpha: Uint8Array | null,
): void {
	if (gray) {
		for (let pixel = start, at = 0; pixel < end; pixel++, at++) {
			color[at] = (word[pixel] as number) & 0xff;
		}
	} else {
		for (let pixel = start, at = 0; pixel < end; pixel++, at += 3) {
			let value = word[pixel] as number;
			color[at] = value & 0xff;
			color[at + 1] = (value >>> 8) & 0xff;
			color[at + 2] = (value >>> 16) & 0xff;
		}
	}
	if (alpha === null) return;
	for (let pixel = start, at = 0; pixel < end; pixel++, at++) {
		alpha[at] = (word[pixel] as number) >>> 24;
	}
}

/**
 * {@link splitWords} for a buffer only readable byte by byte.
 *
 * @param bytes - Straight RGBA.
 * @param start - First pixel.
 * @param end - One past the last pixel.
 * @param gray - Whether to write one sample per pixel rather than three.
 * @param color - Receives the color samples from index 0.
 * @param alpha - Receives the alpha samples from index 0, or `null`.
 */
function splitBytes(
	bytes: Uint8Array,
	start: number,
	end: number,
	gray: boolean,
	color: Uint8Array,
	alpha: Uint8Array | null,
): void {
	let channels = gray ? 1 : 3;
	for (let pixel = start, at = 0; pixel < end; pixel++, at += channels) {
		let index = pixel * 4;
		color[at] = bytes[index] as number;
		if (!gray) {
			color[at + 1] = bytes[index + 1] as number;
			color[at + 2] = bytes[index + 2] as number;
		}
		if (alpha !== null) alpha[pixel - start] = bytes[index + 3] as number;
	}
}

/** A failed preparation as plain data, which a thread sends back in place of the error. */
export interface SerializedFailure {
	code: PDFError.Code;
	message: string;
	/** The codec's error, rebuilt as an `ImageError` on the calling thread. */
	image?: { format: string; code: ImageError.Code; message: string };
}

/** What a thread answers for one request: the samples, or why there are none. */
export type PrepareOutcome = { source: XObjectSource } | { failure: SerializedFailure };

/**
 * A preparation's result as plain data for the trip back from a thread.
 *
 * @param result - What `prepare` answered.
 */
export function toOutcome(result: Result<XObjectSource, PDFError>): PrepareOutcome {
	if (isSuccess(result)) return { source: result.data };
	let { code, message, cause } = result.error;
	let serialized: SerializedFailure = { code, message };
	if (cause instanceof ImageError) {
		serialized.image = { format: cause.format, code: cause.code, message: cause.message };
	}
	return { failure: serialized };
}

/**
 * The result a thread's outcome stands for, with the codec's error rebuilt as `cause`.
 *
 * @param outcome - What the thread answered.
 */
export function fromOutcome(outcome: PrepareOutcome): Result<XObjectSource, PDFError> {
	if ("source" in outcome) return success(outcome.source);
	let { code, message, image } = outcome.failure;
	let cause = image && new ImageError(image.format, image.code, image.message);
	return failure(new PDFError(code, message, cause && { cause }));
}

/**
 * The buffers an outcome holds, each once, for the thread to move rather than copy.
 *
 * @param outcome - What the thread answers.
 */
export function outcomeBuffers(outcome: PrepareOutcome): ArrayBuffer[] {
	if (!("source" in outcome)) return [];
	let { data, mask, colorSpace } = outcome.source;
	let views = [data, mask?.data, typeof colorSpace === "object" ? colorSpace.palette : undefined];
	let buffers = new Set<ArrayBuffer>();
	for (let view of views) if (view?.buffer instanceof ArrayBuffer) buffers.add(view.buffer);
	return [...buffers];
}
