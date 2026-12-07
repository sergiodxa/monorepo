/**
 * The app's own place in macOS, for the About page: its version, the Mac's power and
 * displays, appearance, launch at login, keeping the Mac awake, its data folder, updates, a
 * screenshot of the display and the privacy pane of each permission.
 * Each control answers a notice saying what changed or why macOS refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Session } from "remix/session";

import * as app from "@sdxc/desktop/macos/app";
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as files from "@sdxc/desktop/macos/files";
import * as os from "@sdxc/desktop/macos/os";
import * as permissions from "@sdxc/desktop/macos/permissions";
import * as power from "@sdxc/desktop/macos/power";
import * as screen from "@sdxc/desktop/macos/screen";
import * as shell from "@sdxc/desktop/macos/shell";
import * as updates from "@sdxc/desktop/macos/updates";
import { isFailure, isSuccess } from "@sdxc/result";

import type { Notice } from "~/app/services/notice";

import { changePermission } from "~/app/services/capabilities";
import { failureNotice } from "~/app/services/notice";

/** The site the About page links to, opened in the default browser. */
const REMIX_URL = "https://remix.run";

/** The session key holding the version an update check found, which shows the Install button. */
const UPDATE_KEY = "update-version";

/** Aborting it lets the Mac sleep again; held by the server so every window sees it. */
const AWAKE: { hold: AbortController | undefined } = { hold: undefined };

/** What the About page shows; a part macOS did not answer is `null`. */
export interface SystemStatus {
	info: app.AppInfo | null;
	/** The macOS version and processor, as `15.2` and `arm64`. */
	mac: { version: string; arch: string } | null;
	power: power.PowerState | null;
	displays: screen.Display[] | null;
	/** Whether the app is keeping the Mac awake. */
	awake: boolean;
	appearance: app.AppearancePreference | null;
	openAtLogin: app.OpenAtLoginStatus | null;
	dataFolder: string | null;
	/** The version a check found this session, which can be installed. */
	update: string | undefined;
}

/** Asks macOS for everything the About page shows, at once. */
export async function systemStatus(session: Session): Promise<SystemStatus> {
	let [info, macosVersion, arch, appearance, openAtLogin, paths, powerState, displays] =
		await Promise.all([
			app.info(),
			os.macosVersion(),
			os.arch(),
			app.appearance.get(),
			app.openAtLogin.get(),
			app.paths(),
			power.state(),
			screen.displays(),
		]);
	let update = session.get(UPDATE_KEY);
	return {
		info: isSuccess(info) ? info.data : null,
		mac:
			isSuccess(macosVersion) && isSuccess(arch)
				? { version: macosVersion.data, arch: arch.data }
				: null,
		power: isSuccess(powerState) ? powerState.data : null,
		displays: isSuccess(displays) ? displays.data : null,
		awake: AWAKE.hold !== undefined,
		appearance: isSuccess(appearance) ? appearance.data.preference : null,
		openAtLogin: isSuccess(openAtLogin) ? openAtLogin.data.status : null,
		dataFolder: isSuccess(paths) ? paths.data.data : null,
		update: typeof update === "string" ? update : undefined,
	};
}

/** Sets light, dark or the system's appearance for every window. */
async function setAppearance(value: string, { t }: I18n): Promise<Notice> {
	if (value !== "light" && value !== "dark" && value !== "system") {
		return { kind: "warning", title: t("notices.pickAppearance") };
	}
	let set = await app.appearance.set(value);
	if (isFailure(set)) return failureNotice(t, t("notices.appearanceRefused"), set.error);
	let name = t(`about.appearance.values.${value}`);
	return { kind: "tip", title: t("notices.appearanceSet", { value: name }) };
}

/** Turns launch at login on or off; macOS may ask for approval in System Settings. */
async function setLoginItem(enabled: boolean, { t }: I18n): Promise<Notice> {
	let set = await app.openAtLogin.set(enabled);
	if (isFailure(set)) return failureNotice(t, t("notices.loginRefused"), set.error);
	if (set.data.status === "requires-approval") {
		return { kind: "warning", title: t("notices.loginApproval") };
	}
	return {
		kind: "tip",
		title: set.data.status === "enabled" ? t("notices.loginOn") : t("notices.loginOff"),
	};
}

/** Checks the update feed, keeping a found version for the Install button. */
async function checkForUpdates(session: Session, { t }: I18n): Promise<Notice> {
	let checked = await updates.check();
	if (isFailure(checked)) return failureNotice(t, t("notices.updatesRefused"), checked.error);
	if (!checked.data.available) return { kind: "tip", title: t("notices.upToDate") };
	session.set(UPDATE_KEY, checked.data.version);
	return { kind: "tip", title: t("notices.updateAvailable", { version: checked.data.version }) };
}

/** Downloads and installs the update the last check found; the app relaunches on success. */
async function installUpdate(session: Session, { t }: I18n): Promise<Notice> {
	let installed = await updates.install();
	session.unset(UPDATE_KEY);
	return isFailure(installed)
		? failureNotice(t, t("notices.installRefused"), installed.error)
		: { kind: "tip", title: t("notices.installing") };
}

