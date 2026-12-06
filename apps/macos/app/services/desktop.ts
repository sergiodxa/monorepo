/**
 * What the notes app tells macOS when its notes change: the count on the dock icon and
 * the menu bar item, the latest notes in the widget and Spotlight, and a notification with
 * snooze and reply when the user asked for one. Outside the app every call fails quietly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeError } from "@sdxc/desktop/native";
import type { Result } from "@sdxc/result";

import {
	app as nativeApp,
	clipboard,
	dock,
	menu,
	notifications,
	settings,
	sound,
	spotlight,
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
		indexNotes(notes),
	]);
}

/** The Spotlight domain every note is indexed under, so one call clears them all. */
const SPOTLIGHT_DOMAIN = "notes";

/**
 * Lists `notes` in Spotlight, replacing what was indexed before. Each result opens the
 * note's page at its current place in the list, so the whole list is indexed again.
 */
export async function indexNotes(notes: Note[]): Promise<void> {
	await spotlight.removeAll(SPOTLIGHT_DOMAIN);
	if (notes.length === 0) return;
	await spotlight.index(
		notes.map((note, index) => ({
			id: `note-${note.id}`,
			title: noteTitle(note.body),
			description: note.body,
			path: routes.note.href({ index: String(index) }),
			domain: SPOTLIGHT_DOMAIN,
		})),
	);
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

/** The saved-note notification's buttons; the event names them by `id`. */
export const NOTE_ACTIONS = {
	snooze: { id: "snooze", title: "Remind Me in 10 Minutes", background: true },
	addLine: {
		id: "add-line",
		title: "Add a Line",
		background: true,
		reply: { placeholder: "Another line", button: "Add" },
	},
} satisfies Record<string, notifications.NotificationAction>;

/** How long Remind Me waits before showing the note again. */
const SNOOZE_SECONDS = 600;

/** The saved-note notification for `note`; its data carries the note's id and text back. */
function savedNotification(note: Note): notifications.NotificationOptions {
	return {
		id: `note-${note.id}`,
		title: "Note saved",
		body: note.body,
		data: { path: "/", note: String(note.id), body: note.body },
		actions: [NOTE_ACTIONS.snooze, NOTE_ACTIONS.addLine],
	};
}

/**
 * Notifies that `note` was saved when the "Notify" setting is on, offering to remind later
 * or add a line. The first time, macOS asks for permission; a refusal leaves it quiet.
 */
export async function notifySaved(note: Note): Promise<void> {
	let { notify } = await currentSettings();
	if (!notify || !(await mayNotify())) return;
	await notifications.show(savedNotification(note));
}

/** Shows the saved-note notification again in ten minutes, from the data the snoozed one carried. */
export async function remindLater(data: Record<string, string>): Promise<void> {
	let id = Number(data.note);
	if (!Number.isInteger(id) || data.body === undefined) return;
	await notifications.show({
		...savedNotification({ id, body: data.body }),
		title: "Reminder",
		delaySeconds: SNOOZE_SECONDS,
	});
}

/** A light tap on the trackpad and a quiet chime once a note is saved. */
export async function celebrateSaved(): Promise<void> {
	await Promise.all([nativeApp.haptic("levelChange"), sound.play("Glass", { volume: 0.4 })]);
}

/** The longest window or Spotlight title, so a long note does not stretch the title bar. */
const TITLE_LENGTH = 40;

/** The start of `body`, short enough for a title bar, a tab or a search result. */
export function noteTitle(body: string): string {
	let [line = ""] = body.split("\n");
	return line.length > TITLE_LENGTH ? `${line.slice(0, TITLE_LENGTH)}…` : line;
}

/**
 * Opens the note stored at `index` in a window of its own, titled with the note's start,
 * or with `tab` as a tab beside the window the user is working in.
 */
export async function openNoteWindow(
	note: Note,
	index: number,
	{ tab = false }: { tab?: boolean } = {},
): Promise<Result<number, NativeError>> {
	let path = routes.note.href({ index: String(index) });
	let title = noteTitle(note.body);
	if (tab) return windows.open(path, { title, tab: true });
	return windows.open(path, { title, width: 440, height: 320 });
}
