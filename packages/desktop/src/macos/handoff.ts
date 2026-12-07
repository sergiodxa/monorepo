/**
 * Handoff and search for what a window shows: `set()` makes the window's activity current,
 * so another device can continue it and Spotlight can suggest it, until `clear()` or its
 * `signal` ends it. Continuing one opens its path, then emits `continue`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { AppWindow } from "./windows.js";

import { call, NativeError } from "./call.js";

/** What a window is doing, as Handoff and search describe it. */
export interface HandoffActivity {
	/** One of the config's `activities`, such as `"com.example.notes.note"`. */
	type: string;
	/** The name Handoff and search results show. */
	title: string;
	/** The app path continuing the activity opens, starting with `/`. */
	path: string;
	/** Words search matches the activity by, beside its title. */
	keywords?: string[];
	/**
	 * Lists the activity in Spotlight while it is current.
	 * @default false
	 */
	searchable?: boolean;
	/**
	 * Offers the activity to the user's other devices.
	 * @default true
	 */
	handoff?: boolean;
	/** An `http:` or `https:` page a device without the app opens in its browser. */
	url?: string;
}

/** Which window advertises the activity, and for how long. */
export interface SetOptions extends HandoffActivity {
	/**
	 * The window to advertise from; a page's own window, or the window whose request the
	 * server is handling, when left out.
	 */
	window?: AppWindow;
	/** Ends the activity when it aborts, unless a later `set` on the window replaced it. */
	signal?: AbortSignal;
}

/** The window whose activity to end. */
export interface ClearOptions {
	/** The window to clear; the calling page's window when left out. */
	window?: AppWindow;
}

/** What Swift answers to `set`: the window it used and the activity's token in it. */
interface SetReply {
	window: string;
	token: number;
}

/**
 * Makes the activity the window's current one, replacing any it had; it is current whenever
 * the window is key. Fails with `undeclared` for a type missing from the config's
 * `activities`, `invalid` for a bad title, path or url, `not-found` for a closed or unknown
 * window, and `aborted` when `signal` aborted before the activity was set.
 *
 * @example await handoff.set({ type: "com.example.notes.note", title: note.title, path: `/notes/${note.id}`, signal });
 */
export async function set({
	signal,
	window,
	...activity
}: SetOptions): Promise<Result<void, NativeError>> {
	if (signal?.aborted) return failure(abortedError());
	let reply = await call<SetReply>("handoff", "set", { ...activity, ...scope(window) });
	if (isFailure(reply)) return reply;
	if (signal === undefined) return success(undefined);
	let { window: id, token } = reply.data;
	let end = () => void call("handoff", "clear", { window: id, token });
	if (signal.aborted) {
		end();
		return failure(abortedError());
	}
	signal.addEventListener("abort", end, { once: true });
	return success(undefined);
}

/** Ends the window's activity, so Handoff and search stop offering it. */
export async function clear({ window }: ClearOptions = {}): Promise<Result<void, NativeError>> {
	return call("handoff", "clear", scope(window));
}

/** The window argument a call sends, empty for the calling page's window. */
function scope(window: AppWindow | undefined): { window?: string } {
	return window === undefined ? {} : { window: window.id };
}

/** The failure for a signal that aborted before the activity was set. */
function abortedError(): NativeError {
	return new NativeError("aborted", "handoff.set was aborted.");
}
