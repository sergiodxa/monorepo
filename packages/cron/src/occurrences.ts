/**
 * The occurrence search. A schedule pinned to given hours is walked on the zone's
 * wall clock, so a daily 09:00 stays 09:00 across a daylight saving shift; one that
 * fires every hour is walked on absolute time, so it keeps its spacing instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CronFieldSet } from "./fields.js";
import type { WallClock, ZoneClock, ZonedParts } from "./time-zone.js";

import { daysInMonth, weekdayOf } from "./calendar.js";
import { zoneClock } from "./time-zone.js";

/**
 * How far the calendar walk may reach before giving up. Eight years is the widest
 * real gap (a February 29th schedule crossing a non-leap century, 2096 to 2104), so
 * twelve leaves room without letting a mistake spin.
 */
const MAX_SEARCH_YEARS = 12;

/**
 * Hard stop on loop turns, independent of the year horizon. Every turn moves the
 * search by at least a minute or a day, so this can only be reached by a bug.
 */
const MAX_ITERATIONS = 200_000;

/** One minute in milliseconds, the resolution every cron occurrence lands on. */
const MINUTE_MS = 60_000;

/** Every hour of the day as bits, the mask of an hour field that admits all 24. */
const ALL_HOURS = 0xff_ffff;

/**
 * Whether a date is one the schedule fires on, applying the rule that makes cron
 * surprising: when both day fields are restricted the date matches if *either* of
 * them does, and when only one is restricted the other is open and matches anything.
 *
 * @param fields - The parsed schedule.
 * @param wall - The date to test; only its calendar fields are read.
 * @returns `true` when the schedule can fire on that date.
 *
 * @example
 * // "0 0 13 * 5" fires on the 13th of a month and on every Friday.
 */
export function matchesDate(fields: CronFieldSet, wall: WallClock): boolean {
	if ((fields.monthMask & (1 << (wall.month - 1))) === 0) return false;

	let dayMatches = (fields.dayOfMonthMask & (1 << (wall.day - 1))) !== 0;
	if (!fields.dayOfWeekRestricted) return dayMatches;
	if (dayMatches && fields.dayOfMonthRestricted) return true;
	if (!dayMatches && !fields.dayOfMonthRestricted) return false;
	return (fields.dayOfWeekMask & (1 << weekdayOf(wall.year, wall.month, wall.day))) !== 0;
}

/**
 * Whether the schedule names a minute of the hour.
 *
 * @param fields - The parsed schedule.
 * @param minute - Minute of the hour, 0-59.
 * @returns `true` when the minute field admits it.
 */
function allowsMinute(fields: CronFieldSet, minute: number): boolean {
	if (minute < 30) return (fields.minuteMaskLow & (1 << minute)) !== 0;
	return (fields.minuteMaskHigh & (1 << (minute - 30))) !== 0;
}

/**
 * The lowest set bit of a mask at or above a bit.
 *
 * @param mask - Bits of allowed values.
 * @param bit - Inclusive lower bound, 0-30.
 * @returns The bit, or `-1` when none is set from there up.
 */
function lowestFrom(mask: number, bit: number): number {
	let rest = mask & (-1 << bit);
	return rest === 0 ? -1 : 31 - Math.clz32(rest & -rest);
}

/**
 * The highest set bit of a mask at or below a bit.
 *
 * @param mask - Bits of allowed values.
 * @param bit - Inclusive upper bound, 0-29.
 * @returns The bit, or `-1` when none is set from there down.
 */
function highestUpTo(mask: number, bit: number): number {
	let rest = mask & ((2 << bit) - 1);
	return rest === 0 ? -1 : 31 - Math.clz32(rest);
}

/**
 * Smallest minute the schedule names at or after a bound.
 *
 * @param fields - The parsed schedule.
 * @param bound - Inclusive lower bound, 0-59.
 * @returns The minute, or `-1` when the hour has none left.
 */
function firstMinuteFrom(fields: CronFieldSet, bound: number): number {
	if (bound < 30) {
		let low = lowestFrom(fields.minuteMaskLow, bound);
		if (low !== -1) return low;
		let high = lowestFrom(fields.minuteMaskHigh, 0);
		return high === -1 ? -1 : high + 30;
	}
	let high = lowestFrom(fields.minuteMaskHigh, bound - 30);
	return high === -1 ? -1 : high + 30;
}

