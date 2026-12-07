/**
 * The `app` native module: what the app bundle is and where it keeps files, quitting,
 * relaunching, hiding and focusing it, its light or dark appearance, which persists
 * across launches, whether it opens at login, its recent documents, and trackpad haptics.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** The running app, read from its bundle; the Mac it runs on is the `os` module. */
export interface AppInfo {
	name: string;
	identifier: string;
	/** `CFBundleShortVersionString`. */
	version: string;
	/** `CFBundleVersion`. */
	build: string;
	/** The `.app` bundle's path. */
	path: string;
	executable: string;
	/** Whether the app runs in the App Sandbox, which limits `process` to bundled executables. */
	sandboxed: boolean;
}

/** The appearance the app chose; `system` follows the user's light or dark setting. */
export type AppearancePreference = "light" | "dark" | "system";

/**
 * A Force Touch trackpad tap: `alignment` for snapping into place, `levelChange` for
 * crossing a step such as a zoom level, `generic` for anything else.
 */
export type HapticPattern = "generic" | "alignment" | "levelChange";

/** The appearance the app draws in now, and the preference that produced it. */
export interface Appearance {
	dark: boolean;
	preference: AppearancePreference;
}

/**
 * Whether the app opens at login, as System Settings > General > Login Items shows it.
 * `requires-approval` waits on the user in System Settings, which `openAtLogin.openSettings()`
 * shows; `not-found` means macOS cannot see the bundle.
 */
export type OpenAtLoginStatus = "enabled" | "not-registered" | "requires-approval" | "not-found";

/** The state of opening at login. */
export interface OpenAtLogin {
	status: OpenAtLoginStatus;
}

/** Folders that belong to the app; the user's home and temporary folders are on `os`. */
export interface AppPaths {
	/** `~/Library/Application Support/<identifier>`, created when missing. */
	data: string;
	/** `~/Library/Caches/<identifier>`, created when missing; macOS may empty it. */
	caches: string;
	documents: string;
	downloads: string;
	desktop: string;
	/** The bundle's `Contents/Resources`, read-only. */
	resources: string;
}

/** The app's light or dark appearance. */
export interface AppearanceControl {
	/** The appearance the app draws in now. */
	get(): Promise<Result<Appearance, NativeError>>;
	/**
	 * Draws the app light, dark or following the system, remembers the choice for later
	 * launches, and answers the resulting appearance. A change between light and dark
	 * also emits an `appearance` event.
	 */
	set(preference: AppearancePreference): Promise<Result<Appearance, NativeError>>;
}

/** Whether the app opens when the user logs in. */
export interface OpenAtLoginControl {
	/** Whether the app opens at login now. */
	get(): Promise<Result<OpenAtLogin, NativeError>>;
	/**
	 * Turns opening at login on or off and answers the new state, `requires-approval` when
	 * the user must still allow it in System Settings. Fails with `failed` when macOS refuses.
	 */
	set(enabled: boolean): Promise<Result<OpenAtLogin, NativeError>>;
	/** Opens System Settings at Login Items, where the user approves or turns it off. */
	openSettings(): Promise<Result<void, NativeError>>;
}

/** The app's recent documents, shown by the `recent` menu role and the Dock menu. */
export interface RecentDocuments {
	/**
	 * Adds the file at `path`, most recent first. Fails with `not-found` when nothing exists there.
	 *
	 * @example await app.recentDocuments.add("~/Documents/plan.md");
	 */
	add(path: string): Promise<Result<void, NativeError>>;
	/** The paths, the most recent first. */
	list(): Promise<Result<string[], NativeError>>;
	/** Empties them, as the Open Recent menu's "Clear Menu" does. */
	clear(): Promise<Result<void, NativeError>>;
}

/** The bundle's name, identifier, version and location. */
export async function info(): Promise<Result<AppInfo, NativeError>> {
	return call<AppInfo>("app", "info");
}

/** Quits the app once the reply is sent, as the Quit menu item does. */
export async function quit(): Promise<Result<void, NativeError>> {
	return call("app", "quit");
}

/** Quits and opens the app again once this instance has exited. Fails with `failed` when it cannot schedule the relaunch. */
export async function relaunch(): Promise<Result<void, NativeError>> {
	return call("app", "relaunch");
}

/**
 * Taps the trackpad with `pattern`, felt only while a finger rests on a Force Touch
 * trackpad, so it confirms an action without replacing a visible change.
 *
 * @example await app.haptic("levelChange");
 */
export async function haptic(
	pattern: HapticPattern = "generic",
): Promise<Result<void, NativeError>> {
	return call("app", "haptic", { pattern });
}

/** Hides every window, as Cmd-H does. */
export async function hide(): Promise<Result<void, NativeError>> {
	return call("app", "hide");
}

/** Brings the app to the front with its active window key. */
export async function focus(): Promise<Result<void, NativeError>> {
	return call("app", "focus");
}

/** The app's folders, its own data and caches folders created. */
export async function paths(): Promise<Result<AppPaths, NativeError>> {
	return call<AppPaths>("app", "paths");
}

/**
 * The app's light or dark appearance.
 *
 * @example let result = await app.appearance.set("dark");
 */
export const appearance: AppearanceControl = {
	async get() {
		return call<Appearance>("app", "appearance");
	},
	async set(preference) {
		return call<Appearance>("app", "setAppearance", { preference });
	},
};

/**
 * Whether the app opens at login.
 *
 * @example let result = await app.openAtLogin.set(true);
 */
export const openAtLogin: OpenAtLoginControl = {
	async get() {
		return call<OpenAtLogin>("app", "openAtLogin");
	},
	async set(enabled) {
		return call<OpenAtLogin>("app", "setOpenAtLogin", { enabled });
	},
	async openSettings() {
		return call("app", "openLoginItemsSettings");
	},
};

/** The app's recent documents. */
export const recentDocuments: RecentDocuments = {
	async add(path) {
		return call("app", "addRecentDocument", { path });
	},
	async list() {
		return call<string[]>("app", "recentDocuments");
	},
	async clear() {
		return call("app", "clearRecentDocuments");
	},
};
