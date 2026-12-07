/**
 * What a note can turn into outside the app, or take in from it: a reminder in Reminders for
 * tomorrow morning, speech through the Mac's voice, or a contact picked from Contacts. Each answers a notice saying what happened or why
 * macOS refused, such as Reminders access turned off in System Settings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import * as calendar from "@sdxc/desktop/macos/calendar";
import * as contacts from "@sdxc/desktop/macos/contacts";
import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure } from "@sdxc/result";

import type { Note, NoteStore } from "~/app/models/notes";
import type { Notice } from "~/app/services/notice";

import { appendLine } from "~/app/services/capture";
import { noteTitle } from "~/app/services/desktop";
import { errorText } from "~/app/services/notice";

/** The hour of tomorrow a reminder is due at, in the Mac's time zone. */
const REMINDER_HOUR = 9;

/** Nine in the morning of the day after `now`. */
export function tomorrowMorning(now: Date = new Date()): Date {
	let due = new Date(now);
	due.setDate(due.getDate() + 1);
	due.setHours(REMINDER_HOUR, 0, 0, 0);
	return due;
}

/**
 * Adds `note` to Reminders, due tomorrow at nine, titled with its first line and holding
 * the whole text. macOS asks for Reminders access the first time.
 */
export async function remindTomorrow(note: Note, { t }: I18n, now?: Date): Promise<Notice> {
	let added = await calendar.reminders().add({
		title: noteTitle(note.body),
		notes: note.body,
		due: tomorrowMorning(now),
	});
	if (isFailure(added)) {
		return {
			kind: "warning",
			title: t("notices.remindersRefused"),
			body: errorText(t, added.error),
		};
	}
	return { kind: "tip", title: t("notices.remindersAdded"), body: t("notices.remindersDue") };
}

/** How a picked contact reads as a line of a note: the name, then an email or a phone number. */
function contactLine(contact: contacts.ContactWith<ContactField>): string {
	let name = contact.name || contact.organization;
	let [reach] = [...contact.emails, ...contact.phones];
	return reach === undefined ? name : `${name} (${reach.value})`;
}

/** The fields {@link mentionContact} reads from the picked contact. */
type ContactField = "name" | "organization" | "emails" | "phones";

/**
 * Shows the system contact picker and adds the picked contact to the end of `note`, with an
 * email or phone number when the card has one. Closing the picker answers `undefined`, and
 * `signal` closes it when the request is abandoned.
 */
export async function mentionContact(
	store: NoteStore,
	note: Note,
	intl: I18n,
	signal?: AbortSignal,
): Promise<Notice | undefined> {
	let { t } = intl;
	let fields: ContactField[] = ["name", "organization", "emails", "phones"];
	let picked = await contacts.select({ fields, signal });
	if (isFailure(picked)) {
		return { kind: "warning", title: t("notices.contactFailed"), body: errorText(t, picked.error) };
	}
	if (picked.data === null) return undefined;
	let line = contactLine(picked.data);
	let added = await appendLine(store, note.id, line, intl);
	if (isFailure(added)) {
		return { kind: "warning", title: t("notices.contactFailed"), body: errorText(t, added.error) };
	}
	return { kind: "tip", title: t("notices.contactAdded", { name: line }) };
}

/** The reading in progress, whose controller cuts it off when another starts or Stop is chosen. */
const READING: { controller?: AbortController } = {};

/**
 * Starts reading `body` aloud and answers at once, so the page comes back while the Mac
 * speaks; reading another note cuts the first one off.
 */
export async function readAloud(body: string): Promise<void> {
	READING.controller?.abort();
	let controller = new AbortController();
	READING.controller = controller;
	void speech.say(body, { signal: controller.signal });
}

/** Stops whatever the Mac is reading aloud. */
export async function stopReading(): Promise<void> {
	READING.controller?.abort();
	READING.controller = undefined;
}
