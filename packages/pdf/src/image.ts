/**
 * Images a document embeds: a JPEG passes through as `DCTDecode`, a lossy WebP is re-encoded
 * as a JPEG, and every other source is decoded to RGB or gray `FlateDecode` samples, each with
 * a soft mask when it has transparency. All compression happens when the image is read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { Images, createSlicer } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { encode as encodeJPEG } from "@sdxc/jpeg/encode";
import { png } from "@sdxc/png";
import { failure, isFailure, success } from "@sdxc/result";
import { webp } from "@sdxc/webp";

import type { Canvas } from "./canvas.js";
import type { Dict, ObjectTable, Ref, Value } from "./objects.js";
import type { FlateImage } from "./png.js";

import { Name, deflater, name, num } from "./objects.js";
import { PDFError } from "./pdf-error.js";
import { embedPNG } from "./png.js";

/**
 * The formats a document reads, chosen by each file's signature: JPEG is only probed and
 * passes through, every other format is decoded to pixels.
 */
const FORMATS = new Images([jpeg, png, webp]);

/** The color space a JPEG's component count implies. */
const JPEG_COLOR_SPACES: Record<number, string> = {
	1: "DeviceGray",
	3: "DeviceRGB",
	4: "DeviceCMYK",
};

/** The JPEG quality a lossy source is written at when the caller names none. */
const DEFAULT_QUALITY = 90;

/**
 * Pixels split and handed to the compressor per batch, about a millisecond of work: small
 * enough to yield often, large enough that each compressor write carries real data.
 */
const BATCH_PIXELS = 1 << 16;

/** Whether this machine stores a `Uint32Array` element's low byte first, as every target does. */
const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/** Where `page.image()` puts an image, in top-down page coordinates. */
export interface ImageOptions {
	x: number;
	y: number;
	width: number;
	/** Height in points; omitted, it keeps the image's aspect ratio at `width`. */
	height?: number;
}

/** How `pdf.image()` writes a source it has to compress itself. */
export interface LoadOptions {
	/**
	 * The JPEG quality, 1 to 100, of a lossy WebP, and of a `DecodedImage` when set; anything
	 * else is written without loss.
	 *
	 * @default 90 for a lossy WebP
	 */
	quality?: number;
}

/** What `pdf.image()` reads: a file's bytes, or pixels decoded once and reused. */
export type ImageSource = Uint8Array | DecodedImage;

/** An image's samples, already compressed, with the filter and color space that read them. */
interface XObjectSource {
	filter: "DCTDecode" | "FlateDecode";
	colorSpace: Value;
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

/** An image a document embeds. Obtain one from `pdf.image()`. */
export class EmbeddedImage {
	/** The resource name pages list the image under (`Im1`, `Im2`, …). */
	readonly resource: string;
	/** Width in pixels. */
	readonly width: number;
	/** Height in pixels. */
	readonly height: number;

	#source: XObjectSource;

	/**
	 * @param resource - The page resource name.
	 * @param width - Width in pixels.
	 * @param height - Height in pixels.
	 * @param source - The compressed samples the XObject is written from.
	 */
	constructor(resource: string, width: number, height: number, source: XObjectSource) {
		this.resource = resource;
		this.width = width;
		this.height = height;
		this.#source = source;
	}

