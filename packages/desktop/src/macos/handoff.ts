/**
 * Handoff and search for what a window shows: `createActivity()` describes one activity type
 * once, and its `set()` makes a window's activity current, so another device can continue it
 * and Spotlight can suggest it. Continuing one opens its path, then emits `continue`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { AppWindow } from "./windows.js";

import { call, NativeError } from "./call.js";

/** An activity type and where its activities are offered. */
export interface ActivityOptions {
	/** One of the config's `activities`, such as `"com.example.notes.note"`. */
	type: string;
	/**
	 * Lists the activity in Spotlight while it is current.
	 * @default false
	 */
	search?: boolean;
	/**
	 * Offers the activity to the user's other devices through Handoff.
	 * @default true
	 */
	devices?: boolean;
}

/** What one page shows, as Handoff and search describe it. */
export interface ActivityContent {
	/** The name Handoff and search results show. */
	title: string;
	/** The app path continuing the activity opens, starting with `/`. */
	path: string;
	/** Words search matches the activity by, beside its title. */
	keywords?: string[];
	/** An `http:` or `https:` page a device without the app opens in its browser. */
	url?: string;
}

/** Which window an activity belongs to. */
export interface WindowOptions {
	/**
	 * The window to act on; a page's own window, or the window whose request the server is
	 * handling, when left out.
	 */
	window?: AppWindow;
}

/** Which window advertises the activity, and for how long. */
export interface SetOptions extends WindowOptions {
	/** Ends the activity when it aborts, unless a later `set` on the window replaced it. */
	signal?: AbortSignal;
}

/** One activity type, ready to advertise from any window. */
export interface Activity {
	readonly type: string;
	/**
	 * Makes `content` the window's current activity, replacing any it had; it is current
	 * whenever the window is key. Fails with `undeclared` for a type missing from the config's
	 * `activities`, `invalid` for a bad title, path or url, `not-found` for an unknown window.
	 */
	set(content: ActivityContent, options?: SetOptions): Promise<Result<void, NativeError>>;
	/** Ends the window's activity when it is of this type, so Handoff and search stop offering it. */
	clear(options?: WindowOptions): Promise<Result<void, NativeError>>;
}

/** What Swift answers to `set`: the window it used and the activity's token in it. */
interface SetReply {
	window: string;
	token: number;
}

/**
 * Describes an activity type once, so each page passes only what it shows.
 *
 * @example const NOTES = handoff.createActivity({ type: "com.example.notes.note", search: true });
 * @example await NOTES.set({ title: note.title, path: `/notes/${note.id}` }, { signal });
 */
export function createActivity({ type, search, devices }: ActivityOptions): Activity {
	let offered = {
		type,
		...(search === undefined ? {} : { search }),
		...(devices === undefined ? {} : { devices }),
	};
	return {
		type,
		set: (content, options) => set({ ...offered, ...content }, options),
		clear: ({ window } = {}) => call("handoff", "clear", { type, ...scope(window) }),
	};
}

/**
 * Sets the activity and ties its end to `signal`, by the token Swift gave it; an already
 * aborted signal fails with `aborted` before reaching Swift.
 */
async function set(
	activity: ActivityOptions & ActivityContent,
	{ signal, window }: SetOptions = {},
): Promise<Result<void, NativeError>> {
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

/** The window argument a call sends, empty for the calling page's window. */
function scope(window: AppWindow | undefined): { window?: string } {
	return window === undefined ? {} : { window: window.id };
}

/** The failure for a signal that aborted before the activity was set. */
function abortedError(): NativeError {
	return new NativeError("aborted", "handoff.set was aborted.");
}
