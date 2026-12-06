/**
 * What a note can turn into outside the app: a reminder in Reminders for tomorrow morning,
 * or speech through the Mac's voice. Each answers a notice saying what happened or why
 * macOS refused, such as Reminders access turned off in System Settings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { calendar, speech } from "@sdxc/desktop/native";
import { isFailure } from "@sdxc/result";

import type { Note } from "~/app/models/notes";
import type { Notice } from "~/app/services/notice";

import { noteTitle } from "~/app/services/desktop";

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
export async function remindTomorrow(note: Note, now?: Date): Promise<Notice> {
	let added = await calendar.addReminder({
		title: noteTitle(note.body),
		notes: note.body,
		due: tomorrowMorning(now),
	});
	if (isFailure(added)) {
		return { kind: "warning", title: "Reminders refused", body: added.error.message };
	}
	return { kind: "tip", title: "Added to Reminders", body: "Due tomorrow at 9:00." };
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