/**
 * Largest minute the schedule names at or before a bound.
 *
 * @param fields - The parsed schedule.
 * @param bound - Inclusive upper bound, 0-59.
 * @returns The minute, or `-1` when the hour has none before it.
 */
function lastMinuteUpTo(fields: CronFieldSet, bound: number): number {
	if (bound >= 30) {
		let high = highestUpTo(fields.minuteMaskHigh, bound - 30);
		if (high !== -1) return high + 30;
		return highestUpTo(fields.minuteMaskLow, 29);
	}
	return highestUpTo(fields.minuteMaskLow, bound);
}

/**
 * Whether the minute an instant falls in is one the schedule fires in. Seconds are
 * ignored because cron resolves to minutes, and reading against the wall clock
 * means a repeated hour matches twice and a skipped one never matches.
 *
 * @param fields - The parsed schedule.
 * @param instant - Milliseconds since the epoch.
 * @param timeZone - IANA time zone name the wall clock is read in.
 * @returns `true` when every field matches, `false` for an unknown zone.
 */
export function matchesInstant(fields: CronFieldSet, instant: number, timeZone: string): boolean {
	let clock = zoneClock(timeZone);
	if (clock === null || !Number.isFinite(instant)) return false;
	let parts = emptyParts();
	clock.read(instant, parts);
	if (!allowsMinute(fields, parts.minute)) return false;
	if ((fields.hourMask & (1 << parts.hour)) === 0) return false;
	return matchesDate(fields, parts);
}

/**
 * A wall clock to read instants into, its fields overwritten by every read.
 *
 * @returns Zeroed fields, every one a small integer from the start.
 */
function emptyParts(): ZonedParts {
	return { year: 0, month: 0, day: 0, hour: 0, minute: 0, second: 0 };
}

/**
 * Whether the schedule fires in every hour of the day, the interval case that is
 * followed on absolute time: it runs through both passes of a repeated hour, loses
 * a skipped one, and keeps its spacing that way.
 *
 * @param fields - The parsed schedule.
 * @returns `true` when the hour field admits all 24 hours.
 */
function followsAbsoluteTime(fields: CronFieldSet): boolean {
	return fields.hourMask === ALL_HOURS;
}

/**
 * The first occurrence strictly after an instant.
 *
 * @param fields - The parsed schedule.
 * @param from - Milliseconds since the epoch; an occurrence exactly on it is past.
 * @param timeZone - IANA time zone name the schedule is evaluated in.
 * @returns The occurrence in milliseconds, or `null` when the zone is unknown, the
 * start is not a finite timestamp, or nothing matches inside the search horizon.
 *
 * @example
 * nextOccurrence(fields, Date.UTC(2026, 2, 7, 12), "America/New_York");
 */
export function nextOccurrence(
	fields: CronFieldSet,
	from: number,
	timeZone: string,
): number | null {
	let clock = zoneClock(timeZone);
	if (clock === null || !Number.isFinite(from)) return null;
	if (followsAbsoluteTime(fields)) return nextByMinute(fields, from, clock);
	return nextByWallClock(fields, from, clock);
}

/**
 * The last occurrence strictly before an instant.
 *
 * @param fields - The parsed schedule.
 * @param from - Milliseconds since the epoch; an occurrence exactly on it is not
 * returned, so `prev` and `next` never report the same instant for the same input.
 * @param timeZone - IANA time zone name the schedule is evaluated in.
 * @returns The occurrence in milliseconds, or `null` when the zone is unknown, the
 * start is not a finite timestamp, or nothing matches inside the search horizon.
 */
export function previousOccurrence(
	fields: CronFieldSet,
	from: number,
	timeZone: string,
): number | null {
	let clock = zoneClock(timeZone);
	if (clock === null || !Number.isFinite(from)) return null;
	if (followsAbsoluteTime(fields)) return previousByMinute(fields, from, clock);
	return previousByWallClock(fields, from, clock);
}

/**
 * Walk absolute time forward a minute at a time, skipping whole days the schedule
 * cannot fire on and, while the offset holds, the minutes up to the next one it names.
 * A schedule reaching here fires at least once an hour, so a matching day yields soon.
 *
 * @param fields - The parsed schedule.
 * @param from - Milliseconds since the epoch, exclusive.
 * @param clock - The zone's clock.
 * @returns The occurrence, or `null` when nothing matches inside the horizon.
 */