	/**
	 * Writes the image XObject, and its soft mask when it has one, and answers its reference.
	 * Each call writes fresh objects into the given table, so a document can be written twice.
	 *
	 * @param table - The document's objects.
	 */
	write(table: ObjectTable): Ref {
		let source = this.#source;
		let base: Dict = {
			Type: new Name("XObject"),
			Subtype: new Name("Image"),
			Width: this.width,
			Height: this.height,
		};
		let ref = table.allocate();
		let mask =
			source.mask === null
				? undefined
				: table.add({
						dict: {
							...base,
							ColorSpace: source.mask.colorSpace,
							BitsPerComponent: source.mask.bitsPerComponent,
							Filter: new Name("FlateDecode"),
							DecodeParms: source.mask.parms,
						},
						data: source.mask.data,
					});
		table.set(ref, {
			dict: {
				...base,
				ColorSpace: source.colorSpace,
				BitsPerComponent: source.bitsPerComponent ?? 8,
				Decode: source.inverted ? [1, 0, 1, 0, 1, 0, 1, 0] : undefined,
				Filter: new Name(source.filter),
				DecodeParms: source.parms,
				SMask: mask,
			},
			data: source.data,
		});
		return ref;
	}
}

/**
 * Reads an image into one the document can draw. A JPEG is probed only as far as its frame
 * header, since its bytes go into the file untouched; a lossy WebP becomes a JPEG at
 * `options.quality`; anything else is decoded and compressed without loss.
 *
 * @param source - The file, or pixels already decoding.
 * @param resource - The page resource name to give it.
 * @param options - The quality of a re-encoded JPEG.
 * @returns The image, `invalid-image` for a corrupt or truncated file, `unsupported-image`
 *   for any other format or a JPEG variant PDF viewers cannot decode, `invalid-option` for a
 *   quality outside 1 to 100.
 */
export async function loadImage(
	source: ImageSource,
	resource: string,
	options: LoadOptions = {},
): Promise<Result<EmbeddedImage, PDFError>> {
	let { quality } = options;
	if (quality !== undefined && !(Number.isFinite(quality) && quality >= 1 && quality <= 100)) {
		return failure(
			new PDFError("invalid-option", `quality must be a number from 1 to 100, got ${quality}.`),
		);
	}
	if (!(source instanceof Uint8Array)) return await loadPixels(source, resource, quality, false);
	let codec = FORMATS.find(source);
	if (codec === jpeg) return loadJPEG(source, resource);
	if (codec === png) {
		let embedded = await embedPNG(source);
		if (embedded !== null) {
			let { width, height, color, mask } = embedded;
			return success(
				new EmbeddedImage(resource, width, height, {
					filter: "FlateDecode",
					colorSpace: color.colorSpace,
					bitsPerComponent: color.bitsPerComponent,
					parms: color.parms,
					data: color.data,
					inverted: false,
					mask,
				}),
			);
		}
	}
	let lossy = codec === webp && isLossyWebP(source);
	return await loadPixels(
		FORMATS.decode(source),
		resource,
		lossy ? (quality ?? DEFAULT_QUALITY) : undefined,
		true,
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
 * Decodes an image and compresses it: as a JPEG at `quality` when one is given, otherwise
 * without loss. Bytes no registered codec claims are `unsupported-image`; a claimed file that
 * fails to decode is `invalid-image`, with the codec's `ImageError` as `cause`.
 *
 * @param decoding - The decode to read pixels from.
 * @param resource - The page resource name.
 * @param quality - The JPEG quality, or `undefined` for lossless samples.
 * @param owned - Whether this module started the decode, so its pixels may be changed.
 */
async function loadPixels(
	decoding: DecodedImage,
	resource: string,
	quality: number | undefined,
	owned: boolean,
): Promise<Result<EmbeddedImage, PDFError>> {
	let decoded = await decoding.image();
	if (isFailure(decoded)) return failure(imageFailure(decoded.error));
	let image = decoded.data;
	let source = quality === undefined ? await flate(image) : await reencode(image, quality, owned);
	if (isFailure(source)) return source;
	return success(new EmbeddedImage(resource, image.width, image.height, source.data));
}

/**
 * The `PDFError` for a decode that failed: `unsupported-image` for bytes no codec claims,
 * `invalid-image` naming the format otherwise.
 *
 * @param error - The decoder's error, kept as `cause`.
 */
function imageFailure(error: ImageError): PDFError {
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
 * counterexample and yielding whenever the budget is spent.
 *
 * @param data - Straight RGBA.
 */
async function scan(data: Uint8ClampedArray): Promise<Scan> {
	let slicer = createSlicer("pdf");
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
		if (slicer.due(end - start)) await slicer.yield();
	}
	return { gray, opaque };
}

/**
 * Compresses an image without loss: one gray sample per pixel when every pixel has equal red,
 * green and blue, which keeps scans and black-and-white art a third the size, RGB otherwise,
 * and the alpha channel as a mask only when some pixel is not opaque.
 *
 * @param image - Straight RGBA.
 */
async function flate(image: Image): Promise<Result<XObjectSource, PDFError>> {
	let { gray, opaque } = await scan(image.data);
	let channels = gray ? 1 : 3;
	let color = deflater();
	let alpha = opaque ? null : deflater();
	await split(image.data, (start, end, word, bytes) => {
		let samples = new Uint8Array((end - start) * channels);
		let mask = alpha === null ? null : new Uint8Array(end - start);
		if (word !== null) splitWords(word, start, end, gray, samples, mask);
		else splitBytes(bytes, start, end, gray, samples, mask);
		return Promise.all([color.write(samples), mask && alpha?.write(mask)]);
	});
	let [data, mask] = await Promise.all([color.finish(), alpha?.finish() ?? null]);
	return success({
		filter: "FlateDecode",
		colorSpace: new Name(gray ? "DeviceGray" : "DeviceRGB"),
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
 */
async function reencode(
	image: Image,
	quality: number,
	owned: boolean,
): Promise<Result<XObjectSource, PDFError>> {
	let { opaque } = await scan(image.data);
	let mask: FlateImage | null = null;
	let pixels = image;
	if (!opaque) {
		let alpha = deflater();
		let copy = owned ? image.data : new Uint8ClampedArray(image.data);
		await split(copy, (start, end, word, bytes) => {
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
	let encoded = await encodeJPEG(pixels, { quality, optimize: false }).bytes();
	if (isFailure(encoded)) {
		return failure(
			new PDFError(
				"invalid-image",
				`The image cannot be written as a JPEG: ${encoded.error.message}`,
				{
					cause: encoded.error,
				},
			),
		);
	}
	return success({
		filter: "DCTDecode",
		colorSpace: new Name("DeviceRGB"),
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
	return { colorSpace: new Name("DeviceGray"), bitsPerComponent: 8, data };
}

/**
 * Walks an image in batches of pixels, handing each to `batch` with a word view (when the
 * buffer allows one) and a byte view, awaiting it, and yielding whenever the budget is spent.
 *
 * @param data - Straight RGBA.
 * @param batch - Receives the pixel range `[start, end)` and the views to read it through.
 */
async function split(
	data: Uint8ClampedArray,
	batch: (
		start: number,
		end: number,
		word: Uint32Array | null,
		bytes: Uint8Array,
	) => Promise<unknown>,
): Promise<void> {
	let slicer = createSlicer("pdf");
	let pixels = data.length >> 2;
	let word = words(data);
	let bytes = new Uint8Array(data.buffer, data.byteOffset, data.length);
	for (let start = 0; start < pixels; start += BATCH_PIXELS) {
		let end = Math.min(pixels, start + BATCH_PIXELS);
		await batch(start, end, word, bytes);
		if (slicer.due(end - start)) await slicer.yield();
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

/**
 * Keeps a JPEG's file as is for `DCTDecode`, reading only its frame header for the
 * dimensions and the color space its component count implies. A frame the probe refuses
 * (arithmetic, lossless, hierarchical, 12-bit) is `unsupported-image`, any other failure
 * `invalid-image`, both with the probe's `ImageError` as `cause`.
 *
 * @param bytes - A file the JPEG codec claims.
 * @param resource - The page resource name.
 */
function loadJPEG(bytes: Uint8Array, resource: string): Result<EmbeddedImage, PDFError> {
	let info = jpeg.probe(bytes);
	if (isFailure(info)) {
		let { error } = info;
		let code: PDFError.Code = error.code === "unsupported" ? "unsupported-image" : "invalid-image";
		return failure(
			new PDFError(code, `The JPEG cannot be embedded: ${error.message}`, { cause: error }),
		);
	}
	let { width, height, components, adobe } = info.data;
	let colorSpace = JPEG_COLOR_SPACES[components];
	if (colorSpace === undefined) {
		return failure(
			new PDFError(
				"unsupported-image",
				`A JPEG with ${components} components has no PDF color space.`,
			),
		);
	}
	return success(
		new EmbeddedImage(resource, width, height, {
			filter: "DCTDecode",
			colorSpace: new Name(colorSpace),
			data: bytes,
			inverted: adobe && components === 4,
			mask: null,
		}),
	);
}

/**
 * Draws an image scaled into a box. The image's unit square is mapped onto the box with one
 * `cm`, inside its own graphics state so the transform never leaks into later drawing.
 *
 * @param canvas - The page drawn on.
 * @param image - An image from the same document.
 * @param options - The box.
 */
export function drawImage(canvas: Canvas, image: EmbeddedImage, options: ImageOptions): void {
	let { x, y, width } = options;
	let height = options.height ?? (width * image.height) / image.width;
	let bottom = canvas.height - y - height;
	canvas.images.add(image);
	canvas.ops.push(
		`q ${num(width)} 0 0 ${num(height)} ${num(x)} ${num(bottom)} cm ${name(image.resource)} Do Q`,
	);
}
