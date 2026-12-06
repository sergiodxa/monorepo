/**
 * Handoff and search for what a window shows: `set()` makes the window's activity current,
 * so another device can continue it and Spotlight can suggest it, and `clear()` ends it.
 * Continuing one arrives as a `continue` event after the active window opened its path.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** What a window is doing, as Handoff and search describe it. */
export interface UserActivity {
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
	/** An `https:` page a device without the app opens in its browser. */
	url?: string;
}

/**
 * Makes `activity` the current one of window `id`, an `AppWindow`'s id, replacing any it
 * had; it is current whenever the window is key. Fails with `undeclared` for a type missing from the config's
 * `activities`, `invalid` for a bad path or url, `not-found` for a closed window.
 *
 * @example await activity.set(win.id, { type: "com.example.notes.note", title: note.title, path: `/notes/${note.id}` });
 */
export async function set(id: string, activity: UserActivity): Promise<Result<void, NativeError>> {
	return call("activity", "set", { id, ...activity });
}

/** Ends window `id`'s activity, so Handoff and search stop offering it. */
export async function clear(id: string): Promise<Result<void, NativeError>> {
	return call("activity", "clear", { id });
}