function nextByMinute(fields: CronFieldSet, from: number, clock: ZoneClock): number | null {
	let parts = emptyParts();
	clock.read(from, parts);

	let horizon = parts.year + MAX_SEARCH_YEARS;
	let cursor = Math.floor(from / MINUTE_MS) * MINUTE_MS + MINUTE_MS;

	for (let turn = 0; turn < MAX_ITERATIONS; turn++) {
		clock.read(cursor, parts);
		if (parts.year > horizon) return null;

		if (!matchesDate(fields, parts)) {
			let jump = startOfNextMatchingDay(fields, parts, clock, horizon);
			if (jump === null) return null;
			cursor = Math.max(jump, cursor + MINUTE_MS);
			continue;
		}

		let minute = firstMinuteFrom(fields, parts.minute);
		if (minute === parts.minute) return cursor;
		cursor += skippableMinutes(
			clock,
			cursor,
			minute === -1 ? 60 - parts.minute : minute - parts.minute,
		);
	}

	return null;
}

/**
 * How many minutes a walk may move at once: all of them when the offset at both ends is
 * the same, since no zone changes its clock twice within an hour, so every wall minute
 * between reads one after the other; one minute when the clock moves in between.
 *
 * @param clock - The zone's clock.
 * @param cursor - Where the walk stands.
 * @param minutes - How many minutes away the next candidate is, 1-60 either way.
 * @returns Milliseconds to move, signed like `minutes`.
 */
function skippableMinutes(clock: ZoneClock, cursor: number, minutes: number): number {
	let step = minutes * MINUTE_MS;
	if (minutes === 1 || minutes === -1) return step;
	if (clock.offset(cursor + step) === clock.offset(cursor)) return step;
	return minutes > 0 ? MINUTE_MS : -MINUTE_MS;
}

/**
 * Walk absolute time backward a minute at a time, skipping whole days the schedule
 * cannot fire on and, while the offset holds, the minutes back to the last one it names.
 *
 * @param fields - The parsed schedule.
 * @param from - Milliseconds since the epoch, exclusive.
 * @param clock - The zone's clock.
 * @returns The occurrence, or `null` when nothing matches inside the horizon.
 */
function previousByMinute(fields: CronFieldSet, from: number, clock: ZoneClock): number | null {
	let parts = emptyParts();
	clock.read(from, parts);

	let horizon = parts.year - MAX_SEARCH_YEARS;
	let cursor = Math.ceil(from / MINUTE_MS) * MINUTE_MS - MINUTE_MS;

	for (let turn = 0; turn < MAX_ITERATIONS; turn++) {
		clock.read(cursor, parts);
		if (parts.year < horizon) return null;

		if (!matchesDate(fields, parts)) {
			let jump = endOfPreviousMatchingDay(fields, parts, clock, horizon);
			if (jump === null) return null;
			cursor = Math.min(jump, cursor - MINUTE_MS);
			continue;
		}

		let minute = lastMinuteUpTo(fields, parts.minute);
		if (minute === parts.minute) return cursor;
		cursor += skippableMinutes(
			clock,
			cursor,
			minute === -1 ? -1 - parts.minute : minute - parts.minute,
		);
	}

	return null;
}

/**
 * The first instant of the next date the schedule can fire on, found on the calendar
 * rather than by stepping, so a yearly schedule skips the months in between at once.
 *
 * @param fields - The parsed schedule.
 * @param from - Wall-clock fields of where the search stands.
 * @param clock - The zone's clock.
 * @param horizon - Year past which to give up.
 * @returns Midnight of that date as an instant, or `null` past the horizon.
 */
function startOfNextMatchingDay(
	fields: CronFieldSet,
	from: WallClock,
	clock: ZoneClock,
	horizon: number,
): number | null {
	let cursor = wallClockOf(from);

	for (let turn = 0; turn < MAX_ITERATIONS; turn++) {
		if (allowsMonth(fields, cursor.month)) startOfNextDay(cursor);
		else startOfNextMonth(cursor);

		if (cursor.year > horizon) return null;
		if (matchesDate(fields, cursor)) return clock.instant(cursor);
	}

	return null;
}

/**
 * The last minute of the previous date the schedule can fire on.
 *
 * @param fields - The parsed schedule.
 * @param from - Wall-clock fields of where the search stands.
 * @param clock - The zone's clock.
 * @param horizon - Year before which to give up.
 * @returns That date's 23:59 as an instant, or `null` past the horizon.
 */
