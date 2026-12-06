/**
 * The `app` native module: what the app is and where it keeps files, quitting,
 * relaunching, hiding and focusing it, its light or dark appearance, which persists
 * across launches, whether it opens at login, its recent documents, and trackpad haptics.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** The running app and the system it runs on, read from its bundle. */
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
	architecture: "arm64" | "x86_64";
	/** The macOS version, as `major.minor.patch`. */
	systemVersion: string;
}

/** The appearance the app chose; `system` follows the user's light or dark setting. */
export type AppearanceSetting = "light" | "dark" | "system";

/**
 * A Force Touch trackpad tap: `alignment` for snapping into place, `levelChange` for
 * crossing a step such as a zoom level, `generic` for anything else.
 */
export type HapticPattern = "generic" | "alignment" | "levelChange";

/** The appearance the app draws in now, and the setting that produced it. */
export interface Appearance {
	dark: boolean;
	setting: AppearanceSetting;
}

/** Whether the app opens at login, as System Settings > General > Login Items shows it. */
export interface LoginItem {
	enabled: boolean;
	/** `requires-approval` waits on the user in System Settings; `not-found` means macOS cannot see the bundle. */
	status: "enabled" | "not-registered" | "requires-approval" | "not-found";
}

/** Folders the app reads and writes. */
export interface AppPaths {
	/** The home folder the app sees: its container's when sandboxed. */
	home: string;
	/** `~/Library/Application Support/<identifier>`, created when missing. */
	data: string;
	/** `~/Library/Caches/<identifier>`, created when missing; macOS may empty it. */
	caches: string;
	documents: string;
	downloads: string;
	desktop: string;
	temporary: string;
	/** The bundle's `Contents/Resources`, read-only. */
	resources: string;
}

/** The app's name, identifier, version and location, and the system's version. */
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

/** The appearance the app draws in now. */
export async function appearance(): Promise<Result<Appearance, NativeError>> {
	return call<Appearance>("app", "appearance");
}

/**
 * Draws the app light, dark or following the system, remembers the choice for later
 * launches, and answers the resulting appearance. A change between light and dark
 * also emits an `appearance` event.
 */
export async function setAppearance(
	setting: AppearanceSetting,
): Promise<Result<Appearance, NativeError>> {
	return call<Appearance>("app", "setAppearance", { setting });
}

/** Whether the app opens at login. */
export async function loginItem(): Promise<Result<LoginItem, NativeError>> {
	return call<LoginItem>("app", "loginItem");
}

/**
 * Turns opening at login on or off and answers the new state. Fails with
 * `requires-approval` when the user must allow it in System Settings, else `failed`.
 */
export async function setLoginItem(enabled: boolean): Promise<Result<LoginItem, NativeError>> {
	return call<LoginItem>("app", "setLoginItem", { enabled });
}

/** The folders the app reads and writes, its own data and caches folders created. */
export async function paths(): Promise<Result<AppPaths, NativeError>> {
	return call<AppPaths>("app", "paths");
}

/**
 * Adds the file at `path` to the app's recent documents, shown by the `recent` menu role
 * and the Dock menu. Fails with `not-found` when nothing exists there.
 */
export async function addRecentDocument(path: string): Promise<Result<void, NativeError>> {
	return call("app", "addRecentDocument", { path });
}

/** The recent documents' paths, the most recent first. */
export async function recentDocuments(): Promise<Result<string[], NativeError>> {
	return call<string[]>("app", "recentDocuments");
}

/** Empties the recent documents, as the Open Recent menu's "Clear Menu" does. */
export async function clearRecentDocuments(): Promise<Result<void, NativeError>> {
	return call("app", "clearRecentDocuments");
}
