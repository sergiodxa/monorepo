/**
 * Images a document embeds: a JPEG passes through as `DCTDecode`, and every other format is
 * decoded through an `@sdxc/image` registry to RGB plus a soft mask when it has transparency.
 * Each becomes one image XObject, drawn as many times as pages ask for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { Images } from "@sdxc/image";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { failure, isFailure, success } from "@sdxc/result";

import type { Canvas } from "./canvas.js";
import type { Dict, ObjectTable, Ref } from "./objects.js";

import { Name, deflate, name, num } from "./objects.js";
import { PDFError } from "./pdf-error.js";

/**
 * The formats a document reads, chosen by each file's signature: JPEG is only probed and
 * passes through, every other format is decoded to pixels.
 */
const FORMATS = new Images([jpeg, png]);

/** The color space a JPEG's component count implies. */
const JPEG_COLOR_SPACES: Record<number, string> = {
	1: "DeviceGray",
	3: "DeviceRGB",
	4: "DeviceCMYK",
};

/** Where `page.image()` puts an image, in top-down page coordinates. */
export interface ImageOptions {
	x: number;
	y: number;
	width: number;
	/** Height in points; omitted, it keeps the image's aspect ratio at `width`. */
	height?: number;
}

/** A JPEG kept as its file bytes, which the PDF stores unchanged. */
interface JPEGSource {
	kind: "jpeg";
	bytes: Uint8Array;
	colorSpace: string;
	/** An Adobe `APP14` marker on a CMYK file, whose samples are stored inverted. */
	inverted: boolean;
}

/** A decoded image as straight RGBA, compressed only when the document is written. */
interface PixelSource {
	kind: "pixels";
	data: Uint8ClampedArray;
}

/** What an image writes its XObject from. */
export type XObjectSource = JPEGSource | PixelSource;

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
	 * @param source - The JPEG bytes or decoded pixels the XObject is written from.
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
	async write(table: ObjectTable): Promise<Ref> {
		let source = this.#source;
		let base: Dict = {
			Type: new Name("XObject"),
			Subtype: new Name("Image"),
			Width: this.width,
			Height: this.height,
		};
		if (source.kind === "jpeg") {
			return table.add({
				dict: {
					...base,
					ColorSpace: new Name(source.colorSpace),
					BitsPerComponent: 8,
					Decode: source.inverted ? [1, 0, 1, 0, 1, 0, 1, 0] : undefined,
					Filter: new Name("DCTDecode"),
				},
				data: source.bytes,
			});
		}
		let planes = splitPixels(source.data);
		let ref = table.allocate();
		let mask =
			planes.alpha === null
				? undefined
				: table.add({
						dict: {
							...base,
							ColorSpace: new Name("DeviceGray"),
							BitsPerComponent: 8,
							Filter: new Name("FlateDecode"),
						},
						data: await deflate(planes.alpha),
					});
		table.set(ref, {
			dict: {
				...base,
				ColorSpace: new Name(planes.gray ? "DeviceGray" : "DeviceRGB"),
				BitsPerComponent: 8,
				Filter: new Name("FlateDecode"),
				SMask: mask,
			},
			data: await deflate(planes.color),
		});
		return ref;
	}
}

/**
 * Splits RGBA into the color samples and the alpha channel. Color is one gray sample per
 * pixel when every pixel has equal red, green and blue, which keeps scans and black-and-white
 * art a third the size; alpha is `null` when every pixel is opaque, so no mask is written.
 *
 * @param data - Straight RGBA, four bytes per pixel.
 */
function splitPixels(data: Uint8ClampedArray): {
	color: Uint8Array;
	alpha: Uint8Array | null;
	gray: boolean;
} {
	let pixels = data.length / 4;
	let gray = true;
	let opaque = true;
	for (let index = 0; index < data.length; index += 4) {
		if (data[index] !== data[index + 1] || data[index] !== data[index + 2]) gray = false;
		if (data[index + 3] !== 255) opaque = false;
	}
	let channels = gray ? 1 : 3;
	let color = new Uint8Array(pixels * channels);
	let alpha = opaque ? null : new Uint8Array(pixels);
	for (let pixel = 0; pixel < pixels; pixel++) {
		for (let channel = 0; channel < channels; channel++) {
			color[pixel * channels + channel] = data[pixel * 4 + channel] ?? 0;
		}
		if (alpha) alpha[pixel] = data[pixel * 4 + 3] ?? 255;
	}
	return { color, alpha, gray };
}

/**
 * Reads a JPEG or PNG file into an image the document can draw. A JPEG is probed only as
 * far as its frame header, since its bytes go into the file untouched; any other format is
 * fully decoded.
 *
 * @param bytes - The file.
 * @param resource - The page resource name to give it.
 * @returns The image, `invalid-image` for a corrupt or truncated file, `unsupported-image`
 *   for any other format or a JPEG variant PDF viewers cannot decode.
 */
export async function loadImage(
	bytes: Uint8Array,
	resource: string,
): Promise<Result<EmbeddedImage, PDFError>> {
	if (FORMATS.find(bytes) === jpeg) return loadJPEG(bytes, resource);
	return await loadPixels(bytes, resource);
}

/**
 * Decodes an image to pixels, which `write` later compresses as RGB and an alpha mask. Bytes
 * no registered codec claims are `unsupported-image`; a claimed file that fails to decode is
 * `invalid-image`, with the codec's `ImageError` as `cause`.
 *
 * @param bytes - The file.
 * @param resource - The page resource name.
 */
async function loadPixels(
	bytes: Uint8Array,
	resource: string,
): Promise<Result<EmbeddedImage, PDFError>> {
	let decoded = await FORMATS.decode(bytes).image();
	if (isFailure(decoded)) {
		let { error } = decoded;
		if (error.code === "format") {
			return failure(
				new PDFError("unsupported-image", "The image is neither a JPEG nor a PNG.", {
					cause: error,
				}),
			);
		}
		let format = error.format.toUpperCase();
		return failure(
			new PDFError("invalid-image", `The ${format} cannot be read: ${error.message}`, {
				cause: error,
			}),
		);
	}
	let { width, height, data } = decoded.data;
	return success(new EmbeddedImage(resource, width, height, { kind: "pixels", data }));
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
			kind: "jpeg",
			bytes,
			colorSpace,
			inverted: adobe && components === 4,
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
