/**
 * Calendars and reminders lists through EventKit: `list()` names them, and `events(id)` or
 * `reminders(id)` opens one to read, add, change and remove its items. Each kind asks the
 * user for access on first use when the config declares `permissions.calendars` or `.reminders`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationInput } from "@sdxc/duration";
import type { Result } from "@sdxc/result";

import { toMs } from "@sdxc/duration";
import { isFailure, success } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A date sent to EventKit: a `Date`, an ISO 8601 string, or a `YYYY-MM-DD` day. */
export type DateInput = Date | string;

/** Which items a calendar holds. */
export type CalendarType = "events" | "reminders";

/** A reminder's priority, as the Reminders app offers it. */
export type Priority = "high" | "medium" | "low" | "none";

/** A calendar of events or a list of reminders, as `list()` answers it. */
export interface CalendarInfo {
	id: string;
	title: string;
	type: CalendarType;
	/** `#rrggbb`. */
	color: string;
	/** Whether the app may change it; subscribed and birthday calendars are read-only. */
	writable: boolean;
	/** Where `events()` or `reminders()` without an id reads and adds. */
	isDefault: boolean;
}

/** A calendar event. An all-day event starts at local midnight of its first day. */
export interface CalendarEvent {
	/** Shared by every occurrence of a recurring event, which changes as a whole series. */
	id: string;
	title: string;
	start: Date;
	end: Date;
	allDay: boolean;
	location: string | null;
	notes: string | null;
	url: string | null;
	/** Milliseconds before `start` the first alarm fires. */
	alert: number | null;
	recurring: boolean;
	calendarId: string;
}

/** A reminder. An all-day reminder's `due` is local midnight of its day. */
export interface Reminder {
	id: string;
	title: string;
	notes: string | null;
	due: Date | null;
	/** Due on a day, with no time. */
	allDay: boolean;
	completed: boolean;
	completedAt: Date | null;
	priority: Priority;
	/** Milliseconds before `due` the first alarm fires. */
	alert: number | null;
	listId: string;
}

/** A new event. */
export interface NewEvent {
	title: string;
	start: DateInput;
	end: DateInput;
	allDay?: boolean;
	location?: string;
	notes?: string;
	url?: string;
	/** How long before `start` an alarm fires. */
	alert?: DurationInput;
}

/** The fields of an event to change; `null` clears an optional one. */
export interface EventChanges {
	title?: string;
	start?: DateInput;
	end?: DateInput;
	allDay?: boolean;
	location?: string | null;
	notes?: string | null;
	url?: string | null;
	alert?: DurationInput | null;
}

/** A new reminder. A `YYYY-MM-DD` `due` or `allDay: true` saves only its day. */
export interface NewReminder {
	title: string;
	notes?: string;
	due?: DateInput;
	allDay?: boolean;
	priority?: Priority;
	/** How long before `due` an alarm fires; it needs a `due`. */
	alert?: DurationInput;
}

/** The fields of a reminder to change; `null` clears an optional one. */
export interface ReminderChanges {
	title?: string;
	notes?: string | null;
	due?: DateInput | null;
	allDay?: boolean;
	priority?: Priority;
	completed?: boolean;
	alert?: DurationInput | null;
}

/** What `list()` takes. */
export interface ListOptions {
	/** Only calendars of this kind; every declared kind without it. */
	type?: CalendarType;
}

/** What `EventCalendar.list` takes. */
export interface EventsQuery {
	from: DateInput;
	to: DateInput;
	signal?: AbortSignal;
}

/** What `ReminderList.list` takes; the window reads due dates, or completion dates with `completed`. */
export interface RemindersQuery {
	/** Answers completed reminders instead of the open ones. */
	completed?: boolean;
	from?: DateInput;
	to?: DateInput;
	signal?: AbortSignal;
}

/**
 * One event calendar. Every call fails with `not-found` when the calendar or the event is
 * gone, and every change with `read-only` when the calendar takes none.
 */
export interface EventCalendar {
	/** Events overlapping `from`…`to`, earliest first. */
	list(query: EventsQuery): Promise<Result<CalendarEvent[], NativeError>>;
	/** Saves `event` and answers it as stored, with its id. */
	add(event: NewEvent): Promise<Result<CalendarEvent, NativeError>>;
	/** Applies `changes` and answers the event as stored. */
	update(id: string, changes: EventChanges): Promise<Result<CalendarEvent, NativeError>>;
	remove(id: string): Promise<Result<void, NativeError>>;
}

/**
 * One reminders list. Every call fails with `not-found` when the list or the reminder is
 * gone, and every change with `read-only` when the list takes none.
 */
export interface ReminderList {
	/** Open reminders, or completed ones with `completed: true`, soonest due first. */
	list(query?: RemindersQuery): Promise<Result<Reminder[], NativeError>>;
	/** Saves `reminder` and answers it as stored, with its id. */
	add(reminder: NewReminder): Promise<Result<Reminder, NativeError>>;
	/** Applies `changes` and answers the reminder as stored. */
	update(id: string, changes: ReminderChanges): Promise<Result<Reminder, NativeError>>;
	/** Marks the reminder done, as ticking it in Reminders does. */
	complete(id: string): Promise<Result<Reminder, NativeError>>;
	remove(id: string): Promise<Result<void, NativeError>>;
}

/** An event as Swift sends it, its dates as ISO 8601 strings. */
interface WireEvent extends Omit<CalendarEvent, "start" | "end"> {
	start: string;
	end: string;
}

