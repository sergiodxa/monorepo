/**
 * Gets a chosen photo or logo ready in the browser: a preview to show at once and, for one over
 * the server's limits, a smaller file to send in its place, since most phones take pictures
 * larger than the server decodes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import {
	LOGO_MAX_BYTES,
	PICTURE_MAX_BYTES,
	PICTURE_MAX_PIXELS,
	PICTURE_SIZE,
	PICTURE_TYPES,
} from "~/config/pictures";

/** What the form shows and sends for one chosen file. */
export interface PickedPicture {
	/** The preview as a `data:` address, which the page's policy allows without a new source. */
	preview: string;
	/** The file to send instead of a chosen one over the limits, or `null` to send it as it is. */
	smaller: File | null;
}

/** Why a file cannot be previewed: not a format the server reads, or damaged. */
export class PickedPictureError extends Error {
	/** Which of the two it is, for the field to explain. */
	readonly problem: "type" | "damaged";

	/** @param problem - What is wrong with the file. */
	constructor(problem: "type" | "damaged") {
		super(`The chosen picture cannot be used: ${problem}`);
		this.name = "PickedPictureError";
		this.problem = problem;
	}
}

/** Draws a picture at the size the server keeps. */
type Draw = (picture: ImageBitmap) => HTMLCanvasElement;

/** Draws the center of a picture as a square, at the size the server keeps. */
function drawSquare(picture: ImageBitmap): HTMLCanvasElement {
	let crop = Math.min(picture.width, picture.height);
	let canvas = document.createElement("canvas");
	canvas.width = canvas.height = Math.min(crop, PICTURE_SIZE);

	let context = canvas.getContext("2d");
	if (context) {
		context.imageSmoothingQuality = "high";
		let left = (picture.width - crop) / 2;
		let top = (picture.height - crop) / 2;
		context.drawImage(picture, left, top, crop, crop, 0, 0, canvas.width, canvas.height);
	}
	return canvas;
}

/** Draws all of a picture with its proportions, leaving what is transparent so. */
function drawWhole(picture: ImageBitmap): HTMLCanvasElement {
	let scale = Math.min(1, PICTURE_SIZE / Math.max(picture.width, picture.height));
	let canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(picture.width * scale));
	canvas.height = Math.max(1, Math.round(picture.height * scale));

	let context = canvas.getContext("2d");
	if (context) {
		context.imageSmoothingQuality = "high";
		context.drawImage(picture, 0, 0, canvas.width, canvas.height);
	}
	return canvas;
}

/** Reads a chosen file, upright as the camera meant it, and draws it. */
async function readPicked(
	file: File,
	maxBytes: number,
	draw: Draw,
): Promise<Result<PickedPicture, PickedPictureError>> {
	if (!PICTURE_TYPES.includes(file.type)) return failure(new PickedPictureError("type"));

	let decoded = await wrap(() => createImageBitmap(file));
	if (isFailure(decoded)) return failure(new PickedPictureError("damaged"));

	let picture = decoded.data;
	let tooLarge = file.size > maxBytes || picture.width * picture.height > PICTURE_MAX_PIXELS;
	let canvas = draw(picture);
	picture.close();

	let preview = canvas.toDataURL("image/webp", 0.8);
	if (!tooLarge) return success({ preview, smaller: null });

	let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
	if (!blob) return failure(new PickedPictureError("damaged"));
	return success({ preview, smaller: new File([blob], "picture.png", { type: "image/png" }) });
}

/** Reads a person's photo, cut to the square the server keeps. */
export function readPickedPicture(file: File): Promise<Result<PickedPicture, PickedPictureError>> {
	return readPicked(file, PICTURE_MAX_BYTES, drawSquare);
}

/** Reads an app's logo, kept whole. */
export function readPickedLogo(file: File): Promise<Result<PickedPicture, PickedPictureError>> {
	return readPicked(file, LOGO_MAX_BYTES, drawWhole);
}
