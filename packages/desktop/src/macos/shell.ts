/**
 * Hands URLs and files to the apps macOS assigns them, reveals files in Finder, moves them
 * to the Trash, shares through the share picker and plays the alert sound. Paths may start
 * with `~`. Failures: `not-found` for a missing file or no app for a URL, `denied`, `invalid`
 * for a malformed argument, `failed` otherwise.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * Opens `url` in the app registered for its scheme (the browser, Mail, FaceTime…), failing
 * with `not-found` when no app handles the scheme. A `file:` URL fails with `invalid`, so a
 * link from page content never opens a local file; use `openPath` for files.
 */
export async function openExternal(url: string | URL): Promise<Result<void, NativeError>> {
	return call("shell", "openExternal", { url: String(url) });
}

/** How `openPath()` opens a file. */
export interface OpenPathOptions {
	/**
	 * Opens apps, executables, scripts, installers, Automator workflows and location files,
	 * which run code when opened and otherwise fail with `denied`.
	 * @default false
	 */
	allowApps?: boolean;
}

/**
 * Opens the file or folder at `path` in its default app. A path that would run code fails
 * with `denied` unless `allowApps` is set, so a path from page content never launches anything.
 *
 * @example await shell.openPath("~/Documents/plan.pdf");
 * @example await shell.openPath("/Applications/Notes.app", { allowApps: true });
 */
export async function openPath(
	path: string,
	options: OpenPathOptions = {},
): Promise<Result<void, NativeError>> {
	return call("shell", "openPath", { path, ...options });
}

/** Opens Finder with `paths` selected; one path or several in the same folder. */
export async function showInFinder(paths: string | string[]): Promise<Result<void, NativeError>> {
	return call("shell", "showInFinder", { paths: typeof paths === "string" ? [paths] : paths });
}

/** Moves `path` to the Trash and answers where it now is, so it can be put back. */
export async function trash(path: string): Promise<Result<string, NativeError>> {
	return call<string>("shell", "trash", { path });
}

/** Plays the system alert sound. */
export async function beep(): Promise<Result<void, NativeError>> {
	return call("shell", "beep");
}

/** What `share()` offers to the sharing services; at least one field is required. */
export interface ShareContent {
	text?: string;
	/** An absolute URL; `file:` URLs fail with `invalid`, so files go in `paths`. */
	url?: string | URL;
	/** Files to share; each must exist. */
	paths?: string[];
}

/** Where the share picker points, in CSS pixels from the page's top-left corner. */
export interface ShareAnchor {
	x?: number;
	y?: number;
}

/** The service the user picked, by its title (such as `"Messages"`), or `null` when dismissed. */
export interface ShareOutcome {
	service: string | null;
}

/**
 * Shows the macOS share picker over the calling page's window (the active one from the
 * server), pointing at `anchor` or the page's center. Fails with `invalid` for empty or
 * malformed content, `not-found` for a missing file, and `no-window` with no window open.
 */
export async function share(
	content: ShareContent,
	anchor: ShareAnchor = {},
): Promise<Result<ShareOutcome, NativeError>> {
	let { url, ...rest } = content;
	let sent: Record<string, unknown> = url === undefined ? rest : { ...rest, url: String(url) };
	return call<ShareOutcome>("shell", "share", { content: sent, anchor });
}
