/**
 * Reads what a stored drawing holds one field at a time, so a file from a server either gives a
 * drawing the game can use or says which field is wrong. Sizes are checked before any memory is
 * taken for the pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Base64 } from "@sdxc/crypto/encoding";
import { failure, isFailure, success } from "@sdxc/result";

import type { Look, Palettes } from "./palette.js";

import { readPalettes } from "./palette.js";

/** The version `toJSON` writes and the only one `fromJSON` reads. */
export const VERSION = 1;

/** The pixels a file may hold unless the caller says otherwise: 16 million, over all its frames. */
export const DEFAULT_MAX_PIXELS = 16_777_216;

/** A point of a drawing in pixels from its upper left corner; `0.5` is the middle of the first. */
export interface Point {
	x: number;
	y: number;
}

/** What bitmaps and sprites store alike. */
export interface StoredFrame {
	version: typeof VERSION;
	width: number;
	height: number;
	anchor: Point;
	/** Every color name of `palettes.default`; a pixel holds the place of one here, from 1. */
	colors: ReadonlyArray<string>;
	palettes: Palettes;
}

/** Why a stored drawing or an image could not be read, naming what is wrong with it. */
export class PixelArtError extends Error {
	override name = "PixelArtError";
}

/** What a caller asks of a file before using it. */
export interface Expectations {
	/** Color names the file must have. */
	colors?: ReadonlyArray<string>;
	/** Palettes the file must have. */
	palettes?: ReadonlyArray<string>;
	/** @default 16_777_216 */
	maxPixels?: number;
}

/** The shared fields of a file, checked. */
export interface FrameFields {
	width: number;
	height: number;
	anchor: Point;
	look: Look;
	/** The number in `look` of each number of the file, or `null` when they are the same. */
	renumber: Uint16Array | null;
}

/** The palettes read last and their text, since the drawings of a file tend to share them. */
let latest: { text: string; look: Look } | null = null;

/** Reads palettes from a file, once for a run of drawings that store the same ones. */
function readStoredPalettes(palettes: Palettes): Look {
	let text = JSON.stringify(palettes);
	if (latest?.text !== text) latest = { text, look: readPalettes(JSON.parse(text) as Palettes) };
	return latest.look;
}

/** A failure with its message. */
export function invalid(message: string, options?: ErrorOptions): Result<never, PixelArtError> {
	return failure(new PixelArtError(message, options));
}

/** Whether a value is an object with fields. */
export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Whether a value can be the width or height of a drawing. */
export function isSize(value: unknown): value is number {
	return Number.isSafeInteger(value) && (value as number) > 0;
}

/** Whether a value is a set of palettes, before their colors are read. */
function isPalettes(value: unknown): value is Palettes {
	if (!isRecord(value)) return false;
	return Object.values(value).every(
		(palette) =>
			isRecord(palette) && Object.values(palette).every((color) => typeof color === "string"),
	);
}

/**
 * Matches the numbers of a file to those of its palettes, whose keys may have come in any order.
 * Answers `undefined` for a list that is not every color of `default`, each once.
 */
function readColors(value: unknown, { book }: Look): Uint16Array | null | undefined {
	if (!Array.isArray(value) || value.length !== book.names.length) return undefined;
	if (new Set(value).size !== value.length) return undefined;
	let renumber = new Uint16Array(value.length + 1);
	for (let [index, name] of value.entries()) {
		let number = book.numbers.get(name as string);
		if (number === undefined) return undefined;
		renumber[index + 1] = number;
	}
	return renumber.every((number, index) => number === index) ? null : renumber;
}

