/**
 * Hands URLs and files to the apps macOS assigns them, reveals files in Finder, moves them
 * to the Trash and plays the alert sound. Paths may start with `~`. Failures: `not-found`
 * for a missing file, `denied`, `invalid` for a malformed argument, `failed` otherwise.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * Opens `url` in the app registered for its scheme (the browser, Mail, FaceTime…). A
 * `file:` URL fails with `invalid`, so a link from page content never opens a local file;
 * use `openPath` for files.
 */
export async function openExternal(url: string | URL): Promise<Result<void, NativeError>> {
	return call("shell", "openExternal", { url: String(url) });
}

/** Opens the file or folder at `path` in its default app. */
export async function openPath(path: string): Promise<Result<void, NativeError>> {
	return call("shell", "openPath", { path });
}

/** Opens Finder with `paths` selected. */
export async function showInFinder(paths: string[]): Promise<Result<void, NativeError>> {
	return call("shell", "showInFinder", { paths });
}

/** Moves `path` to the Trash and answers where it now is, so it can be put back. */
export async function trash(path: string): Promise<Result<string, NativeError>> {
	return call<string>("shell", "trash", { path });
}

/** Plays the system alert sound. */
export async function beep(): Promise<Result<void, NativeError>> {
	return call("shell", "beep");
}
