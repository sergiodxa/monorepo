/**
 * Quick Look, the preview panel Finder opens with the space bar: images, PDFs, text,
 * audio and video shown without leaving the app, with the arrow keys paging between files.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure } from "@sdxc/result";

import { call, NativeError } from "./call.js";

/** Which file `preview()` shows first. */
export interface PreviewOptions {
	/**
	 * The position in `paths` the panel opens on, from 0 to the last file.
	 * @default 0
	 */
	index?: number;
}

/**
 * Opens the Quick Look panel on one file or a list of them; `~` expands to the home folder.
 * Fails with `invalid` for an empty list or an `index` outside it, `not-found` when a file
 * is missing.
 *
 * @example await quickLook.preview(exported);
 * @example await quickLook.preview([cover, manuscript], { index: 1 });
 */
export async function preview(
	paths: string | string[],
	options: PreviewOptions = {},
): Promise<Result<void, NativeError>> {
	let list = typeof paths === "string" ? [paths] : paths;
	let { index } = options;
	if (index !== undefined && (!Number.isInteger(index) || index < 0 || index >= list.length)) {
		return failure(
			new NativeError("invalid", `index ${index} is outside the ${list.length} files.`),
		);
	}
	return call("quickLook", "preview", { paths: list, ...options });
}

/** Closes the Quick Look panel, if it is open. */
export async function close(): Promise<Result<void, NativeError>> {
	return call("quickLook", "close");
}
