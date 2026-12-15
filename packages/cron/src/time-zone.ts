/**
 * The bridge between an instant and the wall clock a schedule is written against. Answers
 * come from `@sdxc/dates/zone`, cached per zone by the hour and located to the second where
 * a clock moves, so an occurrence search reads a wall clock with arithmetic alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { instantFromParts, isValidTimeZone, offsetMsAt, zonedParts } from "@sdxc/dates/zone";

/** Calendar fields a schedule matches on, as they read on a wall clock. */
export interface WallClock {
	year: number;
	month: number;
	day: number;
	hour: number;
	minute: number;
}

/** A wall clock plus the seconds a formatted instant also carries. */
export interface ZonedParts extends WallClock {
	second: number;
}

/** Milliseconds in an hour, the span every cached offset covers. */
const HOUR_MS = 3_600_000;

/** Milliseconds in a day. */
const DAY_MS = 86_400_000;

/**
 * The instants read with arithmetic: from three days into year 1 to three days before the
 * last instant a `Date` holds. Earlier years read through `@sdxc/dates/zone` itself, whose
 * formatter prints years before 1 without their era.
 */
const FAST_MIN = -62_135_596_800_000 + 3 * DAY_MS;

/** The latest instant read with arithmetic. */
const FAST_MAX = 8.64e15 - 3 * DAY_MS;

/** Zone names whose clock reads UTC at every instant, read without a cache at all. */
const UTC_NAMES = new Set(["UTC", "Etc/UTC", "GMT", "Etc/GMT"]);

/** How many hours of offsets one zone keeps before starting over, bounding its memory. */
const MAX_CACHED_HOURS = 8192;

/** How many zones keep a cache before every cache starts over. */
const MAX_CACHED_ZONES = 256;

/** A clock change inside a cached hour: the offset before it, at it and after. */
interface Transition {
	at: number;
	before: number;
	after: number;
}

/**
 * One zone's offsets, read once per hour from `@sdxc/dates/zone` and reused. An hour whose
 * start and end share an offset holds it throughout, since no zone moves its clock twice
 * within one hour; an hour that differs has its change located to the second.
 */
export class ZoneClock {
	/** The zone this clock reads, as the caller named it. */
	readonly timeZone: string;

	/** Whether the zone reads UTC at every instant, so every offset is zero. */
	readonly utc: boolean;

	/** Offsets of hours with no change inside, by hour index since the epoch. */
	private readonly steady = new Map<number, number>();

	/** The change inside each hour that has one, by hour index. */
	private readonly changes = new Map<number, Transition>();

	/** The hour last answered from `steady`, the one the next call most likely asks about. */
	private lastHour = Number.NaN;

	/** The offset of `lastHour`. */
	private lastOffset = 0;

	/**
	 * @param timeZone - An IANA zone name the runtime accepts.
	 */
	constructor(timeZone: string) {
		this.timeZone = timeZone;
		this.utc = UTC_NAMES.has(timeZone);
	}

	/**
	 * The zone's UTC offset at an instant, in milliseconds, exactly as `@sdxc/dates/zone`
	 * reads it.
	 *
	 * @param instant - Milliseconds since the epoch, finite.
	 * @returns The offset, positive east of Greenwich.
	 */
	offset(instant: number): number {
		let hour = Math.floor(instant / HOUR_MS);
		if (hour === this.lastHour) return this.lastOffset;
		if (instant < FAST_MIN || instant > FAST_MAX) return offsetMsAt(instant, this.timeZone);
		if (this.utc) return 0;

		let steady = this.steady.get(hour);
		if (steady !== undefined) {
			this.lastHour = hour;
			this.lastOffset = steady;
			return steady;
		}

		let change = this.changes.get(hour);
		if (change === undefined) {
			let found = this.learnHour(hour);
			if (found === null) return this.offset(instant);
			change = found;
		}
		return instant < change.at ? change.before : change.after;
	}

