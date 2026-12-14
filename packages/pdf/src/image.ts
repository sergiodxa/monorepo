/**
 * Images a document embeds: a JPEG passes through as `DCTDecode`, a lossy WebP is re-encoded
 * as a JPEG, and every other source is decoded to RGB or gray `FlateDecode` samples, each with
 * a soft mask when it has transparency. A large image is prepared on a thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, ImageCodec } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { jpeg } from "@sdxc/jpeg";
import { failure, isFailure, isSuccess, success } from "@sdxc/result";

import type { Canvas } from "./canvas.js";
import type { Dict, ObjectTable, Ref, Value } from "./objects.js";
import type { ColorSpace } from "./png.js";
import type { PrepareRequest, XObjectSource } from "./prepare.js";

import { Hex, Name, name, num } from "./objects.js";
import { offload } from "./offload.js";
import { PDFError } from "./pdf-error.js";
import { FORMATS, aborted, imageFailure } from "./prepare.js";

/** The color space a JPEG's component count implies. */
const JPEG_COLOR_SPACES: Record<number, ColorSpace> = {
	1: "DeviceGray",
	3: "DeviceRGB",
	4: "DeviceCMYK",
};

/** Points per inch, the unit page boxes are measured in. */
const POINTS_PER_INCH = 72;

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
	/**
	 * The most pixels per inch the file keeps at the largest size a page draws the image. A
	 * denser image is scaled down with Lanczos-3 when the document is written, and a scaled JPEG
	 * is written again at `quality`.
	 */
	maxDpi?: number;
	/** Stops reading the image: the result is a `PDFError` with code `aborted`. */
	signal?: AbortSignal;
}

/** What `pdf.image()` reads: a file's bytes, or pixels decoded once and reused. */
export type ImageSource = Uint8Array | DecodedImage;

/** An image's `maxDpi` and the source a downscale starts again from. */
interface Downscale {
	maxDpi: number;
	request: PrepareRequest;
}

/** An image a document embeds. Obtain one from `pdf.image()`. */
export class EmbeddedImage {
	/** The resource name pages list the image under (`Im1`, `Im2`, …). */
	readonly resource: string;
	/** Width in pixels, as read; a `maxDpi` downscale changes only what the file stores. */
	readonly width: number;
	/** Height in pixels, as read. */
	readonly height: number;

	#source: XObjectSource;
	#downscale: Downscale | null;
	/** Downscaled samples by target size, so writing a document twice scales once. */
	#scaled = new Map<string, Promise<XObjectSource>>();

	/**
	 * @param resource - The page resource name.
	 * @param source - The compressed samples at the image's own size.
	 * @param downscale - The `maxDpi` and where to start a downscale from, or `null`.
	 */
	constructor(resource: string, source: XObjectSource, downscale: Downscale | null = null) {
		this.resource = resource;
		this.width = source.width;
		this.height = source.height;
		this.#source = source;
		this.#downscale = downscale;
	}

	/**
	 * The samples to write when the largest box any page draws the image in spans `extent`
	 * points per pixel: the image's own, or fewer pixels when that is denser than `maxDpi`. A
	 * downscale that fails keeps the image's own samples, so a document always writes.
	 *
	 * @param extent - The most points per pixel a page draws the image at, on either axis.
	 * @param thread - The document's `thread` option, for the downscale.
	 */
	samples(extent: number, thread: ImageCodec.Thread | undefined): Promise<XObjectSource> {
		let full = this.#source;
		let downscale = this.#downscale;
		if (downscale === null || !(extent > 0)) return Promise.resolve(full);
		let factor = (extent * downscale.maxDpi) / POINTS_PER_INCH;
		let width = Math.max(1, Math.ceil(this.width * factor));
		let height = Math.max(1, Math.ceil(this.height * factor));
		if (width >= this.width && height >= this.height) return Promise.resolve(full);
		let key = `${width}x${height}`;
		let scaled = this.#scaled.get(key);
		if (scaled === undefined) {
			let request = { ...downscale.request, size: { width, height } };
			scaled = offload(request, this.width * this.height, { thread }).then((result) =>
				isSuccess(result) ? result.data : full,
			);
			this.#scaled.set(key, scaled);
		}
		return scaled;
	}

