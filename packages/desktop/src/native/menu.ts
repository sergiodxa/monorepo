/**
 * The app's menus at run time: enable, check or retitle a declared command in every menu
 * that shows it (menu bar, dock menu, menu bar item), and change the menu bar item's
 * title, SF Symbol and visibility. Menus themselves are declared in `defineApp()`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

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
