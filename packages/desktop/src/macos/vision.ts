/**
 * What is in a picture, found by the Vision framework on the Mac: text, barcodes, faces,
 * labels, and the main subject cut out as a transparent PNG. Images go in as bytes or a
 * file path, so a dropped file and a pasted image work alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import { base64ToBuffer, bytesToBase64 } from "../base64.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * An image as the bytes of any format macOS reads, or a file path (a leading `~` is the
 * home folder). Images over 8192 pixels on their long side are analyzed scaled to fit.
 */
export type ImageSource = Uint8Array | string;

/** A region as fractions of the image's size, origin at the top left, ready for CSS `%`. */
export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** A point as fractions of the image's size, origin at the top left. */
export interface Point {
	x: number;
	y: number;
}

/**
 * The original image's upright size in pixels, so `box.x * width` is a pixel of the file
 * even when an image over 8192 pixels was analyzed scaled down.
 */
export interface ImageSize {
	width: number;
	height: number;
}

/** Every call takes a `signal`; aborting it stops Vision and fails the call with `aborted`. */
export interface VisionOptions {
	signal?: AbortSignal;
}

/** A line of text Vision read. */
export interface TextLine {
	text: string;
	/** From 0 to 1. */
	confidence: number;
	box: Box;
}

/** The lines of text in an image, with the image's size. */
export interface TextDetection extends ImageSize {
	lines: TextLine[];
}

/** How `detectText` reads. */
export interface DetectTextOptions extends VisionOptions {
	/** BCP 47 tags to read, in order of preference; detected when left out. */
	languages?: string[];
	/**
	 * `fast` trades accuracy for speed.
	 * @default "accurate"
	 */
	accuracy?: "accurate" | "fast";
	/** Names, product codes and jargon to prefer when correcting what was read. */
	customWords?: string[];
	/**
	 * Corrects words against the languages' dictionaries; turn it off for codes and serials.
	 * @default true
	 */
	languageCorrection?: boolean;
}

/** The kinds of barcode Vision reads; a kind added by a later macOS arrives as its own name. */
export type BarcodeFormat =
	| "aztec"
	| "codabar"
	| "code39"
	| "code39-checksum"
	| "code39-full-ascii"
	| "code39-full-ascii-checksum"
	| "code93"
	| "code93i"
	| "code128"
	| "data-matrix"
	| "ean8"
	| "ean13"
	| "gs1-databar"
	| "gs1-databar-expanded"
	| "gs1-databar-limited"
	| "i2of5"
	| "i2of5-checksum"
	| "itf14"
	| "micro-pdf417"
	| "micro-qr"
	| "msi-plessey"
	| "pdf417"
	| "qr"
	| "upce"
	| (string & {});

/** A barcode or QR code. */
export interface Barcode {
	/** The decoded text, `null` for a code that carries binary data only. */
	value: string | null;
	format: BarcodeFormat;
	box: Box;
	/** Top left, top right, bottom right, bottom left: the code's outline when it is tilted. */
	corners: [Point, Point, Point, Point];
}

/** The barcodes in an image, with the image's size. */
export interface BarcodeDetection extends ImageSize {
	barcodes: Barcode[];
}

/** A face Vision found; it finds faces and recognizes no one. */
export interface Face {
	box: Box;
	/** Head tilt toward a shoulder in radians, `null` when Vision has no estimate. */
	roll: number | null;
	/** Head turn left or right in radians, `null` when Vision has no estimate. */
	yaw: number | null;
	/** Head nod up or down in radians, `null` when Vision has no estimate. */
	pitch: number | null;
}

/** The faces in an image, with the image's size. */
export interface FaceDetection extends ImageSize {
	faces: Face[];
}

/** A label from Vision's built-in classifier. */
export interface Label {
	/** Such as `"dog"`, `"beach"`, `"document"`. */
	label: string;
	/** From 0 to 1. */
	confidence: number;
}

/** How many labels `classify` answers. */
export interface ClassifyOptions extends VisionOptions {
	/** @default 10 */
	limit?: number;
	/** @default 0.1 */
	minimumConfidence?: number;
}

/** What `analyze` looks for: `true` runs a detection with its defaults, an object sets its options. */
export interface AnalyzeOptions extends VisionOptions {
	text?: boolean | Omit<DetectTextOptions, "signal">;
	barcodes?: boolean;
	faces?: boolean;
	labels?: boolean | Omit<ClassifyOptions, "signal">;
}

