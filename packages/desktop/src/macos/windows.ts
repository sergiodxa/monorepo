/**
 * The app's windows: open another window or tab on an app path and get back an `AppWindow`
 * that titles, moves, sizes, navigates, searches, prints or closes it. Each window's `id` is
 * an opaque string that `windows.get(id)` turns back into a handle after a round trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { TitleBarStyle, Vibrancy } from "../config.js";

import { base64ToBuffer } from "../base64.js";

import type { NativeError } from "./call.js";
import type { DesktopEvents, DesktopListenerOptions } from "./events.js";

import { call } from "./call.js";
import { on as onEvent } from "./events.js";

/** What a window reports about itself at the moment `info()` asks. */
export interface WindowInfo {
	title: string;
	/** The path and query the window shows on the app's origin. */
	path: string;
	/** Whether it is the key window, the one receiving keystrokes. */
	focused: boolean;
	/** Whether it is the main window, whose frame and full-screen state outlive a quit. */
	main: boolean;
	minimized: boolean;
	fullScreen: boolean;
	alwaysOnTop: boolean;
	/** Whether the close button shows the unsaved-changes dot. */
	edited: boolean;
	/** The file the title bar's proxy icon stands for, or `null`. */
	file: string | null;
}

/** How `open()` sizes, titles and places the new window. */
export interface OpenOptions {
	/** Content width in points; give it with `height`. */
	width?: number;
	/** Content height in points; give it with `width`. */
	height?: number;
	/** A title kept over the page's `<title>`. */
	title?: string;
	/** The title bar style, in place of the config's `window.titleBar`. */
	titleBar?: TitleBarStyle;
	/** The material behind the page, in place of the config's `window.vibrancy`. */
	vibrancy?: Vibrancy;
	/**
	 * Opens as a tab: `true` beside the calling window (from the server, the window the user
	 * is working in), an `AppWindow` beside that window.
	 */
	tab?: boolean | AppWindow;
	/**
	 * Brings the app forward with the new window; `false` opens it behind whatever app is active.
	 * @default true
	 */
	activate?: boolean;
}

/** A window's frame, title bar included, in points from the primary display's top-left corner, y growing down. */
export interface WindowBounds {
	x: number;
	y: number;
	width: number;
	height: number;
}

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

/** How `printToPDF()` lays out the pages. */
export interface PDFOptions {
	/** Prints pages wider than tall. */
	landscape?: boolean;
}

/** What happened to a window, as `AppWindow.on` delivers it. */
export type WindowState = DesktopEvents["window"]["state"];

/**
 * One of the app's windows. The handle holds only the id, so it is cheap to build and stays
 * valid to keep; once the window closes every call fails with `not-found`.
 */
export class AppWindow {
	/** Opaque and unique for the app's run; store it and hand it to `windows.get()`. */
	readonly id: string;

	constructor(id: string) {
		this.id = id;
	}

	/** The window's title, path and state right now. */
	async info(): Promise<Result<WindowInfo, NativeError>> {
		return this.#call<WindowInfo>("info");
	}

	/** Loads `path` (which starts with `/`) in this window; fails with `invalid` for any other path. */
	async navigate(path: string): Promise<Result<void, NativeError>> {
		return this.#call("navigate", { path });
	}

	/** Reloads the page, as View › Reload does. */
	async reload(): Promise<Result<void, NativeError>> {
		return this.#call("reload");
	}

	/** Brings the window forward, out of the Dock when minimized, and the app with it. */
	async focus(): Promise<Result<void, NativeError>> {
		return this.#call("focus");
	}

	/** Closes the window, as its close button does. */
	async close(): Promise<Result<void, NativeError>> {
		return this.#call("close");
	}

	/** Titles the window, kept over the page's `<title>` across navigations; `null` hands it back to the page. */
	async setTitle(title: string | null): Promise<Result<void, NativeError>> {
		return this.#call("setTitle", { title });
	}

	/** The window's frame, title bar included. */
	async bounds(): Promise<Result<WindowBounds, NativeError>> {
		return this.#call<WindowBounds>("bounds");
	}

	/**
	 * Moves and sizes the frame; each field left out keeps its value. Fails with `invalid`
	 * for an empty change or a size that is not positive.
	 *
	 * @example await win.setBounds({ x: 0, y: 25, width: 800 });
	 */
	async setBounds(change: Partial<WindowBounds>): Promise<Result<void, NativeError>> {
		return this.#call("setBounds", change);
	}

	/** Centers the window on its screen, a little above the middle as macOS places windows. */
	async center(): Promise<Result<void, NativeError>> {
		return this.#call("center");
	}

	/** Minimizes the window into the Dock, or brings it back leaving focus where it is. */
	async setMinimized(minimized: boolean): Promise<Result<void, NativeError>> {
		return this.#call("setMinimized", { on: minimized });
	}

	/** Moves the window into full screen or out of it; asking for the state it is in changes nothing. */
	async setFullScreen(fullScreen: boolean): Promise<Result<void, NativeError>> {
		return this.#call("setFullScreen", { on: fullScreen });
	}

