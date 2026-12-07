/**
 * What the notes app tells macOS when its notes change: the count on the dock icon and
 * the menu bar item, the latest notes in the widget and Spotlight, and a notification with
 * snooze and reply when the user asked for one. Outside the app every call fails quietly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeError } from "@sdxc/desktop/macos";
import type { I18n } from "@sdxc/i18n";
import type { Result } from "@sdxc/result";

import * as nativeApp from "@sdxc/desktop/macos/app";
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import * as dock from "@sdxc/desktop/macos/dock";
import * as menu from "@sdxc/desktop/macos/menu";
import * as notifications from "@sdxc/desktop/macos/notifications";
import * as permissions from "@sdxc/desktop/macos/permissions";
import * as settings from "@sdxc/desktop/macos/settings";
import * as sound from "@sdxc/desktop/macos/sound";
import * as spotlight from "@sdxc/desktop/macos/spotlight";
import * as widgets from "@sdxc/desktop/macos/widgets";
import * as windows from "@sdxc/desktop/macos/windows";
import { isSuccess } from "@sdxc/result";

import type { Note } from "~/app/models/notes";

import app from "~/config/app";
import { notificationKinds } from "~/config/notifications";
import settingset from "~/config/settings";
import widgetset from "~/config/widgets";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

/** The current settings, or the declared defaults outside the app. */
async function currentSettings(): Promise<settings.AllSettings> {
	let all = await settings.all();
	return isSuccess(all) ? all.data : settings.defaults(settingset);
}

/** Notes in the order the "Show notes" setting picks, newest first by default. */
export async function ordered<Entry extends Note>(notes: Entry[]): Promise<Entry[]> {
	let { order } = await currentSettings();
	return order === "oldest" ? [...notes].reverse() : notes;
}

/**
 * Brings the dock badge, the menu bar title, the Copy command and the widget in line with
 * `notes`, the widget's words in `intl`'s language.
 */
export async function syncDesktop(notes: Note[], { t }: I18n): Promise<void> {
	let { badge, widgetRows } = await currentSettings();
	let count = notes.length;
	await Promise.all([
		dock.setBadge(badge ? count : null),
		menu.updateStatusItem({ title: count === 0 ? null : String(count) }),
		menu.update({ name: "copy-latest" }, { enabled: count > 0 }),
		widgets.set(widgetset.recent, {
			title: t("desktop.widgetTitle"),
			value: count,
			caption: t("desktop.widgetCaption", { count }),
			rows: notes.slice(0, widgetRows).map((note) => ({ title: note.body })),
			href: "/",
		}),
		indexNotes(notes),
	]);
}

/** The notes' own Spotlight domain, which every indexing replaces as a whole. */
const SPOTLIGHT = spotlight.createIndex({ domain: "notes" });

/**
 * Lists `notes` in Spotlight in one batch, replacing what was indexed before; an empty list
 * clears the domain. Each result opens the note's page at its current place in the list.
 */
export async function indexNotes(notes: Note[]): Promise<void> {
	await SPOTLIGHT.replace(
		notes.map((note, index) => ({
			id: `note-${note.id}`,
			title: noteTitle(note.body),
			description: note.body,
			path: routes.note.href({ index: String(index) }),
		})),
	);
}

/** Copies `body` to the clipboard, answering whether it was copied. */
export async function copyNote(body: string): Promise<boolean> {
	return isSuccess(await clipboard.writeText(body));
}

/** Whether notifications may show, asking macOS the first time it has no answer yet. */
async function mayNotify(): Promise<boolean> {
	let state = await permissions.query("notifications");
	if (isSuccess(state) && state.data === "prompt")
		state = await permissions.request("notifications");
	return isSuccess(state) && state.data === "granted";
}

/** How long Remind Me waits before showing the note again. */
const SNOOZE_MS = 10 * 60 * 1000;

/**
 * Posts the saved-note notification for `note`, titled `title`, with its buttons in `intl`'s
 * language; reusing the note's id replaces an earlier one for the same note.
 */
async function postSaved(note: Note, title: string, intl: I18n, at?: Date): Promise<void> {
	let kinds = notificationKinds(intl);
	await notifications.createNotifications(kinds).show(kinds.saved, {
		id: `note-${note.id}`,
		title,
		body: note.body,
		data: { note: note.id, body: note.body },
		at,
	});
}

/**
 * Notifies that `note` was saved when the "Notify" setting is on, offering to remind later
 * or add a line. The first time, macOS asks for permission; a refusal leaves it quiet.
 */
export async function notifySaved(note: Note, intl: I18n): Promise<void> {
	let { notify } = await currentSettings();
	if (!notify || !(await mayNotify())) return;
	await postSaved(note, intl.t("desktop.saved"), intl);
}

/** Shows the saved-note notification for `note` again in ten minutes, as a reminder. */
export async function remindLater(note: Note, intl: I18n): Promise<void> {
	await postSaved(note, intl.t("desktop.reminder"), intl, new Date(Date.now() + SNOOZE_MS));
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
): Promise<Result<windows.AppWindow, NativeError>> {
	let path = routes.note.href({ index: String(index) });
	let title = noteTitle(note.body);
	if (tab) return windows.open(path, { title, tab: true });
	return windows.open(path, { title, width: 440, height: 320 });
}

/** A declared command the bundles label. */
type LabelledCommand = keyof typeof en.commands;

/** Whether the bundles carry a label for the declared command `id`. */
function isLabelled(id: string): id is LabelledCommand {
	return Object.hasOwn(en.commands, id);
}

/** The commands the app declares that the bundles label, whose menu labels follow the language. */
const COMMAND_IDS: LabelledCommand[] = Object.keys(app.commands ?? {}).filter(isLabelled);

/**
 * Relabels every declared menu command in `intl`'s language. The declaration's English labels
 * are what the menus show until this runs; a command the bundle lacks keeps its label.
 */
export async function relabelCommands({ t }: I18n): Promise<void> {
	await Promise.all(
		COMMAND_IDS.map((id) => menu.update({ name: id }, { label: t(`commands.${id}`) })),
	);
}