	/**
	 * Writes the image XObject, and its soft mask when it has one, and answers its reference.
	 * Each call writes fresh objects into the given table, so a document can be written twice.
	 *
	 * @param table - The document's objects.
	 * @param source - The samples `samples()` chose.
	 */
	write(table: ObjectTable, source: XObjectSource = this.#source): Ref {
		let base: Dict = {
			Type: new Name("XObject"),
			Subtype: new Name("Image"),
			Width: source.width,
			Height: source.height,
		};
		let ref = table.allocate();
		let mask =
			source.mask === null
				? undefined
				: table.add({
						dict: {
							...base,
							ColorSpace: colorSpaceValue(source.mask.colorSpace),
							BitsPerComponent: source.mask.bitsPerComponent,
							Filter: new Name("FlateDecode"),
							DecodeParms: source.mask.parms,
						},
						data: source.mask.data,
					});
		table.set(ref, {
			dict: {
				...base,
				ColorSpace: colorSpaceValue(source.colorSpace),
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
 * A color space as PDF writes it: a device space by name, a palette as `Indexed` over RGB.
 *
 * @param colorSpace - The plain description samples carry.
 */
function colorSpaceValue(colorSpace: ColorSpace): Value {
	if (typeof colorSpace === "string") return new Name(colorSpace);
	let { palette } = colorSpace;
	return [new Name("Indexed"), new Name("DeviceRGB"), palette.length / 3 - 1, new Hex(palette)];
}

/**
 * Reads an image into one the document can draw. A JPEG is probed only as far as its frame
 * header, since its bytes go into the file untouched; a lossy WebP becomes a JPEG at
 * `options.quality`; anything else is decoded and compressed without loss, on a thread when
 * `thread` and the image's size say so, with every decode happening where the compressing does.
 *
 * @param source - The file, or pixels already decoding.
 * @param resource - The page resource name to give it.
 * @param options - The quality of a re-encoded JPEG, `maxDpi` and the signal.
 * @param thread - The document's `thread` option.
 * @returns The image, `invalid-image` for a corrupt or truncated file, `unsupported-image`
 *   for any other format or a JPEG variant PDF viewers cannot decode, `invalid-option` for a
 *   quality outside 1 to 100 or a `maxDpi` that is not positive, `aborted` once the signal fires.
 */
export async function loadImage(
	source: ImageSource,
	resource: string,
	options: LoadOptions = {},
	thread?: ImageCodec.Thread,
): Promise<Result<EmbeddedImage, PDFError>> {
	let { quality, maxDpi, signal } = options;
	if (quality !== undefined && !(Number.isFinite(quality) && quality >= 1 && quality <= 100)) {
		return failure(
			new PDFError("invalid-option", `quality must be a number from 1 to 100, got ${quality}.`),
		);
	}
	if (maxDpi !== undefined && !(Number.isFinite(maxDpi) && maxDpi > 0)) {
		return failure(
			new PDFError("invalid-option", `maxDpi must be a positive number, got ${maxDpi}.`),
		);
	}
	if (signal?.aborted) return failure(aborted(signal));
	let request: PrepareRequest;
	let pixels = 0;
	if (source instanceof Uint8Array) {
		if (FORMATS.find(source) === jpeg) return loadJPEG(source, resource, quality, maxDpi);
		request = { source, quality, owned: false };
		let info = FORMATS.probe(source);
		if (isSuccess(info)) pixels = info.data.width * info.data.height;
	} else {
		let decoded = await source.image();
		if (isFailure(decoded)) return failure(imageFailure(decoded.error, signal));
		let { width, height, data } = decoded.data;
		request = { source: { width, height, data }, quality, owned: false };
		pixels = width * height;
	}
	let prepared = await offload(request, pixels, { thread, signal });
	if (isFailure(prepared)) return prepared;
	let downscale = maxDpi === undefined ? null : { maxDpi, request };
	return success(new EmbeddedImage(resource, prepared.data, downscale));
}

/**
 * Keeps a JPEG's file as is for `DCTDecode`, reading only its frame header for the
 * dimensions and the color space its component count implies. A frame the probe refuses
 * (arithmetic, lossless, hierarchical, 12-bit) is `unsupported-image`, any other failure
 * `invalid-image`, both with the probe's `ImageError` as `cause`.
 *
 * @param bytes - A file the JPEG codec claims.
 * @param resource - The page resource name.
 * @param quality - The quality a `maxDpi` downscale writes the JPEG again at.
 * @param maxDpi - The density the file keeps at the image's largest box, when capped.
 */
function loadJPEG(
	bytes: Uint8Array,
	resource: string,
	quality: number | undefined,
	maxDpi: number | undefined,
): Result<EmbeddedImage, PDFError> {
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
	let downscale =
		maxDpi === undefined ? null : { maxDpi, request: { source: bytes, quality, owned: false } };
	let source: XObjectSource = {
		width,
		height,
		filter: "DCTDecode",
		colorSpace,
		data: bytes,
		inverted: adobe && components === 4,
		mask: null,
	};
	return success(new EmbeddedImage(resource, source, downscale));
}

/**
 * Draws an image scaled into a box. The image's unit square is mapped onto the box with one
 * `cm`, inside its own graphics state so the transform never leaks into later drawing. The
 * page keeps the box's points per pixel, which a `maxDpi` downscale sizes the samples by.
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
	let extent = Math.max(Math.abs(width) / image.width, Math.abs(height) / image.height);
	if (Number.isFinite(extent)) {
		canvas.extents.set(image, Math.max(canvas.extents.get(image) ?? 0, extent));
	}
	canvas.ops.push(
		`q ${num(width)} 0 0 ${num(height)} ${num(x)} ${num(bottom)} cm ${name(image.resource)} Do Q`,
	);
}
