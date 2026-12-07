/**
 * Drives the window's native sections from a page or the server: select a tab, navigate it,
 * go back, badge it, and open a sheet whose `dismiss(value)` resolves the opener. During a
 * request a call acts on the view that sent it; elsewhere on the key window's selected tab.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NavigationTarget } from "../config.js";

import type { NativeError } from "./call.js";
import type { DesktopListenerOptions } from "./events.js";
import type { AppWindow } from "./windows.js";

import { call } from "./call.js";
import { on as onEvent } from "./events.js";

/**
 * Types tab keys once the app names them, so `select("archiv")` is a type error.
 *
 * @example declare module "@sdxc/desktop/macos/navigation" { interface NavigationTypes { tabs: "inbox" | "archive" } }
 */
// oxlint-disable-next-line typescript/no-empty-interface -- filled by module augmentation
export interface NavigationTypes {}

/** A key of the config's `window.navigation.tabs`, any string until {@link NavigationTypes} names them. */
export type TabKey = NavigationTypes extends { tabs: infer Key extends string } ? Key : string;

/** Where a path opens, as a config rule or `data-mac-open` names it. */
export type Target = Exclude<NavigationTarget, `tab:${string}`> | `tab:${TabKey}`;

/** A tab and the page it shows at the moment it is asked. */
export interface TabInfo {
	/** The id of the `AppWindow` the tab belongs to. */
	window: string;
	key: TabKey;
	/** The path and query the tab shows, or the one it reloads on after it was unloaded. */
	path: string;
	title: string;
	canGoBack: boolean;
	canGoForward: boolean;
	/** Whether its web view is loaded; an unloaded tab keeps its history to reload with. */
	loaded: boolean;
}

/** Which window a call acts on. */
export interface Scope {
	/** The window to act on, in place of the calling view's or the key window. */
	window?: AppWindow;
}

/** How {@link visit} picks the tab and the history entry. */
export interface VisitOptions extends Scope {
	/** Selects this tab and navigates it, whatever the path rules say. */
	tab?: TabKey;
	/** Replaces the current history entry instead of adding one. */
	replace?: boolean;
	/** Opens the path as this target, as `data-mac-open` does, whatever the path rules say. */
	open?: Target;
}

/** How {@link sheet} sizes the sheet and when it gives up. */
export interface SheetOptions extends Scope {
	/** Content width in points, in place of the rule's; give it with `height`. */
	width?: number;
	/** Content height in points, in place of the rule's; give it with `width`. */
	height?: number;
	/** Closes the sheet when aborted, and `sheet()` fails with `aborted`. */
	signal?: AbortSignal;
}

/** What happened to a tab or sheet, as {@link on} delivers it. */
export interface NavigationEvent {
	/**
	 * `select` when a tab is shown, `visit` when a tab or sheet lands on a path (client
	 * navigations included), `unload` when a background tab's web view was freed.
	 */
	state: "select" | "visit" | "unload";
	/** The id of the window the tab or sheet belongs to. */
	window: string;
	/** The tab, or `null` for a sheet. */
	tab: TabKey | null;
	path: string;
}

/** The tab the calling view belongs to (a sheet's window's selected tab), or the window's selected tab. */
export async function tab(options: Scope = {}): Promise<Result<TabInfo, NativeError>> {
	return call<TabInfo>("navigation", "tab", scope(options));
}

/** Every tab of the window, in the config's order, loaded or not. */
export async function tabs(options: Scope = {}): Promise<Result<TabInfo[], NativeError>> {
	return call<TabInfo[]>("navigation", "tabs", scope(options));
}

/**
 * Shows tab `key`, keeping its page and history; a tab shown for the first time opens on its
 * `href`, and an unloaded one reloads with its history. Fails with `not-found` for an unknown tab.
 *
 * @example await navigation.select("archive");
 */
export async function select(key: TabKey, options: Scope = {}): Promise<Result<void, NativeError>> {
	return call("navigation", "select", { ...scope(options), tab: key });
}

/**
 * Opens `path` where the path rules send it, from the calling view: a push or replace navigates
 * that tab or sheet, and a sheet opened this way returns nothing to anyone. `tab` and `open`
 * override the rules. Fails with `invalid` for a path without a leading `/`.
 *
 * @example await navigation.visit("/archive/12", { tab: "archive" });
 * @example await navigation.visit(`/notes/${id}`, { replace: true });
 */
export async function visit(
	path: string,
	options: VisitOptions = {},
): Promise<Result<void, NativeError>> {
	let { tab: key, replace, open } = options;
	let args: Record<string, unknown> = { ...scope(options), path };
	if (key !== undefined) args.tab = key;
	if (replace !== undefined) args.replace = replace;
	if (open !== undefined) args.open = open;
	return call("navigation", "visit", args);
}

/** Goes back in the calling view's history; answers `false` when there is nothing to go back to. */
export async function back(options: Scope = {}): Promise<Result<boolean, NativeError>> {
	return call<boolean>("navigation", "back", scope(options));
}

/** Goes forward in the calling view's history; answers `false` when there is nothing ahead. */
export async function forward(options: Scope = {}): Promise<Result<boolean, NativeError>> {
	return call<boolean>("navigation", "forward", scope(options));
}

/**
 * Opens `path` in a sheet on the calling view's window and answers the value the sheet's page
 * passes to {@link dismiss}. Fails with `cancelled` when the person closes it with Esc, `aborted`
 * when `signal` closes it, and `busy` while the calling view already has a sheet open.
 *
 * @template Value What the sheet dismisses with.
 * @example let edited = await navigation.sheet<{ saved: boolean }>(`/notes/${id}/edit`, { signal });
 */
export async function sheet<Value = unknown>(
	path: string,
	options: SheetOptions = {},
): Promise<Result<Value, NativeError>> {
	let { signal, width, height } = options;
	let args: Record<string, unknown> = { ...scope(options), path };
	if (width !== undefined) args.width = width;
	if (height !== undefined) args.height = height;
	return call<Value>("navigation", "sheet", args, { signal });
}

/**
 * Closes the sheet the call comes from (the sheet's page, or the server handling its request)
 * and resolves its opener's {@link sheet} with `value`. Fails with `not-found` outside a sheet.
 *
 * @example await navigation.dismiss({ saved: true });
 */
export async function dismiss(value?: unknown): Promise<Result<void, NativeError>> {
	return call("navigation", "dismiss", value === undefined ? {} : { value });
}

/**
 * Shows `value` on tab `key` in every window, or clears it with `null`.
 *
 * @example await navigation.setBadge("inbox", unread === 0 ? null : unread);
 */
export async function setBadge(
	key: TabKey,
	value: number | string | null,
): Promise<Result<void, NativeError>> {
	return call("navigation", "setBadge", { tab: key, value: value === null ? null : String(value) });
}

/**
 * Calls `listener` with each navigation event in `state`. Answers a function that stops listening.
 *
 * @example navigation.on("visit", ({ tab, path }) => track(tab, path), { signal });
 */
export function on(
	state: NavigationEvent["state"],
	listener: (event: NavigationEvent) => void,
	options: DesktopListenerOptions = {},
): () => void {
	let stop = onEvent(
		"navigation",
		(event) => {
			if (event.state !== state) return;
			if (options.once) stop();
			listener(event);
		},
		{ signal: options.signal },
	);
	return stop;
}

/** The window argument a call sends, empty for the calling view's window. */
function scope(options: Scope): Record<string, unknown> {
	return options.window === undefined ? {} : { window: options.window.id };
}