	/**
	 * Reads an hour's offsets and caches them: the offset when it holds all hour, or the
	 * change found by bisecting whole seconds, since clocks move on a second.
	 *
	 * @param hour - Hour index since the epoch.
	 * @returns The change inside the hour, or `null` once a steady offset is cached.
	 */
	private learnHour(hour: number): Transition | null {
		if (this.steady.size + this.changes.size >= MAX_CACHED_HOURS) {
			this.steady.clear();
			this.changes.clear();
		}

		let start = hour * HOUR_MS;
		let end = start + HOUR_MS;
		let before = offsetMsAt(start, this.timeZone);
		let after = offsetMsAt(end, this.timeZone);
		if (before === after) {
			this.steady.set(hour, before);
			return null;
		}

		let low = start;
		let high = end;
		while (high - low > 1000) {
			let middle = low + Math.floor((high - low) / 2000) * 1000;
			if (offsetMsAt(middle, this.timeZone) === before) low = middle;
			else high = middle;
		}
		let change: Transition = { at: high, before, after };
		this.changes.set(hour, change);
		return change;
	}

	/**
	 * Reads an instant's wall clock in this zone into `out`, the fields
	 * `@sdxc/dates/zone` would format, without allocating.
	 *
	 * @param instant - Milliseconds since the epoch, finite.
	 * @param out - The fields to overwrite.
	 */
	read(instant: number, out: ZonedParts): void {
		if (instant < FAST_MIN || instant > FAST_MAX) {
			let parts = zonedParts(instant, this.timeZone);
			out.year = parts.year;
			out.month = parts.month;
			out.day = parts.day;
			out.hour = parts.hour;
			out.minute = parts.minute;
			out.second = parts.second;
			return;
		}
		civilFromUtc(instant + this.offset(instant), out);
	}

	/**
	 * The instant a wall-clock time names in this zone, at zero seconds: an ambiguous time
	 * resolves to its first occurrence, and a skipped time is read with the offset before
	 * the jump, landing as far past it as it was into it.
	 *
	 * @param wall - Wall-clock fields, seconds assumed zero.
	 * @returns Milliseconds since the epoch, or `null` for non-finite fields.
	 */
	instant(wall: WallClock): number | null {
		let asUtc = utcFromCivil(wall.year, wall.month, wall.day, wall.hour, wall.minute);
		if (!(asUtc >= FAST_MIN + DAY_MS && asUtc <= FAST_MAX - DAY_MS)) {
			let instant = instantFromParts({ ...wall, second: 0, millisecond: 0 }, this.timeZone);
			return Number.isFinite(instant) ? instant : null;
		}
		if (this.utc) return asUtc;

		let before = this.offset(asUtc - DAY_MS);
		let earliest = Number.POSITIVE_INFINITY;
		let candidate = asUtc - before;
		if (candidate + this.offset(candidate) === asUtc) earliest = candidate;
		candidate = asUtc - this.offset(asUtc);
		if (candidate < earliest && candidate + this.offset(candidate) === asUtc) earliest = candidate;
		candidate = asUtc - this.offset(asUtc + DAY_MS);
		if (candidate < earliest && candidate + this.offset(candidate) === asUtc) earliest = candidate;
		return earliest === Number.POSITIVE_INFINITY ? asUtc - before : earliest;
	}
}

/** Every zone's clock, or `null` for a name the runtime rejects. */
const CLOCKS = new Map<string, ZoneClock | null>();

/**
 * The clock for a zone, built once and shared by every schedule evaluated in it.
 *
 * @param timeZone - IANA time zone name, usually from configuration.
 * @returns The zone's clock, or `null` when the runtime does not know the zone.
 */
export function zoneClock(timeZone: string): ZoneClock | null {
	let clock = CLOCKS.get(timeZone);
	if (clock !== undefined) return clock;
	if (CLOCKS.size >= MAX_CACHED_ZONES) CLOCKS.clear();
	clock = isValidTimeZone(timeZone) ? new ZoneClock(timeZone) : null;
	CLOCKS.set(timeZone, clock);
	return clock;
}

/**
 * Writes the proleptic Gregorian fields of a UTC millisecond count into `out`, by Howard
 * Hinnant's days-to-civil algorithm, so years 1-99 stay literal and nothing allocates.
 *
 * @param ms - Milliseconds since the epoch, read as a UTC wall clock.
 * @param out - The fields to overwrite.
 */