	/** Keeps the window above other apps' windows while `true`, as a floating panel does. */
	async setAlwaysOnTop(onTop: boolean): Promise<Result<void, NativeError>> {
		return this.#call("setAlwaysOnTop", { on: onTop });
	}

	/** Marks unsaved changes: a dot in the close button and beside the name in the Window menu. */
	async setEdited(edited: boolean): Promise<Result<void, NativeError>> {
		return this.#call("setEdited", { on: edited });
	}

	/**
	 * Shows `path`'s file as the proxy icon beside the title, which drags the file and
	 * Command-clicks to its folders; `null` removes it. Fails with `invalid` for a missing file.
	 */
	async setFile(path: string | null): Promise<Result<void, NativeError>> {
		return this.#call("setFile", { path });
	}

	/** The windows in this window's tab group, in tab order; a window with no tabs answers itself. */
	async tabs(): Promise<Result<AppWindow[], NativeError>> {
		let ids = await this.#call<string[]>("tabs");
		if (isFailure(ids)) return ids;
		return success(ids.data.map(get));
	}

	/**
	 * Gathers every window into this window's tabs, as Window › Merge All Windows does.
	 * Fails with `unavailable` when the config sets `window.tabbing: "disallowed"`.
	 */
	async mergeAllWindows(): Promise<Result<void, NativeError>> {
		return this.#call("mergeAllWindows");
	}

	/**
	 * Finds the next match of `text`, selecting it and scrolling it into view, and answers
	 * whether there was one; the same text again moves to the following match.
	 *
	 * @example let found = await win.find("invoice", { caseSensitive: true });
	 */
	async find(text: string, options: FindOptions = {}): Promise<Result<boolean, NativeError>> {
		return this.#call<boolean>("find", { text, ...options });
	}

	/**
	 * Shows the print panel as a sheet and answers whether the page was printed, `false` when
	 * the user cancelled. Fails with `busy` while a sheet is open.
	 */
	async print(): Promise<Result<boolean, NativeError>> {
		return this.#call<boolean>("print");
	}

	/**
	 * The page as a PDF paginated on the system's default paper size. Fails with `busy` while
	 * a sheet is open, `failed` when WebKit produced no file.
	 *
	 * @example let pdf = await win.printToPDF({ landscape: true });
	 */
	async printToPDF(options: PDFOptions = {}): Promise<Result<Uint8Array, NativeError>> {
		let pdf = await this.#call<string>("printToPDF", { ...options });
		if (isFailure(pdf)) return pdf;
		return success(new Uint8Array(base64ToBuffer(pdf.data)));
	}

	/**
	 * Calls `listener` each time this window reaches `state`; `resize` and `move` arrive once
	 * the window holds still. Answers a function that stops listening.
	 *
	 * @example win.on("close", () => drafts.discard(note), { once: true });
	 */
	on(state: WindowState, listener: () => void, options: DesktopListenerOptions = {}): () => void {
		let stop = onEvent(
			"window",
			(detail) => {
				if (String(detail.id) !== this.id || detail.state !== state) return;
				if (options.once) stop();
				listener();
			},
			{ signal: options.signal },
		);
		return stop;
	}

	async #call<Value = void>(
		method: string,
		args: Record<string, unknown> = {},
	): Promise<Result<Value, NativeError>> {
		return call<Value>("windows", method, { id: this.id, ...args });
	}
}

/**
 * Opens a window on `path` (which starts with `/`) and answers it. Fails with `invalid` for
 * any other path or a `width` without a `height`, `not-found` for a `tab` window that closed,
 * and `unavailable` for a tab when the config sets `window.tabbing: "disallowed"`.
 *
 * @example let win = await windows.open("/notes/1", { width: 480, height: 640 });
 * @example await windows.open("/notes/2", { tab: true, activate: false });
 */
export async function open(
	path: string,
	options: OpenOptions = {},
): Promise<Result<AppWindow, NativeError>> {
	let { tab, ...rest } = options;
	let args: Record<string, unknown> = { path, ...rest };
	if (tab instanceof AppWindow) args.tabWith = tab.id;
	else if (tab === true) args.tab = true;
	let id = await call<string>("windows", "open", args);
	if (isFailure(id)) return id;
	return success(get(id.data));
}

/**
 * The window a stored `id` names, built without asking the host; a closed window's handle
 * fails each call with `not-found`.
 */
export function get(id: string): AppWindow {
	return new AppWindow(id);
}

/** Every open window, the first one opened first. */
export async function list(): Promise<Result<AppWindow[], NativeError>> {
	let ids = await call<string[]>("windows", "list");
	if (isFailure(ids)) return ids;
	return success(ids.data.map(get));
}

/**
 * The window of the page that made the call. From the server bundle it is the window
 * the user is working in, else the first one, or `null` with no window open.
 */
export async function current(): Promise<Result<AppWindow | null, NativeError>> {
	let id = await call<string | null>("windows", "current");
	if (isFailure(id)) return id;
	return success(id.data === null ? null : get(id.data));
}
