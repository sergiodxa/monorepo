/**
 * Hands URLs and files to the apps macOS assigns them or the caller picks, names those
 * apps, reveals files in Finder, moves them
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
export async function openExternal(
	url: string | URL,
	options: OpenOptions = {},
): Promise<Result<void, NativeError>> {
	return call("shell", "openExternal", { url: String(url), ...options });
}

/** Which app `openExternal()` and `openPath()` use, and whether it comes forward. */
export interface OpenOptions {
	/**
	 * The bundle identifier of the app to open with, such as `"com.apple.TextEdit"`; an
	 * app that is not installed fails with `not-found`.
	 * @default the app macOS assigns
	 */
	app?: string;
	/**
	 * Leaves the app behind the current one.
	 * @default false
	 */
	background?: boolean;
}

/** How `openPath()` opens a file. */
export interface OpenPathOptions extends OpenOptions {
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
 * @example await shell.openPath("~/notes.md", { app: "com.microsoft.VSCode" });
 */
export async function openPath(
	path: string,
	options: OpenPathOptions = {},
): Promise<Result<void, NativeError>> {
	return call("shell", "openPath", { path, ...options });
}

/** The app that opens a URL or file. */
export interface AppInfo {
	/** The name Finder shows, such as `"Safari"`. */
	name: string;
	/** Its bundle identifier, which `openPath()` and `openExternal()` take as `app`. */
	identifier: string | null;
	/** Where the `.app` bundle is. */
	path: string;
}

/**
 * Answers the app that opens `target`, or `null` when none does, so a page can label a
 * button "Open in Xcode". A `URL` or a string with a scheme is a URL; any other string is a
 * path, failing with `not-found` when nothing is there.
 *
 * @example let app = await shell.appFor("~/Projects/app/Package.swift");
 * @example let browser = await shell.appFor("https://sdxc.dev");
 */
export async function appFor(target: string | URL): Promise<Result<AppInfo | null, NativeError>> {
	let args = isURL(target) ? { url: String(target) } : { path: target };
	return call<AppInfo | null>("shell", "appFor", args);
}

/** A `URL`, or a string starting with a scheme such as `https:` or `mailto:`. */
function isURL(target: string | URL): boolean {
	return typeof target !== "string" || /^[a-z][a-z\d+.-]*:/i.test(target);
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
