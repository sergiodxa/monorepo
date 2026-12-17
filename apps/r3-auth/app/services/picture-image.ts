/**
 * Turns an untrusted file into the picture this server keeps: a WebP drawn again from the
 * pixels, so location data, hidden content and anything else in the file stay out. A person's
 * is cut square and an app's logo kept whole, both checked by the header before decoding.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Image } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { Images } from "@sdxc/image";
import { resize } from "@sdxc/image/resize";
import { orient, toSRGB } from "@sdxc/image/transform";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { failure, isFailure, isSuccess, success } from "@sdxc/result";
import { webp } from "@sdxc/webp";

import { withoutPngMetadata } from "~/app/services/png-metadata";
import {
	LOGO_MAX_BYTES,
	PICTURE_MAX_BYTES,
	PICTURE_MAX_PIXELS,
	PICTURE_SIZE,
} from "~/config/pictures";

/** Picks the decoder from a file's first bytes, so its name and declared type decide nothing. */
const FORMATS = new Images([jpeg, png, webp]);

/** Visually lossless at the sizes a profile picture is shown at. */
const QUALITY = 82;

/** For a logo that is really a photo, where exact pixels would only make a heavy file. */
const LOGO_QUALITY = 90;

/** The largest exact logo kept. Drawn marks come well under it, and every sign-in loads one. */
const EXACT_LOGO_MAX_BYTES = 128 * 1024;

/** How long one picture may take; a file built to decode slowly is given up on. */
const TIME_LIMIT_MS = 10_000;

/**
 * Why a file was refused: not a format read here, too large, damaged, known to be abuse
 * material, or not checked because the service that knows could not answer.
 */
export type PictureProblem = "type" | "size" | "damaged" | "matched" | "unchecked";

/** A file that cannot become a picture or a logo. */
export class PictureRefusedError extends Error {
	/** What is wrong with the file, for the page to explain. */
	readonly problem: PictureProblem;

	/** @param problem - What is wrong with the file. */
	constructor(problem: PictureProblem, options?: ErrorOptions) {
		super(`The picture was refused: ${problem}`, options);
		this.name = "PictureRefusedError";
		this.problem = problem;
	}
}

/** The media type a file's first bytes say it is, whatever it was sent as. */
export function pictureType(file: Uint8Array): string {
	let info = FORMATS.probe(file);
	return isFailure(info) ? "application/octet-stream" : `image/${info.data.format}`;
}

/** How a checked file is made to fit, given its size. */
type Fit = (width: number, height: number) => { side: number; fit: "cover" | "contain" };

/** Checks a file by its header, then reads it upright, in sRGB and at the size `fit` gives. */
async function read(
	file: Uint8Array,
	maxBytes: number,
	fit: Fit,
	signal: AbortSignal,
): Promise<Result<Image, PictureRefusedError>> {
	if (file.byteLength > maxBytes) return failure(new PictureRefusedError("size"));

	let info = FORMATS.probe(file);
	if (isFailure(info)) {
		let problem: PictureProblem = info.error.code === "format" ? "type" : "damaged";
		return failure(new PictureRefusedError(problem, { cause: info.error }));
	}

	let { format, width, height } = info.data;
	if (width * height > PICTURE_MAX_PIXELS) return failure(new PictureRefusedError("size"));

	let box = fit(width, height);
	let photo = FORMATS.decode(format === "png" ? withoutPngMetadata(file) : file, {
		maxPixels: PICTURE_MAX_PIXELS,
		signal,
	});
	let resized = resize(photo, { width: box.side, height: box.side, fit: box.fit, signal });
	let image = await toSRGB(orient(resized, { signal }), { signal }).image();

	if (isFailure(image)) {
		return failure(new PictureRefusedError("damaged", { cause: image.error }));
	}
	return success(image.data);
}

/** Encodes what {@link read} gave, naming a failure as damage like any other. */
async function encode(
	image: Image,
	options: { quality: number } | { lossless: true },
	signal: AbortSignal,
): Promise<Result<Uint8Array<ArrayBuffer>, PictureRefusedError>> {
	let encoded = await webp.encode(image, { ...options, signal }).bytes();
	if (isSuccess(encoded)) return success(encoded.data);
	return failure(new PictureRefusedError("damaged", { cause: encoded.error }));
}

/**
 * Reads a PNG, JPEG or WebP, turns it upright, crops its center to a square of at most
 * {@link PICTURE_SIZE} pixels and encodes it again as WebP.
 */
export async function preparePicture(
	file: Uint8Array,
): Promise<Result<Uint8Array<ArrayBuffer>, PictureRefusedError>> {
	let signal = AbortSignal.timeout(TIME_LIMIT_MS);
	let square = await read(
		file,
		PICTURE_MAX_BYTES,
		(width, height) => ({ side: Math.min(PICTURE_SIZE, width, height), fit: "cover" }),
		signal,
	);
	if (isFailure(square)) return square;
	return await encode(square.data, { quality: QUALITY }, signal);
}

/**
 * Reads a logo the same way and keeps it whole, with its proportions and transparency, at
 * most {@link PICTURE_SIZE} pixels on its longest side. Its pixels are kept exactly, so edges
 * and flat colors stay clean, unless the file would be as heavy as a photo.
 */
export async function prepareLogo(
	file: Uint8Array,
): Promise<Result<Uint8Array<ArrayBuffer>, PictureRefusedError>> {
	let signal = AbortSignal.timeout(TIME_LIMIT_MS);
	let logo = await read(
		file,
		LOGO_MAX_BYTES,
		(width, height) => ({ side: Math.min(PICTURE_SIZE, Math.max(width, height)), fit: "contain" }),
		signal,
	);
	if (isFailure(logo)) return logo;

	let exact = await encode(logo.data, { lossless: true }, signal);
	if (isFailure(exact) || exact.data.byteLength <= EXACT_LOGO_MAX_BYTES) return exact;
	return await encode(logo.data, { quality: LOGO_QUALITY }, signal);
}
