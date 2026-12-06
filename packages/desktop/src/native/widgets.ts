/**
 * The `widgets` native module: the server fills each widget `config.widgets` declares,
 * and the host stores the data where the widget extension reads it and asks WidgetKit to
 * redraw, so a widget shows the app's state even while the app is closed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WidgetData } from "../config.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * Stores `data` as what the widget of `kind` shows and redraws every placed copy of it.
 * Fails with `not-found` for a kind the config does not declare, `invalid` for a field of
 * the wrong type, and `failed` when the data cannot be written.
 *
 * @example await widgets.update("recent", { title: "Notes", value: String(count), href: "/notes" });
 */
export function update(kind: string, data: WidgetData): Promise<Result<void, NativeError>> {
	return call("widgets", "update", { kind, data });
}

/**
 * Redraws the widgets of `kind` from their stored data, or every widget of the app without
 * a kind. Fails with `not-found` for a kind the config does not declare.
 */
export function reload(kind?: string): Promise<Result<void, NativeError>> {
	return call("widgets", "reload", kind === undefined ? {} : { kind });
}

/** The kinds `config.widgets` declares, in order; empty for an app without widgets. */
export function kinds(): Promise<Result<string[], NativeError>> {
	return call<string[]>("widgets", "kinds");
}

/**
 * What the widget of `kind` shows now, or `null` before the first `update()`. Fails with
 * `not-found` for a kind the config does not declare.
 */
export async function current(kind: string): Promise<Result<WidgetData | null, NativeError>> {
	let result = await call<WidgetData | null | undefined>("widgets", "current", { kind });
	if (isFailure(result)) return result;
	return success(result.data ?? null);
}
