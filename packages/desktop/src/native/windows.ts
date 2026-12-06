/**
 * The app's windows: open another window on an app path, and list, focus, close,
 * title, size or full-screen one by the id it got when it opened. Ids count up from
 * 1 and are never reused while the app runs, so a stale id fails with `not-found`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** One open window as `list()` reports it. */
export interface WindowInfo {
	id: number;
	title: string;
	/** The path and query the window shows on `app://local`. */
	path: string;
	/** Whether it is the key window, the one receiving keystrokes. */
	focused: boolean;
	/** Whether it is the main window, whose frame and full-screen state outlive a quit. */
	main: boolean;
}

/** How `open()` sizes and titles the new window. */
export interface OpenOptions {
	/** Content width in points; applied only together with `height`. */
	width?: number;
	/** Content height in points; applied only together with `width`. */
	height?: number;
	/** A title kept over the page's `<title>`. */
	title?: string;
}

/** A content size in points. */
export interface WindowSize {
	width: number;
	height: number;
}

/**
 * Opens a window on `path` (which starts with `/`), brings the app forward, and answers
 * the new window's id. Fails with `invalid` for any other path.
 *
 * @example await windows.open("/notes/1", { width: 480, height: 640 });
 */
export async function open(
	path: string,
	options: OpenOptions = {},
): Promise<Result<number, NativeError>> {
	return call<number>("windows", "open", { path, ...options });
}

/** Every open window, the first one opened first. */
export async function list(): Promise<Result<WindowInfo[], NativeError>> {
	return call<WindowInfo[]>("windows", "list");
}

/**
 * The window of the page that made the call. From the server bundle it is the window
 * the user is working in, else the first one, or `null` with no window open.
 */
export async function current(): Promise<Result<number | null, NativeError>> {
	return call<number | null>("windows", "current");
}

/** Brings window `id` forward, restoring it from the Dock. Fails with `not-found` for a closed window. */
export async function focus(id: number): Promise<Result<void, NativeError>> {
	return call("windows", "focus", { id });
}

/** Closes window `id`, as its close button does. Fails with `not-found` for a closed window. */
export async function close(id: number): Promise<Result<void, NativeError>> {
	return call("windows", "close", { id });
}

/**
 * Titles window `id` with `title`, kept over the page's `<title>` across navigations;
 * `null` hands the title back to the page. Fails with `not-found` for a closed window.
 */
export async function setTitle(
	id: number,
	title: string | null,
): Promise<Result<void, NativeError>> {
	return call("windows", "setTitle", { id, title });
}

/**
 * Resizes window `id`'s content area, keeping its top-left corner in place. Fails with
 * `invalid` for a size that is not positive, `not-found` for a closed window.
 */
export async function setSize(id: number, size: WindowSize): Promise<Result<void, NativeError>> {
	return call("windows", "setSize", { id, width: size.width, height: size.height });
}

/** Moves window `id` into full screen, or out of it. Fails with `not-found` for a closed window. */
export async function toggleFullScreen(id: number): Promise<Result<void, NativeError>> {
	return call("windows", "toggleFullScreen", { id });
}
