/**
 * System-wide keyboard shortcuts, which run a command while another app is in front.
 * Each press sends the `command` event with `source: "global-shortcut"`, or opens the
 * command's `href` and brings the app forward when the config declares one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { Shortcut } from "../config.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * Runs `command` whenever `shortcut` (`"cmd+shift+space"`) is pressed, in any app, until
 * the app quits or it is unregistered; registering a combination again moves it to the new
 * command. Fails with `invalid` for a shortcut that does not parse and `taken` when
 * another app holds the combination.
 *
 * @example await shortcuts.register("cmd+shift+space", "quick-capture");
 */
export async function register(
	shortcut: Shortcut,
	command: string,
): Promise<Result<void, NativeError>> {
	return call("shortcuts", "register", { shortcut, command });
}

/**
 * Frees `shortcut`, whether `register()` or a `global` command declared it. Fails with
 * `invalid` for a shortcut that does not parse and `not-found` when none is registered.
 */
export async function unregister(shortcut: Shortcut): Promise<Result<void, NativeError>> {
	return call("shortcuts", "unregister", { shortcut });
}

/** Frees every global shortcut the app holds, the config's `global` commands included. */
export async function unregisterAll(): Promise<Result<void, NativeError>> {
	return call("shortcuts", "unregisterAll");
}
