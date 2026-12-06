/**
 * The macOS clipboard: plain text, HTML, PNG images and file paths on the general
 * pasteboard. `write` puts every format of one copy on it together, `formats()` says what
 * is there without reading it, and images cross as base64 PNG.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A kind of content the clipboard can hold, as `formats()` names it. */
export type ClipboardFormat = "text" | "html" | "image" | "files";

/**
 * One copy, in every format the receiving app may want. Apps without rich paste take
 * `text`, so give it beside `html` or `image`. `files` are paths, `~` included.
 */
export interface ClipboardContents {
	text?: string;
	html?: string;
	/** A base64 PNG. */
	image?: string;
	files?: string[];
}

/** The clipboard's plain text, or `null` when it holds none. */
export async function readText(): Promise<Result<string | null, NativeError>> {
	return call<string | null>("clipboard", "readText");
}

/** The clipboard's HTML, or `null` when nothing rich was copied. */
export async function readHTML(): Promise<Result<string | null, NativeError>> {
	return call<string | null>("clipboard", "readHTML");
}

/** The clipboard's image as base64 PNG, converted from whatever format was copied, or `null`. */
export async function readImage(): Promise<Result<string | null, NativeError>> {
	return call<string | null>("clipboard", "readImage");
}

/** The absolute paths of the files copied in Finder or another app, empty when there are none. */
export async function readFiles(): Promise<Result<string[], NativeError>> {
	return call<string[]>("clipboard", "readFiles");
}

/**
 * What the clipboard holds, in the order text, html, image, files, read from its types
 * alone, so checking for an image costs nothing even when a large one was copied.
 */
export async function formats(): Promise<Result<ClipboardFormat[], NativeError>> {
	return call<ClipboardFormat[]>("clipboard", "formats");
}

/**
 * Replaces the clipboard's contents with every format in `contents` at once. Fails with
 * `invalid` for an empty copy or an image that is not a base64 PNG, `not-found` for a
 * missing file, and `failed` when macOS refuses it; a failed write leaves the clipboard as it was.
 */
export async function write(contents: ClipboardContents): Promise<Result<void, NativeError>> {
	let args: Record<string, unknown> = {};
	for (let [key, value] of Object.entries(contents)) {
		if (value !== undefined) args[key] = value;
	}
	return call("clipboard", "write", args);
}

/** Replaces the clipboard's contents with `text`. */
export async function writeText(text: string): Promise<Result<void, NativeError>> {
	return write({ text });
}

/** Empties the clipboard. */
export async function clear(): Promise<Result<void, NativeError>> {
	return call("clipboard", "clear");
}

/** A number that grows every time any app writes to the clipboard. */
export async function changeCount(): Promise<Result<number, NativeError>> {
	return call<number>("clipboard", "changeCount");
}
