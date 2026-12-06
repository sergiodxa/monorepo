/**
 * The app's windows: open another window or tab on an app path, and list, focus, move, size,
 * minimize, search, print or close one by the id it got when it opened. Ids count up
 * from 1 and are never reused while the app runs, so a stale id fails with `not-found`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { TitleBarStyle, Vibrancy } from "../config.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** One open window as `list()` reports it. */
export interface WindowInfo {
	id: number;
	title: string;
	/** The path and query the window shows on the app's origin. */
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
	/** The title bar style, in place of the config's `window.titleBar`. */
	titleBar?: TitleBarStyle;
	/** The material behind the page, in place of the config's `window.vibrancy`. */
	vibrancy?: Vibrancy;
	/**
	 * Opens as a tab: `true` beside the calling window (from the server, the window the user
	 * is working in), a window id beside that window.
	 */
	tab?: boolean | number;
}

/** A content size in points. */
export interface WindowSize {
	width: number;
	height: number;
}

/** A point on screen, in points from the primary display's top-left corner, y growing down. */
export interface WindowPosition {
	x: number;
	y: number;
}

/** A window's frame, title bar included, in the same top-left screen space as the `screen` module. */
export interface WindowBounds extends WindowPosition, WindowSize {}

/** How `find()` searches the page. */
export interface FindOptions {
	/** Searches toward the start of the page. */
	backwards?: boolean;
	/** Tells upper and lower case apart. */
	caseSensitive?: boolean;
	/**
	 * Continues from the other end once the search reaches one.
	 * @default true
	 */
	wraps?: boolean;
}

/** What `find()` found. */
export interface FindResult {
	matchFound: boolean;
}

/** How `printToPDF()` lays out the pages. */
export interface PDFOptions {
	/** Prints pages wider than tall. */
	landscape?: boolean;
}

/**
 * Opens a window on `path` (which starts with `/`), brings the app forward, and answers
 * the new window's id. Fails with `invalid` for any other path, `not-found` for a `tab`
 * id that is closed, and `disallowed` for a tab when the config sets `tabbing: "disallowed"`.
 *
 * @example await windows.open("/notes/1", { width: 480, height: 640 });
 * @example await windows.open("/notes/2", { tab: true });
 */
export async function open(
	path: string,
	options: OpenOptions = {},
): Promise<Result<number, NativeError>> {
	let { tab, ...rest } = options;
	if (typeof tab === "number")
		return call<number>("windows", "open", { path, ...rest, tabWith: tab });
	if (tab === true) return call<number>("windows", "open", { path, ...rest, tab });
	return call<number>("windows", "open", { path, ...rest });
}

/**
 * Merges every window into one window's tabs, gathered around window `id`, else the window
 * the user is working in. Fails with `disallowed` when the config disallows tabs.
 */
export async function mergeAll(id?: number): Promise<Result<void, NativeError>> {
	return call("windows", "mergeAll", id === undefined ? {} : { id });
}

/**
 * The ids of the windows in window `id`'s tab group, in tab order; a window with no tabs
 * answers only its own id. Fails with `not-found` for a closed window.
 */
export async function tabs(id: number): Promise<Result<number[], NativeError>> {
	return call<number[]>("windows", "tabs", { id });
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

/** Window `id`'s frame, title bar included. Fails with `not-found` for a closed window. */
export async function bounds(id: number): Promise<Result<WindowBounds, NativeError>> {
	return call<WindowBounds>("windows", "bounds", { id });
}

/**
 * Moves and sizes window `id`'s frame; each field left out keeps its value. Fails with
 * `invalid` for an empty change or a size that is not positive.
 *
 * @example await windows.setBounds(id, { x: 0, y: 25, width: 800 });
 */
export async function setBounds(
	id: number,
	change: Partial<WindowBounds>,
): Promise<Result<void, NativeError>> {
	return call("windows", "setBounds", { id, ...change });
}

/** Moves window `id`'s top-left corner to `position`, keeping its size. */
export async function setPosition(
	id: number,
	position: WindowPosition,
): Promise<Result<void, NativeError>> {
	return call("windows", "setBounds", { id, x: position.x, y: position.y });
}

/** Centers window `id` on its screen, a little above the middle as macOS places windows. */
export async function center(id: number): Promise<Result<void, NativeError>> {
	return call("windows", "center", { id });
}

/** Minimizes window `id` into the Dock. */
export async function minimize(id: number): Promise<Result<void, NativeError>> {
	return call("windows", "minimize", { id });
}

/** Brings window `id` back from the Dock, leaving focus where it is; a window already out stays put. */
export async function restore(id: number): Promise<Result<void, NativeError>> {
	return call("windows", "restore", { id });
}

/**
 * Marks window `id` as holding unsaved changes, which puts a dot in its close button and
 * beside its name in the Window menu. Fails with `not-found` for a closed window.
 */
export async function setDocumentEdited(
	id: number,
	edited: boolean,
): Promise<Result<void, NativeError>> {
	return call("windows", "setDocumentEdited", { id, edited });
}

/**
 * Shows the file at `path` as window `id`'s proxy icon beside the title, which drags the
 * file and Command-clicks to its folders; `null` removes it. Fails with `not-found` for a
 * missing file or a closed window.
 */
export async function setRepresentedFile(
	id: number,
	path: string | null,
): Promise<Result<void, NativeError>> {
	return call("windows", "setRepresentedFile", { id, path });
}

/** Keeps window `id` above other apps' windows while `on`, as a floating panel does. */
export async function setAlwaysOnTop(id: number, on: boolean): Promise<Result<void, NativeError>> {
	return call("windows", "setAlwaysOnTop", { id, on });
}

/**
 * Finds the next match of `text` in window `id`'s page, selecting it and scrolling it into
 * view; calling again with the same text moves to the following match. Fails with
 * `invalid` for empty text.
 *
 * @example let found = await windows.find(id, "invoice", { caseSensitive: true });
 */
export async function find(
	id: number,
	text: string,
	options: FindOptions = {},
): Promise<Result<FindResult, NativeError>> {
	return call<FindResult>("windows", "find", { id, text, ...options });
}

/**
 * Shows the print panel as a sheet on window `id` and answers whether the page was
 * printed, `false` when the user cancelled. Fails with `busy` while a sheet is open.
 */
export async function print(id: number): Promise<Result<boolean, NativeError>> {
	return call<boolean>("windows", "print", { id });
}

/**
 * Prints window `id`'s page to a PDF, paginated on the system's default paper size, and
 * answers the file as base64. Fails with `busy` while a sheet is open, `failed` when
 * WebKit produced no file.
 *
 * @example let pdf = await windows.printToPDF(id, { landscape: true });
 */
export async function printToPDF(
	id: number,
	options: PDFOptions = {},
): Promise<Result<string, NativeError>> {
	return call<string>("windows", "printToPDF", { id, ...options });
}
