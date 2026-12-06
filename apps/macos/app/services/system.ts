/**
 * The app's own place in macOS, for the About page: its version, the Mac's power and
 * displays, appearance, launch at login, keeping the Mac awake, its data folder, updates and
 * the privacy pane of each permission.
 * Each control answers a notice saying what changed or why macOS refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Session } from "remix/session";

import { app, power, screen, shell, updates } from "@sdxc/desktop/native";
import { isFailure, isSuccess } from "@sdxc/result";

import type { Notice } from "~/app/services/notice";

import { changePermission } from "~/app/services/capabilities";

/** The site the About page links to, opened in the default browser. */
const REMIX_URL = "https://remix.run";

/** The session key holding the version an update check found, which shows the Install button. */
const UPDATE_KEY = "update-version";

/** The power assertion keeping the Mac awake, held by the server so every window sees it. */
const AWAKE: { id: number | undefined } = { id: undefined };

/** What the About page shows; a part macOS did not answer is `null`. */
export interface SystemStatus {
	info: app.AppInfo | null;
	power: power.PowerState | null;
	displays: screen.Display[] | null;
	/** Whether the app is keeping the Mac awake. */
	awake: boolean;
	appearance: app.AppearanceSetting | null;
	loginItem: app.LoginItem | null;
	dataFolder: string | null;
	/** The version a check found this session, which can be installed. */
	update: string | undefined;
}

/** Asks macOS for everything the About page shows, at once. */
export async function systemStatus(session: Session): Promise<SystemStatus> {
	let [info, appearance, loginItem, paths, powerState, displays] = await Promise.all([
		app.info(),
		app.appearance(),
		app.loginItem(),
		app.paths(),
		power.state(),
		screen.displays(),
	]);
	let update = session.get(UPDATE_KEY);
	return {
		info: isSuccess(info) ? info.data : null,
		power: isSuccess(powerState) ? powerState.data : null,
		displays: isSuccess(displays) ? displays.data : null,
		awake: AWAKE.id !== undefined,
		appearance: isSuccess(appearance) ? appearance.data.setting : null,
		loginItem: isSuccess(loginItem) ? loginItem.data : null,
		dataFolder: isSuccess(paths) ? paths.data.data : null,
		update: typeof update === "string" ? update : undefined,
	};
}

/** A refusal from macOS, as a notice. */
function refused(title: string, error: Error): Notice {
	return { kind: "warning", title, body: error.message };
}

/** Sets light, dark or the system's appearance for every window. */
async function setAppearance(value: string): Promise<Notice> {
	if (value !== "light" && value !== "dark" && value !== "system") {
		return { kind: "warning", title: "Pick light, dark or system" };
	}
	let set = await app.setAppearance(value);
	return isFailure(set)
		? refused("The appearance did not change", set.error)
		: { kind: "tip", title: `Appearance: ${value}` };
}

/** Turns launch at login on or off; macOS may ask for approval in System Settings. */
async function setLoginItem(enabled: boolean): Promise<Notice> {
	let set = await app.setLoginItem(enabled);
	if (isFailure(set)) return refused("Launch at login did not change", set.error);
	if (set.data.status === "requires-approval") {
		return { kind: "warning", title: "Approve Notes in System Settings › General › Login Items" };
	}
	return {
		kind: "tip",
		title: set.data.enabled ? "Notes opens at login" : "Notes no longer opens at login",
	};
}

/** Checks the update feed, keeping a found version for the Install button. */
async function checkForUpdates(session: Session): Promise<Notice> {
	let checked = await updates.check();
	if (isFailure(checked)) return refused("Could not check for updates", checked.error);
	if (!checked.data.available) return { kind: "tip", title: "Notes is up to date" };
	session.set(UPDATE_KEY, checked.data.version);
	return { kind: "tip", title: `Version ${checked.data.version} is available` };
}

/** Downloads and installs the update the last check found; the app relaunches on success. */
async function installUpdate(session: Session): Promise<Notice> {
	let installed = await updates.install();
	session.unset(UPDATE_KEY);
	return isFailure(installed)
		? refused("The update did not install", installed.error)
		: { kind: "tip", title: "Installing the update" };
}

/** Keeps the display awake until turned off again, or lets the Mac sleep as usual. */
async function setAwake(on: boolean): Promise<Notice> {
	if (!on) {
		if (AWAKE.id !== undefined) await power.allowSleep(AWAKE.id);
		AWAKE.id = undefined;
		return { kind: "tip", title: "The Mac sleeps as usual" };
	}
	if (AWAKE.id !== undefined) return { kind: "tip", title: "Notes is keeping the Mac awake" };
	let held = await power.preventSleep("display", "Notes is keeping the Mac awake");
	if (isFailure(held)) return refused("The Mac may still sleep", held.error);
	AWAKE.id = held.data;
	return { kind: "tip", title: "Notes is keeping the Mac awake" };
}

/** Opens the folder the app keeps its data in, in Finder. */
async function openDataFolder(): Promise<Notice | undefined> {
	let paths = await app.paths();
	if (isFailure(paths)) return refused("Could not find the data folder", paths.error);
	let opened = await shell.openPath(paths.data.data);
	return isFailure(opened) ? refused("Finder did not open", opened.error) : undefined;
}

/** Opens remix.run in the default browser. */
async function openWebsite(): Promise<Notice | undefined> {
	let opened = await shell.openExternal(REMIX_URL);
	return isFailure(opened) ? refused("The browser did not open", opened.error) : undefined;
}

/** Quits and opens the app again; a success ends this process before anything is shown. */
async function relaunch(): Promise<Notice | undefined> {
	let relaunched = await app.relaunch();
	return isFailure(relaunched) ? refused("Notes did not relaunch", relaunched.error) : undefined;
}

/** Each About page control by its posted `intent`, given the posted `value` and the session. */
const INTENTS: Record<string, (value: string, session: Session) => Promise<Notice | undefined>> = {
	appearance: (value) => setAppearance(value),
	"login-item": (value) => setLoginItem(value === "on"),
	awake: (value) => setAwake(value === "on"),
	"check-updates": (_value, session) => checkForUpdates(session),
	"install-update": (_value, session) => installUpdate(session),
	"data-folder": () => openDataFolder(),
	website: () => openWebsite(),
	relaunch: () => relaunch(),
	permission: (value) => changePermission(value),
};

/**
 * Runs the About page control `intent` with its posted `value`, answering what to tell the
 * user, or `undefined` when the result is visible on its own (Finder opening, a relaunch).
 */
export async function runSystemIntent(
	intent: string,
	value: string,
	session: Session,
): Promise<Notice | undefined> {
	let run = Object.hasOwn(INTENTS, intent) ? INTENTS[intent] : undefined;
	return run === undefined ? { kind: "warning", title: "Unknown control" } : run(value, session);
}
