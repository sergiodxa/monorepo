/**
 * What the notes app tells macOS when its notes change: the count on the dock icon and
 * the menu bar item, the latest notes in the widget, and a notification when the user
 * asked for one. Outside the app every call answers `unavailable` and nothing happens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeError } from "@sdxc/desktop/native";
import type { Result } from "@sdxc/result";

import {
	clipboard,
	dock,
	menu,
	notifications,
	settings,
	widgets,
	windows,
} from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";

import type { Note } from "~/app/models/notes";

import app from "~/config/app";
import routes from "~/routes/web";

/** Every setting's value, typed from the app's declaration. */
type Settings = settings.SettingValues<settings.SettingsOf<typeof app>>;

/** The app's settings, typed from its declaration. */
export const SETTINGS = settings.typedSettings<typeof app>();

/** The declared defaults, which stand in when the settings cannot be read, such as in a test. */
const DEFAULT_SETTINGS = {
	order: app.settings.order.default,
	badge: app.settings.badge.default,
	notify: app.settings.notify.default,
	widgetRows: app.settings.widgetRows.default,
} satisfies Settings;

/** The current settings, or the declared defaults outside the app. */
async function currentSettings(): Promise<Settings> {
	let all = await SETTINGS.all();
	return isSuccess(all) ? { ...DEFAULT_SETTINGS, ...all.data } : DEFAULT_SETTINGS;
}

/** Notes in the order the "Show notes" setting picks, newest first by default. */
export async function ordered<Entry extends Note>(notes: Entry[]): Promise<Entry[]> {
	let { order } = await currentSettings();
	return order === "oldest" ? [...notes].reverse() : notes;
}

/** Brings the dock badge, the menu bar title, the Copy command and the widget in line with `notes`. */
export async function syncDesktop(notes: Note[]): Promise<void> {
	let { badge, widgetRows } = await currentSettings();
	let count = notes.length;
	await Promise.all([
		dock.setBadge(badge ? count : null),
		menu.setStatusTitle(count === 0 ? null : String(count)),
		menu.setCommandEnabled("copy-latest", count > 0),
		widgets.update("recent", {
			title: "Notes",
			value: String(count),
			caption: count === 1 ? "note" : "notes",
			rows: notes.slice(0, widgetRows).map((note) => ({ title: note.body })),
			href: "/",
		}),
	]);
}

/** Copies `body` to the clipboard, answering whether it was copied. */
export async function copyNote(body: string): Promise<boolean> {
	return isSuccess(await clipboard.writeText(body));
}

/** Whether notifications may show, asking macOS the first time it has no answer yet. */
async function mayNotify(): Promise<boolean> {
	let permission = await notifications.permission();
	if (isSuccess(permission) && permission.data === "not-determined") {
		permission = await notifications.requestPermission();
	}
	return isSuccess(permission) && permission.data !== "denied";
}

/**
 * Notifies that `body` was saved when the "Notify" setting is on. The first time, macOS
 * asks the user for permission; a refusal leaves notifications off without an error.
 */
export async function notifySaved(body: string): Promise<void> {
	let { notify } = await currentSettings();
	if (!notify || !(await mayNotify())) return;
	await notifications.show({ title: "Note saved", body, data: { path: "/" } });
}

/** The longest window title, so a long note does not stretch the title bar. */
const TITLE_LENGTH = 40;

/** Opens the note stored at `index` in a window of its own, titled with the note's start. */
export async function openNoteWindow(
	note: Note,
	index: number,
): Promise<Result<number, NativeError>> {
	let title = note.body.length > TITLE_LENGTH ? `${note.body.slice(0, TITLE_LENGTH)}…` : note.body;
	return windows.open(routes.note.href({ index: String(index) }), {
		title,
		width: 440,
		height: 320,
	});
}
