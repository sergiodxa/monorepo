/**
 * Turns an untrusted file into the picture this server keeps: a square WebP drawn again from
 * the pixels, so location data, hidden content and anything else in the file stay out. Every
 * limit is checked on the file's header before a pixel is decoded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Images } from "@sdxc/image";
import { resize } from "@sdxc/image/resize";
import { orient, toSRGB } from "@sdxc/image/transform";
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { failure, isFailure, success } from "@sdxc/result";
import { webp } from "@sdxc/webp";

import { withoutPngMetadata } from "~/app/services/png-metadata";
import { PICTURE_MAX_BYTES, PICTURE_MAX_PIXELS, PICTURE_SIZE } from "~/config/pictures";

/** Picks the decoder from a file's first bytes, so its name and declared type decide nothing. */
const FORMATS = new Images([jpeg, png, webp]);

/** Visually lossless at the sizes a profile picture is shown at. */
const QUALITY = 82;

/** How long one picture may take; a file built to decode slowly is given up on. */
const TIME_LIMIT_MS = 10_000;

/** Why a file was refused: not a format read here, too large, or damaged. */
export type PictureProblem = "type" | "size" | "damaged";

/** A file that cannot become a profile picture. */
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

/**
 * Reads a PNG, JPEG or WebP, turns it upright, crops its center to a square of at most
 * {@link PICTURE_SIZE} pixels and encodes it again as WebP.
 */
export async function preparePicture(
	file: Uint8Array,
): Promise<Result<Uint8Array<ArrayBuffer>, PictureRefusedError>> {
	if (file.byteLength > PICTURE_MAX_BYTES) return failure(new PictureRefusedError("size"));

	let info = FORMATS.probe(file);
	if (isFailure(info)) {
		let problem: PictureProblem = info.error.code === "format" ? "type" : "damaged";
		return failure(new PictureRefusedError(problem, { cause: info.error }));
	}

	let { format, width, height } = info.data;
	if (width * height > PICTURE_MAX_PIXELS) return failure(new PictureRefusedError("size"));

	let signal = AbortSignal.timeout(TIME_LIMIT_MS);
	let side = Math.min(PICTURE_SIZE, width, height);
	let photo = FORMATS.decode(format === "png" ? withoutPngMetadata(file) : file, {
		maxPixels: PICTURE_MAX_PIXELS,
		signal,
	});
	let square = resize(photo, { width: side, height: side, signal });
	let encoded = await webp
		.encode(toSRGB(orient(square, { signal }), { signal }), { quality: QUALITY, signal })
		.bytes();

	if (isFailure(encoded)) {
		return failure(new PictureRefusedError("damaged", { cause: encoded.error }));
	}
	return success(encoded.data);
}
