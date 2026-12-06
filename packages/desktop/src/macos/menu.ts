/**
 * The app's menus at run time: enable, check or retitle a declared command in every menu
 * that shows it (menu bar, dock menu, menu bar item), and change the menu bar item's
 * title, SF Symbol and visibility, and pop a menu up over a window. Menus themselves are
 * declared in `defineApp()`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { MenuItemSpec } from "../config.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * Greys out (`false`) or restores (`true`) every item for `command`; its shortcut
 * follows. Fails with `not-found` when the config declares no such command.
 */
export async function setCommandEnabled(
	command: string,
	enabled: boolean,
): Promise<Result<void, NativeError>> {
	return call("menu", "setCommandEnabled", { command, enabled });
}

/** Shows or clears a checkmark beside every item for `command`. Fails with `not-found` for an undeclared command. */
export async function setCommandChecked(
	command: string,
	checked: boolean,
): Promise<Result<void, NativeError>> {
	return call("menu", "setCommandChecked", { command, checked });
}

/**
 * Retitles every item for `command` until the app quits. Fails with `not-found` for an
 * undeclared command and `invalid` for an empty label.
 */
export async function setCommandLabel(
	command: string,
	label: string,
): Promise<Result<void, NativeError>> {
	return call("menu", "setCommandLabel", { command, label });
}

/** Sets the menu bar item's title, or removes it with `null`. Fails with `not-found` when the app declares no `statusItem`. */
export async function setStatusTitle(title: string | null): Promise<Result<void, NativeError>> {
	return call("menu", "setStatusTitle", { title });
}

/**
 * Shows the SF Symbol `symbol` in the menu bar item, or removes the image with `null`.
 * Fails with `not-found` without a `statusItem` and `invalid` for a name SF Symbols lacks.
 */
export async function setStatusSymbol(symbol: string | null): Promise<Result<void, NativeError>> {
	return call("menu", "setStatusSymbol", { symbol });
}

/** Hides or shows the menu bar item. Fails with `not-found` when the app declares no `statusItem`. */
export async function setStatusVisible(visible: boolean): Promise<Result<void, NativeError>> {
	return call("menu", "setStatusVisible", { visible });
}

/** Where `popup()` opens its menu. */
export interface PopupOptions {
	/** CSS pixels from the left edge of the window's page, as `MouseEvent.clientX` measures. */
	x: number;
	/** CSS pixels from the top edge of the window's page, as `MouseEvent.clientY` measures. */
	y: number;
	/** The window to open over; the calling page's window, else the active one, when omitted. */
	window?: string;
}

/** What the person picked from a `popup()` menu. */
export interface PopupChoice {
	/** The chosen command's id, or `null` when the menu was dismissed or a link or role was chosen. */
	command: string | null;
}

/**
 * Pops up `items`, or the context menu the config declares under that name, at a point in
 * a window and resolves once it closes. A chosen command resolves the promise and is left
 * to the caller, so no `command` event is sent; links and roles run as usual. Fails with
 * `not-found` for an undeclared menu name or window id.
 *
 * @example let chosen = await menu.popup("note", { x: event.clientX, y: event.clientY });
 * @example await menu.popup([{ type: "command", command: "pin" }], { x: 10, y: 10, window: win.id });
 */
export async function popup(
	items: MenuItemSpec[] | string,
	options: PopupOptions,
): Promise<Result<PopupChoice, NativeError>> {
	let menu = typeof items === "string" ? { name: items } : { items };
	return call<PopupChoice>("menu", "popup", { ...menu, ...options });
}