function endOfPreviousMatchingDay(
	fields: CronFieldSet,
	from: WallClock,
	clock: ZoneClock,
	horizon: number,
): number | null {
	let cursor = wallClockOf(from);

	for (let turn = 0; turn < MAX_ITERATIONS; turn++) {
		if (allowsMonth(fields, cursor.month)) endOfPreviousDay(cursor);
		else endOfPreviousMonth(cursor);

		if (cursor.year < horizon) return null;
		if (matchesDate(fields, cursor)) return lastInstantOfDay(cursor, clock);
	}

	return null;
}

/**
 * The last instant a date covers in a zone, taken as the next date's start minus
 * one minute. That reaches past both passes of a midnight clock set-back's doubled
 * final hour, so a backward walk resumed here picks up after the second pass.
 *
 * @param day - Wall-clock fields of the date; its time of day is ignored.
 * @param clock - The zone's clock.
 * @returns That date's final minute as an instant, or `null` for non-finite fields.
 */
function lastInstantOfDay(day: WallClock, clock: ZoneClock): number | null {
	let nextDay = wallClockOf(day);
	startOfNextDay(nextDay);
	let start = clock.instant(nextDay);
	if (start === null) return null;
	return start - MINUTE_MS;
}

/**
 * Walk the zone's wall clock forward until every field lines up, treating the
 * minute `from` falls in as a candidate. A wall time a jump skipped is carried
 * forward, so a day that had one restarts the walk at midnight.
 *
 * @param fields - The parsed schedule.
 * @param from - Milliseconds since the epoch, exclusive.
 * @param clock - The zone's clock.
 * @returns The occurrence, or `null` when nothing matches inside the horizon.
 */
function nextByWallClock(fields: CronFieldSet, from: number, clock: ZoneClock): number | null {
	let parts = emptyParts();
	clock.read(from, parts);

	let cursor = wallClockOf(parts);
	if (offsetMovedEarlierInDay(parts, from, clock)) {
		cursor.hour = 0;
		cursor.minute = 0;
	}
	let horizon = parts.year + MAX_SEARCH_YEARS;

	for (let turn = 0; turn < MAX_ITERATIONS; turn++) {
		if (cursor.year > horizon) return null;

		if (!allowsMonth(fields, cursor.month)) {
			startOfNextMonth(cursor);
			continue;
		}

		if (!matchesDate(fields, cursor)) {
			startOfNextDay(cursor);
			continue;
		}

		let hour = lowestFrom(fields.hourMask, cursor.hour);
		if (hour === -1) {
			startOfNextDay(cursor);
			continue;
		}
		if (hour !== cursor.hour) {
			cursor.hour = hour;
			cursor.minute = 0;
		}

		let minute = firstMinuteFrom(fields, cursor.minute);
		if (minute === -1) {
			startOfNextHour(cursor);
			continue;
		}
		cursor.minute = minute;

		let instant = clock.instant(cursor);
		if (instant === null) return null;
		if (instant > from) return instant;

		addMinute(cursor);
	}

	return null;
}

/**
 * Walk the zone's wall clock backward until every field lines up. The minute `from`
 * falls in is itself a candidate, accepted by the instant comparison below only
 * once it precedes `from`.
 *
 * @param fields - The parsed schedule.
 * @param from - Milliseconds since the epoch, exclusive.
 * @param clock - The zone's clock.
 * @returns The occurrence, or `null` when nothing matches inside the horizon.
 */
function previousByWallClock(fields: CronFieldSet, from: number, clock: ZoneClock): number | null {
	let parts = emptyParts();
	clock.read(from, parts);

	let cursor = wallClockOf(parts);
	let horizon = parts.year - MAX_SEARCH_YEARS;

	for (let turn = 0; turn < MAX_ITERATIONS; turn++) {
		if (cursor.year < horizon) return null;

		if (!allowsMonth(fields, cursor.month)) {
			endOfPreviousMonth(cursor);
			continue;
		}

		if (!matchesDate(fields, cursor)) {
			endOfPreviousDay(cursor);
			continue;
		}

		let hour = highestUpTo(fields.hourMask, cursor.hour);
		if (hour === -1) {
			endOfPreviousDay(cursor);
			continue;
		}
		if (hour !== cursor.hour) {
			cursor.hour = hour;
			cursor.minute = 59;
		}

		let minute = lastMinuteUpTo(fields, cursor.minute);
		if (minute === -1) {
			endOfPreviousHour(cursor);
			continue;
		}
		cursor.minute = minute;

		let instant = clock.instant(cursor);
		if (instant === null) return null;
		if (instant < from) return instant;

		subtractMinute(cursor);
	}

	return null;
}