/** Keeps the display awake until turned off again, or lets the Mac sleep as usual. */
async function setAwake(on: boolean, { t }: I18n): Promise<Notice> {
	if (!on) {
		AWAKE.hold?.abort();
		AWAKE.hold = undefined;
		return { kind: "tip", title: t("notices.sleeps") };
	}
	if (AWAKE.hold !== undefined) return { kind: "tip", title: t("notices.awake") };
	let hold = new AbortController();
	let held = await power.keepAwake("display", {
		reason: t("desktop.awakeReason"),
		signal: hold.signal,
	});
	if (isFailure(held)) return failureNotice(t, t("notices.awakeRefused"), held.error);
	AWAKE.hold = hold;
	return { kind: "tip", title: t("notices.awake") };
}

/** Opens the folder the app keeps its data in, in Finder. */
async function openDataFolder({ t }: I18n): Promise<Notice | undefined> {
	let paths = await app.paths();
	if (isFailure(paths)) return failureNotice(t, t("notices.folderMissing"), paths.error);
	let opened = await shell.openPath(paths.data.data);
	return isFailure(opened) ? failureNotice(t, t("notices.finderRefused"), opened.error) : undefined;
}

/** Opens remix.run in the default browser. */
async function openWebsite({ t }: I18n): Promise<Notice | undefined> {
	let opened = await shell.openExternal(REMIX_URL);
	return isFailure(opened)
		? failureNotice(t, t("notices.browserRefused"), opened.error)
		: undefined;
}

/** Quits and opens the app again; a success ends this process before anything is shown. */
async function relaunch({ t }: I18n): Promise<Notice | undefined> {
	let relaunched = await app.relaunch();
	return isFailure(relaunched)
		? failureNotice(t, t("notices.relaunchRefused"), relaunched.error)
		: undefined;
}

/**
 * Whether the app may capture the screen, asking macOS once when it never has. Screen
 * Recording answers only granted or denied, and a denial takes System Settings to undo.
 */
async function mayCapture(): Promise<boolean> {
	let state = await permissions.query("screenRecording");
	if (isSuccess(state) && state.data === "granted") return true;
	let asked = await permissions.request("screenRecording");
	return isSuccess(asked) && asked.data === "granted";
}

/**
 * Captures the display holding this window as a PNG and saves it where the save panel says.
 * Without Screen Recording it opens that privacy pane and says what to allow; a cancelled
 * panel answers `undefined`.
 */
async function saveScreenshot({ t }: I18n): Promise<Notice | undefined> {
	if (!(await mayCapture())) {
		await permissions.openSettings("screenRecording");
		return { kind: "warning", title: t("notices.screenshotDenied") };
	}
	let png = await screen.capture();
	if (isFailure(png)) return failureNotice(t, t("notices.screenshotFailed"), png.error);
	let path = await dialogs.save({
		message: t("dialogs.screenshotTitle"),
		suggestedName: t("dialogs.screenshotName"),
		types: ["png"],
	});
	if (isFailure(path)) return failureNotice(t, t("notices.screenshotFailed"), path.error);
	if (path.data === null) return undefined;
	let written = await files.write(path.data, png.data);
	if (isFailure(written)) return failureNotice(t, t("notices.screenshotFailed"), written.error);
	return {
		kind: "tip",
		title: t("notices.screenshotSaved"),
		body: t("notices.savedAs", { file: path.data.split("/").pop() ?? path.data }),
	};
}

/** Each About page control by its posted `intent`, given its `value`, the session and translator. */
const INTENTS: Record<
	string,
	(value: string, session: Session, intl: I18n) => Promise<Notice | undefined>
> = {
	appearance: (value, _session, intl) => setAppearance(value, intl),
	"login-item": (value, _session, intl) => setLoginItem(value === "on", intl),
	awake: (value, _session, intl) => setAwake(value === "on", intl),
	"check-updates": (_value, session, intl) => checkForUpdates(session, intl),
	"install-update": (_value, session, intl) => installUpdate(session, intl),
	"data-folder": (_value, _session, intl) => openDataFolder(intl),
	website: (_value, _session, intl) => openWebsite(intl),
	relaunch: (_value, _session, intl) => relaunch(intl),
	permission: (value, _session, intl) => changePermission(value, intl),
	screenshot: (_value, _session, intl) => saveScreenshot(intl),
};

/**
 * Runs the About page control `intent` with its posted `value`, answering what to tell the
 * user, or `undefined` when the result is visible on its own (Finder opening, a relaunch).
 */
export async function runSystemIntent(
	intent: string,
	value: string,
	session: Session,
	intl: I18n,
): Promise<Notice | undefined> {
	let run = Object.hasOwn(INTENTS, intent) ? INTENTS[intent] : undefined;
	return run === undefined
		? { kind: "warning", title: intl.t("notices.unknownControl") }
		: run(value, session, intl);
}
