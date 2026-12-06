/**
 * Quick Look, the preview panel Finder opens with the space bar: images, PDFs, text,
 * audio and video shown without leaving the app, with the arrow keys paging between files.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** Which file `preview()` shows first. */
export interface PreviewOptions {
	/**
	 * The position in `paths` the panel opens on.
	 * @default 0
	 */
	index?: number;
}

/**
 * Opens the Quick Look panel on the files at `paths`; `~` expands to the home folder.
 * Fails with `invalid` for an empty list, `not-found` when a file is missing.
 *
 * @example await quickLook.preview([exported]);
 */
export async function preview(
	paths: string[],
	options: PreviewOptions = {},
): Promise<Result<void, NativeError>> {
	return call("quickLook", "preview", { paths, ...options });
}

/** Closes the Quick Look panel, if it is open. */
export async function close(): Promise<Result<void, NativeError>> {
	return call("quickLook", "close");
}