/** Reads the fields bitmaps and sprites share. */
export function readFrame(
	value: unknown,
	{ colors = [], palettes = [], maxPixels = DEFAULT_MAX_PIXELS }: Expectations,
): Result<FrameFields, PixelArtError> {
	if (!isRecord(value)) return invalid("A drawing is stored as an object");
	if (value["version"] !== VERSION)
		return invalid(`version must be ${VERSION}, got ${String(value["version"])}`);
	let { anchor, height, width } = value;
	if (!isSize(width) || !isSize(height))
		return invalid("width and height must be whole and over 0");
	if (width * height > maxPixels)
		return invalid(`${width}×${height} exceeds maxPixels ${maxPixels}`);
	if (!isRecord(anchor) || !Number.isFinite(anchor["x"]) || !Number.isFinite(anchor["y"]))
		return invalid("anchor must have a finite x and y");
	if (!isPalettes(value["palettes"])) return invalid("palettes must be objects of CSS colors");
	let look: Look;
	try {
		look = readStoredPalettes(value["palettes"]);
	} catch (error) {
		return invalid(`palettes: ${(error as Error).message}`, { cause: error });
	}
	let renumber = readColors(value["colors"], look);
	if (renumber === undefined)
		return invalid("colors must list every color of palettes.default, each once");
	for (let name of palettes) {
		if (!Object.hasOwn(look.book.palettes, name)) return invalid(`palettes has no ${name}`);
	}
	for (let name of colors) {
		if (!look.book.numbers.has(name)) return invalid(`The palette has no color ${name}`);
	}
	let point = { x: anchor["x"] as number, y: anchor["y"] as number };
	return success({ width, height, anchor: point, look, renumber });
}

/** The most colors whose numbers a file keeps in one byte. */
const BYTE_COLORS = 255;

/** The numbers of some bytes, one byte each or two with the low one first, on any machine. */
function numbersOf(bytes: Uint8Array, size: 1 | 2): Uint16Array {
	if (size === 1) return Uint16Array.from(bytes);
	let numbers = new Uint16Array(bytes.length / 2);
	for (let index = 0; index < numbers.length; index++)
		numbers[index] = (bytes[index * 2] as number) | ((bytes[index * 2 + 1] as number) << 8);
	return numbers;
}

/** Reads the pixels of a frame, each one a color its palette has. */
export function readPixels(
	field: string,
	value: unknown,
	{ height, look, renumber, width }: FrameFields,
): Result<Uint16Array, PixelArtError> {
	let length = width * height;
	let size: 1 | 2 = look.book.names.length > BYTE_COLORS ? 2 : 1;
	if (typeof value !== "string" || value.length !== Math.ceil((length * size) / 3) * 4)
		return invalid(`${field} must be base64 of ${length} pixels`);
	let bytes = Base64.decode(value);
	if (isFailure(bytes) || bytes.data.length !== length * size)
		return invalid(`${field} must be base64 of ${length} pixels`);
	let pixels = numbersOf(bytes.data, size);
	let last = look.book.names.length;
	let highest = 0;
	for (let index = 0; index < length; index++) {
		let number = pixels[index] as number;
		if (number > highest) highest = number;
	}
	if (highest > last) return invalid(`${field} uses color ${highest} of a palette of ${last}`);
	if (renumber !== null) {
		for (let index = 0; index < length; index++)
			pixels[index] = renumber[pixels[index] as number] as number;
	}
	return success(pixels);
}

/** Writes the pixels of a palette of some colors as `readPixels` reads them. */
export function writePixels(pixels: Uint16Array, colors: number): string {
	if (colors <= BYTE_COLORS) return Base64.encode(Uint8Array.from(pixels));
	let bytes = new Uint8Array(pixels.length * 2);
	for (let [index, number] of pixels.entries()) {
		bytes[index * 2] = number & 255;
		bytes[index * 2 + 1] = number >> 8;
	}
	return Base64.encode(bytes);
}

/**
 * Reads an object of drawings by name, each with `read`, stopping at the first that fails. The
 * pixel limit covers all of them together.
 */
export function readCollection<Item extends { pixelCount: number }>(
	value: unknown,
	names: ReadonlyArray<string>,
	maxPixels: number,
	read: (stored: unknown, maxPixels: number) => Result<Item, PixelArtError>,
): Result<Record<string, Item>, PixelArtError> {
	if (!isRecord(value)) return invalid("A collection is stored as an object of drawings");
	for (let name of names) {
		if (!Object.hasOwn(value, name)) return invalid(`The collection has no ${name}`);
	}
	let left = maxPixels;
	let items: [string, Item][] = [];
	for (let [name, stored] of Object.entries(value)) {
		let item = read(stored, left);
		if (isFailure(item)) return invalid(`${name}: ${item.error.message}`, { cause: item.error });
		left -= item.data.pixelCount;
		items.push([name, item.data]);
	}
	return success(Object.fromEntries(items));
}
