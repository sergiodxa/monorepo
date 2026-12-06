/**
 * The macOS clipboard: plain text, HTML and PNG images on the general pasteboard. Images
 * cross as base64 PNG, and `changeCount()` lets a caller tell whether anything was copied
 * since it last looked without reading the contents.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** The clipboard's plain text, or `null` when it holds none. */
export async function readText(): Promise<Result<string | null, NativeError>> {
	return call<string | null>("clipboard", "readText");
}

/** Replaces the clipboard's contents with `text`. Fails with `failed` when macOS refuses it. */
export async function writeText(text: string): Promise<Result<void, NativeError>> {
	return call("clipboard", "writeText", { text });
}

/** The clipboard's HTML, or `null` when nothing rich was copied. */
export async function readHTML(): Promise<Result<string | null, NativeError>> {
	return call<string | null>("clipboard", "readHTML");
}

/**
 * Replaces the clipboard's contents with `html`, plus `text` as the plain-text version
 * apps without rich paste receive.
 */
export async function writeHTML(html: string, text?: string): Promise<Result<void, NativeError>> {
	return call("clipboard", "writeHTML", text === undefined ? { html } : { html, text });
}

/** The clipboard's image as base64 PNG, converted from whatever format was copied, or `null`. */
export async function readImage(): Promise<Result<string | null, NativeError>> {
	return call<string | null>("clipboard", "readImage");
}

/** Replaces the clipboard's contents with a base64 PNG. Fails with `invalid` for anything else. */
export async function writeImage(png: string): Promise<Result<void, NativeError>> {
	return call("clipboard", "writeImage", { png });
}

/** Empties the clipboard. */
export async function clear(): Promise<Result<void, NativeError>> {
	return call("clipboard", "clear");
}

/** A number that grows every time any app writes to the clipboard. */
export async function changeCount(): Promise<Result<number, NativeError>> {
	return call<number>("clipboard", "changeCount");
}
