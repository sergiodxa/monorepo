/**
 * Calendar events and reminders through EventKit: list and add either, with dates as
 * ISO 8601 strings or `Date`s. Each kind asks the user for full access on first use when
 * the config declares `permissions.calendars` or `permissions.reminders`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A date sent to EventKit: a `Date`, an ISO 8601 string, or a `YYYY-MM-DD` day. */
export type DateInput = Date | string;

/** A calendar of events or a list of reminders. */
export interface Calendar {
	id: string;
	title: string;
	type: "events" | "reminders";
	/** `#rrggbb`. */
	color: string;
	/** Whether the app may add to it; subscribed and birthday calendars are read-only. */
	writable: boolean;
}

/** A calendar event, its dates as ISO 8601 strings. */
export interface CalendarEvent {
	id: string;
	title: string;
	start: string;
	end: string;
	allDay: boolean;
	location: string | null;
	notes: string | null;
	url: string | null;
	/** The id of the calendar it belongs to. */
	calendar: string | null;
}

/** A reminder, its due date as an ISO 8601 string. */
export interface Reminder {
	id: string;
	title: string;
	notes: string | null;
	due: string | null;
	completed: boolean;
	/** 0 for none, then 1 (highest) to 9 (lowest). */
	priority: number;
	/** The id of the reminders list it belongs to. */
	list: string | null;
}

/** What `events` takes. */
export interface EventsQuery {
	from: DateInput;
	to: DateInput;
	/** Calendar ids to read; every calendar without it. */
	calendars?: string[];
}

/** A new event; without `calendar` it goes to the user's default calendar. */
export interface NewEvent {
	title: string;
	start: DateInput;
	end: DateInput;
	allDay?: boolean;
	location?: string;
	notes?: string;
	url?: string;
	calendar?: string;
}

/** What `reminders` takes. */
export interface RemindersQuery {
	/** Answers completed reminders instead of the open ones. */
	completed?: boolean;
	/** List ids to read; every list without it. */
	lists?: string[];
}

/** A new reminder; without `list` it goes to the user's default list. */
export interface NewReminder {
	title: string;
	notes?: string;
	due?: DateInput;
	/** 0 for none, then 1 (highest) to 9 (lowest). */
	priority?: number;
	list?: string;
}

/** The user's event calendars, or reminders lists with `"reminders"`. */
export async function calendars(
	type: "events" | "reminders" = "events",
): Promise<Result<Calendar[], NativeError>> {
	return call<Calendar[]>("calendar", "calendars", { type });
}

/** Events overlapping `from`…`to`, earliest first. */
export async function events(query: EventsQuery): Promise<Result<CalendarEvent[], NativeError>> {
	let args: Record<string, unknown> = { from: iso(query.from), to: iso(query.to) };
	if (query.calendars !== undefined) args.calendars = query.calendars;
	return call<CalendarEvent[]>("calendar", "events", args);
}

/** Saves `event` and answers it as stored, with its id. */
export async function addEvent(event: NewEvent): Promise<Result<CalendarEvent, NativeError>> {
	let { calendar, start, end, ...rest } = event;
	let args: Record<string, unknown> = { ...rest, start: iso(start), end: iso(end) };
	if (calendar !== undefined) args.calendars = [calendar];
	return call<CalendarEvent>("calendar", "addEvent", args);
}

/** Open reminders, or completed ones with `completed: true`. */
export async function reminders(
	query: RemindersQuery = {},
): Promise<Result<Reminder[], NativeError>> {
	let args: Record<string, unknown> = {};
	if (query.completed !== undefined) args.completed = query.completed;
	if (query.lists !== undefined) args.calendars = query.lists;
	return call<Reminder[]>("calendar", "reminders", args);
}

/** Saves `reminder` and answers it as stored, with its id. */
export async function addReminder(reminder: NewReminder): Promise<Result<Reminder, NativeError>> {
	let { list, due, ...rest } = reminder;
	let args: Record<string, unknown> = { ...rest };
	if (due !== undefined) args.due = iso(due);
	if (list !== undefined) args.calendars = [list];
	return call<Reminder>("calendar", "addReminder", args);
}

/** A `Date` as an ISO 8601 string; a string passes through for Swift to parse. */
function iso(date: DateInput): string {
	return typeof date === "string" ? date : date.toISOString();
}
