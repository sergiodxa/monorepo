/**
 * Simulation time. The clock counts whole minutes since the world was founded, on a calendar of
 * twelve 30-day months, so every month has the same length and a monthly system runs on an
 * exact multiple of the daily one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Minutes in an hour. */
export const HOUR = 60;

/** Minutes in a day. */
export const DAY = 24 * HOUR;

/** Minutes in a week. */
export const WEEK = 7 * DAY;

/** Minutes in a month: always 30 days. */
export const MONTH = 30 * DAY;

/** Minutes in a year: twelve months. */
export const YEAR = 12 * MONTH;

/** A moment on the simulation calendar, every field counted from 1 except hour and minute. */
export interface CalendarDate {
	year: number;
	month: number;
	day: number;
	hour: number;
	minute: number;
}

/** The calendar date `minutes` after the founding, which is year 1, month 1, day 1 at 00:00. */
export function toCalendar(minutes: number): CalendarDate {
	return {
		year: Math.floor(minutes / YEAR) + 1,
		month: Math.floor((minutes % YEAR) / MONTH) + 1,
		day: Math.floor((minutes % MONTH) / DAY) + 1,
		hour: Math.floor((minutes % DAY) / HOUR),
		minute: minutes % HOUR,
	};
}

/** The date as `Y3 M04 D12 08:00`, a fixed-width label for indicators and logs. */
export function formatCalendar(minutes: number): string {
	let date = toCalendar(minutes);
	let pad = (value: number) => String(value).padStart(2, "0");
	return `Y${date.year} M${pad(date.month)} D${pad(date.day)} ${pad(date.hour)}:${pad(date.minute)}`;
}