function civilFromUtc(ms: number, out: ZonedParts): void {
	let days = Math.floor(ms / DAY_MS);
	let time = ms - days * DAY_MS;
	let shifted = days + 719_468;
	let era = Math.floor(shifted / 146_097);
	let dayOfEra = shifted - era * 146_097;
	let yearOfEra = Math.floor(
		(dayOfEra -
			Math.floor(dayOfEra / 1460) +
			Math.floor(dayOfEra / 36_524) -
			Math.floor(dayOfEra / 146_096)) /
			365,
	);
	let dayOfYear =
		dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
	let monthIndex = Math.floor((5 * dayOfYear + 2) / 153);
	let month = monthIndex < 10 ? monthIndex + 3 : monthIndex - 9;
	out.year = yearOfEra + era * 400 + (month <= 2 ? 1 : 0);
	out.month = month;
	out.day = dayOfYear - Math.floor((153 * monthIndex + 2) / 5) + 1;
	out.hour = Math.floor(time / HOUR_MS);
	out.minute = Math.floor((time % HOUR_MS) / 60_000);
	out.second = Math.floor((time % 60_000) / 1000);
}

/**
 * The UTC millisecond count of proleptic Gregorian fields, the inverse of `civilFromUtc`,
 * with years 0-99 kept literal.
 *
 * @returns Milliseconds since the epoch at zero seconds, `NaN` for non-finite fields.
 */
function utcFromCivil(
	year: number,
	month: number,
	day: number,
	hour: number,
	minute: number,
): number {
	let shiftedYear = month <= 2 ? year - 1 : year;
	let era = Math.floor(shiftedYear / 400);
	let yearOfEra = shiftedYear - era * 400;
	let dayOfYear = Math.floor((153 * (month > 2 ? month - 3 : month + 9) + 2) / 5) + day - 1;
	let dayOfEra =
		yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
	let days = era * 146_097 + dayOfEra - 719_468;
	return days * DAY_MS + hour * HOUR_MS + minute * 60_000;
}

/**
 * Read an instant's calendar fields in a zone.
 *
 * @param instant - Milliseconds since the epoch.
 * @param timeZone - IANA time zone name.
 * @returns The zone's wall-clock fields, or `null` when the zone is unknown or the
 * instant is not a finite timestamp, so callers surface that instead of guessing.
 *
 * @example
 * zonedPartsOf(Date.UTC(2026, 2, 8, 7, 30), "America/New_York"); // 03:30 on Mar 8
 */
export function zonedPartsOf(instant: number, timeZone: string): ZonedParts | null {
	let clock = zoneClock(timeZone);
	if (clock === null || !Number.isFinite(instant)) return null;
	let parts: ZonedParts = { year: 0, month: 0, day: 0, hour: 0, minute: 0, second: 0 };
	clock.read(instant, parts);
	return parts;
}

/**
 * The zone's UTC offset at an instant, in milliseconds, positive east of
 * Greenwich. Derived from the formatted fields rather than a name, so historical
 * and half-hour offsets are handled without a table.
 *
 * @param instant - Milliseconds since the epoch.
 * @param timeZone - IANA time zone name.
 * @returns The offset in milliseconds, or `null` for an unknown zone or a non-finite instant.
 *
 * @example
 * offsetAt(Date.UTC(2026, 5, 15), "America/New_York"); // -14_400_000
 */
export function offsetAt(instant: number, timeZone: string): number | null {
	let clock = zoneClock(timeZone);
	if (clock === null || !Number.isFinite(instant)) return null;
	return clock.offset(instant);
}

/**
 * The instant a wall-clock time names in a zone, at zero seconds: an ambiguous time
 * (the hour a clock repeats) resolves to its first occurrence, and a skipped time is
 * read with the offset before the jump, landing as far past it as it was into it.
 *
 * @param wall - Wall-clock fields, seconds assumed zero.
 * @param timeZone - IANA time zone name.
 * @returns Milliseconds since the epoch, or `null` for an unknown zone or non-finite fields.
 *
 * @example
 * instantFromWallClock({ year: 2026, month: 11, day: 1, hour: 1, minute: 30 }, "America/New_York");
 */
export function instantFromWallClock(wall: WallClock, timeZone: string): number | null {
	let clock = zoneClock(timeZone);
	if (clock === null) return null;
	return clock.instant(wall);
}