/** What each `analyze` option finds, under the option's own name. */
export interface AnalysisParts {
	text: TextLine[];
	barcodes: Barcode[];
	faces: Face[];
	labels: Label[];
}

/** The image's size and one list for each detection `Options` turns on. */
export type Analysis<Options extends AnalyzeOptions = AnalyzeOptions> = ImageSize & {
	[
		Key in keyof AnalysisParts as Key extends keyof Options
			? Options[Key] extends false | undefined
				? never
				: Key
			: never
	]: AnalysisParts[Key];
};

/** How `liftSubject` cuts the subject out. */
export interface LiftSubjectOptions extends VisionOptions {
	/**
	 * Crops the PNG to the subject; `false` keeps the image's full size.
	 * @default true
	 */
	crop?: boolean;
}

/** The image's main subjects on a transparent background. */
export interface Subject {
	png: Uint8Array<ArrayBuffer>;
	/** Where the subjects sit in the original image, to place the cropped PNG back over it. */
	box: Box;
}

/** The arguments every method sends for its image: bytes as base64 `image`, a file as `path`. */
function imageArgs(image: ImageSource): Record<string, string> {
	return typeof image === "string" ? { path: image } : { image: bytesToBase64(image) };
}

/**
 * Every line of text in the image, in reading order. Fails with `invalid` for an
 * unreadable image, `aborted` when the signal aborts and `failed` when Vision errs.
 */
export async function detectText(
	image: ImageSource,
	options: DetectTextOptions = {},
): Promise<Result<TextDetection, NativeError>> {
	let { signal, ...rest } = options;
	return call<TextDetection>("vision", "detectText", { ...imageArgs(image), ...rest }, { signal });
}

/** Every barcode and QR code in the image. Fails as `detectText` does. */
export async function detectBarcodes(
	image: ImageSource,
	options: VisionOptions = {},
): Promise<Result<BarcodeDetection, NativeError>> {
	return call<BarcodeDetection>("vision", "detectBarcodes", imageArgs(image), options);
}

/** Every face in the image. Fails as `detectText` does. */
export async function detectFaces(
	image: ImageSource,
	options: VisionOptions = {},
): Promise<Result<FaceDetection, NativeError>> {
	return call<FaceDetection>("vision", "detectFaces", imageArgs(image), options);
}

/** What the image shows, most confident first. Fails as `detectText` does. */
export async function classify(
	image: ImageSource,
	options: ClassifyOptions = {},
): Promise<Result<Label[], NativeError>> {
	let { signal, ...rest } = options;
	return call<Label[]>("vision", "classify", { ...imageArgs(image), ...rest }, { signal });
}

/**
 * Several detections from one read of the image, run together by Vision, so asking for
 * text and barcodes decodes a large photo once. Fails with `invalid` when no detection is
 * turned on, and otherwise as `detectText` does.
 *
 * @example let found = await vision.analyze(path, { text: { accuracy: "fast" }, barcodes: true });
 */
export async function analyze<const Options extends AnalyzeOptions>(
	image: ImageSource,
	options: Options,
): Promise<Result<Analysis<Options>, NativeError>> {
	let { signal, ...parts } = options;
	let args: Record<string, unknown> = imageArgs(image);
	for (let [key, value] of Object.entries(parts)) {
		if (value === true) args[key] = {};
		else if (typeof value === "object") args[key] = value;
	}
	return call<Analysis<Options>>("vision", "analyze", args, { signal });
}

/**
 * The image's main subjects cut out the way "Copy Subject" lifts them, or `null` when it
 * has none. Fails as `detectText` does.
 */
export async function liftSubject(
	image: ImageSource,
	options: LiftSubjectOptions = {},
): Promise<Result<Subject | null, NativeError>> {
	let { signal, ...rest } = options;
	let result = await call<{ png: string; box: Box } | null>(
		"vision",
		"liftSubject",
		{ ...imageArgs(image), ...rest },
		{ signal },
	);
	if (isFailure(result)) return result;
	if (!result.data) return success(null);
	return success({ png: new Uint8Array(base64ToBuffer(result.data.png)), box: result.data.box });
}