/**
 * Whether the zone's offset changed between an instant's local midnight and the
 * instant itself. The midnight is approximated from elapsed minutes, which can
 * only make this answer `true` too readily, and that answer is always correct.
 *
 * @param parts - Zoned fields of `from`, for the minutes elapsed since midnight.
 * @param from - Milliseconds since the epoch.
 * @param clock - The zone's clock.
 * @returns `true` when the day is one whose clock moved before this instant.
 */
function offsetMovedEarlierInDay(parts: ZonedParts, from: number, clock: ZoneClock): boolean {
	let elapsed = (parts.hour * 60 + parts.minute) * MINUTE_MS;
	return clock.offset(from) !== clock.offset(from - elapsed);
}

/**
 * A mutable wall clock to walk, seconds dropped because occurrences land on minutes.
 *
 * @param parts - Wall-clock fields of where the walk starts.
 * @returns A fresh cursor the walk may overwrite.
 */
function wallClockOf(parts: WallClock): WallClock {
	return {
		year: parts.year,
		month: parts.month,
		day: parts.day,
		hour: parts.hour,
		minute: parts.minute,
	};
}

/**
 * Whether the schedule names a month.
 *
 * @param fields - The parsed schedule.
 * @param month - Month number, 1-12.
 * @returns `true` when the month field admits it.
 */
function allowsMonth(fields: CronFieldSet, month: number): boolean {
	return (fields.monthMask & (1 << (month - 1))) !== 0;
}

/** Advance a wall clock one minute, rolling hours, days, months, and years. */
function addMinute(cursor: WallClock): void {
	cursor.minute += 1;
	if (cursor.minute <= 59) return;
	cursor.minute = 0;
	cursor.hour += 1;
	if (cursor.hour <= 23) return;
	startOfNextDay(cursor);
}

/** Move a wall clock back one minute, rolling hours, days, months, and years. */
function subtractMinute(cursor: WallClock): void {
	cursor.minute -= 1;
	if (cursor.minute >= 0) return;
	cursor.minute = 59;
	cursor.hour -= 1;
	if (cursor.hour >= 0) return;
	cursor.hour = 23;
	previousDay(cursor);
}

/** Move to the first minute of the next hour, rolling into the next day. */
function startOfNextHour(cursor: WallClock): void {
	cursor.minute = 0;
	cursor.hour += 1;
	if (cursor.hour <= 23) return;
	startOfNextDay(cursor);
}

/** Move to the last minute of the previous hour, rolling into the previous day. */
function endOfPreviousHour(cursor: WallClock): void {
	cursor.minute = 59;
	cursor.hour -= 1;
	if (cursor.hour >= 0) return;
	cursor.hour = 23;
	previousDay(cursor);
}

/** Move to midnight of the next day, rolling into the next month and year. */
function startOfNextDay(cursor: WallClock): void {
	cursor.hour = 0;
	cursor.minute = 0;
	cursor.day += 1;
	if (cursor.day <= daysInMonth(cursor.year, cursor.month)) return;
	cursor.day = 1;
	cursor.month += 1;
	if (cursor.month <= 12) return;
	cursor.month = 1;
	cursor.year += 1;
}

/** Move to the last minute of the previous day, rolling back a month and year. */
function endOfPreviousDay(cursor: WallClock): void {
	cursor.hour = 23;
	cursor.minute = 59;
	previousDay(cursor);
}

/** Step the date back one day, keeping the time of day untouched. */
function previousDay(cursor: WallClock): void {
	cursor.day -= 1;
	if (cursor.day >= 1) return;
	cursor.month -= 1;
	if (cursor.month < 1) {
		cursor.month = 12;
		cursor.year -= 1;
	}
	cursor.day = daysInMonth(cursor.year, cursor.month);
}

/** Move to midnight of the first day of the next month, rolling the year. */
function startOfNextMonth(cursor: WallClock): void {
	cursor.hour = 0;
	cursor.minute = 0;
	cursor.day = 1;
	cursor.month += 1;
	if (cursor.month <= 12) return;
	cursor.month = 1;
	cursor.year += 1;
}

/** Move to the last minute of the last day of the previous month. */
function endOfPreviousMonth(cursor: WallClock): void {
	cursor.hour = 23;
	cursor.minute = 59;
	cursor.month -= 1;
	if (cursor.month < 1) {
		cursor.month = 12;
		cursor.year -= 1;
	}
	cursor.day = daysInMonth(cursor.year, cursor.month);
}