/** A reminder as Swift sends it, its dates as ISO 8601 strings. */
interface WireReminder extends Omit<Reminder, "due" | "completedAt"> {
	due: string | null;
	completedAt: string | null;
}

/**
 * The user's calendars and reminders lists, of every kind the config declares.
 * @example let all = await calendar.list({ type: "reminders" });
 */
export async function list(
	options: ListOptions = {},
): Promise<Result<CalendarInfo[], NativeError>> {
	let args: Record<string, unknown> = {};
	if (options.type !== undefined) args.type = options.type;
	return call<CalendarInfo[]>("calendar", "list", args);
}

/**
 * Opens the event calendar `id`, or the user's default one without it. Opening is free;
 * a wrong or reminders-list id fails each call with `not-found`.
 * @example let work = calendar.events(id); await work.add({ title, start, end });
 */
export function events(id?: string): EventCalendar {
	let target: Record<string, unknown> = id === undefined ? {} : { calendar: id };
	return {
		async list({ from, to, signal }) {
			let args = { ...target, from: iso(from), to: iso(to) };
			let found = await call<WireEvent[]>("calendar", "listEvents", args, { signal });
			return isFailure(found) ? found : success(found.data.map(toEvent));
		},
		async add(event) {
			return eventReply(await call("calendar", "addEvent", { ...target, ...eventArgs(event) }));
		},
		async update(eventId, changes) {
			let args = { ...target, ...eventArgs(changes), id: eventId };
			return eventReply(await call("calendar", "updateEvent", args));
		},
		async remove(eventId) {
			return call("calendar", "removeEvent", { ...target, id: eventId });
		},
	};
}

/**
 * Opens the reminders list `id`, or the user's default one without it. Opening is free;
 * a wrong or event-calendar id fails each call with `not-found`.
 * @example await calendar.reminders().add({ title: "Call mom", due: "2026-12-08" });
 */
export function reminders(id?: string): ReminderList {
	let target: Record<string, unknown> = id === undefined ? {} : { calendar: id };
	return {
		async list({ completed, from, to, signal } = {}) {
			let args: Record<string, unknown> = { ...target };
			if (completed !== undefined) args.completed = completed;
			if (from !== undefined) args.from = iso(from);
			if (to !== undefined) args.to = iso(to);
			let found = await call<WireReminder[]>("calendar", "listReminders", args, { signal });
			return isFailure(found) ? found : success(found.data.map(toReminder));
		},
		async add(reminder) {
			let args = { ...target, ...reminderArgs(reminder) };
			return reminderReply(await call("calendar", "addReminder", args));
		},
		async update(reminderId, changes) {
			let args = { ...target, ...reminderArgs(changes), id: reminderId };
			return reminderReply(await call("calendar", "updateReminder", args));
		},
		async complete(reminderId) {
			let args = { ...target, completed: true, id: reminderId };
			return reminderReply(await call("calendar", "updateReminder", args));
		},
		async remove(reminderId) {
			return call("calendar", "removeReminder", { ...target, id: reminderId });
		},
	};
}

/** An event's fields as Swift reads them: dates as ISO strings, the alert in seconds. */
function eventArgs(event: EventChanges): Record<string, unknown> {
	let { start, end, alert, ...rest } = event;
	let args: Record<string, unknown> = { ...rest };
	if (start !== undefined) args.start = iso(start);
	if (end !== undefined) args.end = iso(end);
	if (alert !== undefined) args.alert = seconds(alert);
	return args;
}

/** A reminder's fields as Swift reads them; a `YYYY-MM-DD` due marks it all-day. */
function reminderArgs(reminder: ReminderChanges): Record<string, unknown> {
	let { due, alert, ...rest } = reminder;
	let args: Record<string, unknown> = { ...rest };
	if (due === null) args.due = null;
	if (due !== undefined && due !== null) {
		args.due = iso(due);
		if (typeof due === "string" && DAY.test(due)) args.allDay ??= true;
	}
	if (alert !== undefined) args.alert = seconds(alert);
	return args;
}

/** A date with no time, which EventKit reads as a day in the user's time zone. */
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A `Date` as an ISO 8601 string; a string passes through for Swift to parse. */
function iso(date: DateInput): string {
	return typeof date === "string" ? date : date.toISOString();
}

/** An alert as seconds before the item, `null` to clear it. */
function seconds(alert: DurationInput | null): number | null {
	return alert === null ? null : toMs(alert) / 1000;
}

/** Swift's event reply with `Date`s. */
function eventReply(reply: Result<WireEvent, NativeError>): Result<CalendarEvent, NativeError> {
	return isFailure(reply) ? reply : success(toEvent(reply.data));
}

/** Swift's reminder reply with `Date`s. */
function reminderReply(reply: Result<WireReminder, NativeError>): Result<Reminder, NativeError> {
	return isFailure(reply) ? reply : success(toReminder(reply.data));
}

/** Swift's event with its ISO strings read back as `Date`s. */
function toEvent(event: WireEvent): CalendarEvent {
	return { ...event, start: new Date(event.start), end: new Date(event.end) };
}

/** Swift's reminder with its ISO strings read back as `Date`s; a missing date stays `null`. */
function toReminder(reminder: WireReminder): Reminder {
	return {
		...reminder,
		due: reminder.due === null ? null : new Date(reminder.due),
		completedAt: reminder.completedAt === null ? null : new Date(reminder.completedAt),
	};
}
