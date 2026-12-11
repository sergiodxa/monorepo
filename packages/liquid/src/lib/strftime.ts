/**
 * Formats dates with the `strftime` directives Liquid's `date` filter takes, in the
 * runtime's local time or in the zone a date was written with. Flags `-` (no padding),
 * `_` (space padding), `0` (zero padding), `^` (upper case) and `#` (swapped case) apply.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Full weekday names, Sunday first. */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Full month names, January first. */
const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

/** Milliseconds in a day. */
const DAY = 86_400_000;

/** A fixed zone a date was written in: minutes east of UTC, and its name, if it had one. */
export interface Zone {
	offset: number;
	name: string;
}

/** The wall-clock fields of a moment in the zone it is formatted in. */
interface Parts {
	year: number;
	month: number;
	day: number;
	weekday: number;
	hours: number;
	minutes: number;
	seconds: number;
	milliseconds: number;
	offset: number;
	zone: string | null;
	date: Date;
}

/** One directive: its value, and the padding it takes by default. */
interface Field {
	value: string | number;
	width?: number;
	pad?: string;
}

/** Reads a moment's fields in `zone`, or in local time without one. */
function partsOf(date: Date, zone: Zone | undefined): Parts {
	if (zone) {
		let shifted = new Date(date.getTime() + zone.offset * 60_000);
		return {
			year: shifted.getUTCFullYear(),
			month: shifted.getUTCMonth(),
			day: shifted.getUTCDate(),
			weekday: shifted.getUTCDay(),
			hours: shifted.getUTCHours(),
			minutes: shifted.getUTCMinutes(),
			seconds: shifted.getUTCSeconds(),
			milliseconds: shifted.getUTCMilliseconds(),
			offset: zone.offset,
			zone: zone.name,
			date,
		};
	}
	return {
		year: date.getFullYear(),
		month: date.getMonth(),
		day: date.getDate(),
		weekday: date.getDay(),
		hours: date.getHours(),
		minutes: date.getMinutes(),
		seconds: date.getSeconds(),
		milliseconds: date.getMilliseconds(),
		offset: -date.getTimezoneOffset(),
		zone: null,
		date,
	};
}

/** The runtime's short name for its zone at a moment, such as `UTC` or `EST`. */
function localZoneName(date: Date): string {
	return (
		Intl.DateTimeFormat("en-US", { timeZoneName: "short" })
			.formatToParts(date)
			.find((part) => part.type === "timeZoneName")?.value ?? ""
	);
}

/** Day of the year, 0-based. */
function yearDay(parts: Parts): number {
	return (Date.UTC(parts.year, parts.month, parts.day) - Date.UTC(parts.year, 0, 1)) / DAY;
}

/** The ISO 8601 week-numbering year and week: weeks start on Monday, week 1 holds a Thursday. */
function isoWeek(parts: Parts): { year: number; week: number } {
	let thursday = new Date(Date.UTC(parts.year, parts.month, parts.day));
	thursday.setUTCDate(thursday.getUTCDate() + 3 - ((parts.weekday + 6) % 7));
	let year = thursday.getUTCFullYear();
	let week = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / DAY / 7) + 1;
	return { year, week };
}

/** The UTC offset as `+hhmm`, or `+hh:mm` with a separator. */
function offset(minutes: number, separator: string): string {
	let sign = minutes >= 0 ? "+" : "-";
	let absolute = Math.abs(minutes);
	let hours = String(Math.floor(absolute / 60)).padStart(2, "0");
	return `${sign}${hours}${separator}${String(absolute % 60).padStart(2, "0")}`;
}

