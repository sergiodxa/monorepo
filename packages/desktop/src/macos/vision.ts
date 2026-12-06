/**
 * What is in a picture, found by the Vision framework on the Mac: text, barcodes, faces,
 * labels, and the main subject cut out as a transparent PNG. Images go in as base64 or a
 * file path, so a dropped file or a pasted image work alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** An image as base64 bytes of any format macOS reads (a `data:` URL works), or a file. */
export type ImageSource = string | { path: string };

/** A region as fractions of the image's size, origin at the top left. */
export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** A line of text Vision read. */
export interface TextLine {
	text: string;
	/** From 0 to 1. */
	confidence: number;
	box: Box;
}

/** How `recognizeText` reads. */
export interface RecognizeTextOptions {
	/** BCP 47 tags to read, in order of preference; detected when left out. */
	languages?: string[];
	/**
	 * `fast` trades accuracy for speed.
	 * @default "accurate"
	 */
	level?: "accurate" | "fast";
}

/** A barcode or QR code. */
export interface Barcode {
	/** The decoded text, `null` for a code that carries binary data only. */
	payload: string | null;
	/** Such as `qr`, `ean13`, `code128`, `pdf417`, `aztec`. */
	symbology: string;
	box: Box;
}

/** A face Vision found. */
export interface Face {
	box: Box;
	confidence: number;
	/** Head tilt in radians, `null` when Vision does not estimate it. */
	roll: number | null;
	/** Head turn in radians, `null` when Vision does not estimate it. */
	yaw: number | null;
}

/** A label from Vision's built-in classifier. */
export interface Label {
	/** Such as `"dog"`, `"beach"`, `"document"`. */
	label: string;
	confidence: number;
}

/** The arguments every method sends for its image. */
function imageArgs(image: ImageSource): Record<string, string> {
	return typeof image === "string" ? { image } : { path: image.path };
}

/** Every line of text in the image, in reading order. Fails with `invalid` for an unreadable image. */
export async function recognizeText(
	image: ImageSource,
	options: RecognizeTextOptions = {},
): Promise<Result<TextLine[], NativeError>> {
	return call<TextLine[]>("vision", "recognizeText", { ...imageArgs(image), ...options });
}

/** Every barcode and QR code in the image. */
export async function detectBarcodes(image: ImageSource): Promise<Result<Barcode[], NativeError>> {
	return call<Barcode[]>("vision", "detectBarcodes", imageArgs(image));
}

/** Every face in the image; it finds faces and recognizes no one. */
export async function detectFaces(image: ImageSource): Promise<Result<Face[], NativeError>> {
	return call<Face[]>("vision", "detectFaces", imageArgs(image));
}

/** What the image shows, most confident first. */
export async function classify(
	image: ImageSource,
	options: {
		/** @default 10 */
		limit?: number;
		/** @default 0.1 */
		minimumConfidence?: number;
	} = {},
): Promise<Result<Label[], NativeError>> {
	return call<Label[]>("vision", "classify", { ...imageArgs(image), ...options });
}

/**
 * The image's main subjects on a transparent background, as base64 PNG, the way "Copy
 * Subject" lifts them. Fails with `not-found` when there is no subject.
 */
export async function liftSubject(
	image: ImageSource,
	options: {
		/**
		 * Crops the PNG to the subject; `false` keeps the image's full size.
		 * @default true
		 */
		crop?: boolean;
	} = {},
): Promise<Result<string, NativeError>> {
	return call<string>("vision", "liftSubject", { ...imageArgs(image), ...options });
}