/** The field a directive letter formats, or null for a letter it does not know. */
function field(letter: string, parts: Parts): Field | null {
	let { hours } = parts;
	switch (letter) {
		case "a":
			return { value: DAYS[parts.weekday]!.slice(0, 3) };
		case "A":
			return { value: DAYS[parts.weekday]! };
		case "b":
		case "h":
			return { value: MONTHS[parts.month]!.slice(0, 3) };
		case "B":
			return { value: MONTHS[parts.month]! };
		case "c":
			return { value: format(parts, "%a %b %e %H:%M:%S %Y") };
		case "C":
			return { value: Math.floor(parts.year / 100), width: 2 };
		case "d":
			return { value: parts.day, width: 2 };
		case "D":
		case "x":
			return { value: format(parts, "%m/%d/%y") };
		case "e":
			return { value: parts.day, width: 2, pad: " " };
		case "F":
			return { value: format(parts, "%Y-%m-%d") };
		case "g":
			return { value: isoWeek(parts).year % 100, width: 2 };
		case "G":
			return { value: isoWeek(parts).year };
		case "H":
			return { value: hours, width: 2 };
		case "I":
			return { value: hours % 12 || 12, width: 2 };
		case "j":
			return { value: yearDay(parts) + 1, width: 3 };
		case "k":
			return { value: hours, width: 2, pad: " " };
		case "l":
			return { value: hours % 12 || 12, width: 2, pad: " " };
		case "L":
			return { value: parts.milliseconds, width: 3 };
		case "m":
			return { value: parts.month + 1, width: 2 };
		case "M":
			return { value: parts.minutes, width: 2 };
		case "n":
			return { value: "\n" };
		case "p":
			return { value: hours < 12 ? "AM" : "PM" };
		case "P":
			return { value: hours < 12 ? "am" : "pm" };
		case "r":
			return { value: format(parts, "%I:%M:%S %p") };
		case "R":
			return { value: format(parts, "%H:%M") };
		case "s":
			return { value: Math.floor(parts.date.getTime() / 1000) };
		case "S":
			return { value: parts.seconds, width: 2 };
		case "t":
			return { value: "\t" };
		case "T":
		case "X":
			return { value: format(parts, "%H:%M:%S") };
		case "u":
			return { value: parts.weekday || 7 };
		case "U":
			return { value: Math.floor((yearDay(parts) + 7 - parts.weekday) / 7), width: 2 };
		case "V":
			return { value: isoWeek(parts).week, width: 2 };
		case "w":
			return { value: parts.weekday };
		case "W":
			return {
				value: Math.floor((yearDay(parts) + 7 - ((parts.weekday + 6) % 7)) / 7),
				width: 2,
			};
		case "y":
			return { value: parts.year % 100, width: 2 };
		case "Y":
			return { value: parts.year };
		case "z":
			return { value: offset(parts.offset, "") };
		case ":z":
			return { value: offset(parts.offset, ":") };
		case "Z":
			return { value: parts.zone ?? localZoneName(parts.date) };
		case "%":
			return { value: "%" };
		default:
			return null;
	}
}

/** The padding character: `_` asks for spaces, `0` for zeros, otherwise the field's own. */
function padding(flags: string, found: Field): string {
	if (flags.includes("_")) return " ";
	if (flags.includes("0")) return "0";
	return found.pad ?? "0";
}

/** Formats fields already read in their zone. */
function format(parts: Parts, pattern: string): string {
	return pattern.replace(
		/%([-_0^#]*)([1-9]\d*|)(:?[A-Za-z%])/g,
		(whole, flags: string, width: string, letter: string) => {
			let found = field(letter, parts);
			if (!found) return whole;
			let text = String(found.value);
			if (typeof found.value === "number" && !flags.includes("-")) {
				let size = width ? Number(width) : (found.width ?? 0);
				text = text.padStart(size, padding(flags, found));
			}
			if (flags.includes("^")) return text.toUpperCase();
			if (flags.includes("#")) return letter === "p" ? text.toLowerCase() : text.toUpperCase();
			return text;
		},
	);
}

/**
 * Formats a date.
 *
 * @param date - The moment to format
 * @param pattern - A `strftime` pattern; unknown directives are written as is
 * @param zone - The zone the date was written in; local time without one
 * @returns The formatted text
 */
export function strftime(date: Date, pattern: string, zone?: Zone): string {
	return format(partsOf(date, zone), pattern);
}
