/**
 * Formats when content was last edited for a save status line: relative ("2m ago")
 * while recent and a date with a time once it is older, through the platform's `Intl`
 * APIs, joined so every JavaScript engine writes the same text for one locale and zone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Units the relative edit time steps through, each with its length in seconds. */
const UNITS: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
	["hour", 3600],
	["minute", 60],
];

/** Narrow no-break spaces, which some engines set before AM and PM where others set a space. */
const NARROW_SPACES = /\u202f/g;

/**
 * Formats how long ago `at` was: relative within `decayMs`, a date and time after. Date and
 * time are formatted apart, since engines disagree on the word that joins them ("at" or ",").
 *
 * @param at When the content was edited.
 * @param now The moment to measure from.
 * @param decayMs Age at which the text becomes a timestamp.
 * @param locale Locale to format in; the runtime's when omitted.
 * @param timeZone IANA zone of the date and time; the runtime's when omitted.
 * @returns The time text an "Edited {time}" label embeds.
 * @example formatEditedTime(updatedAt, new Date(), 86_400_000, "en") // "2m ago"
 */
export function formatEditedTime(
	at: Date,
	now: Date,
	decayMs: number,
	locale?: string,
	timeZone?: string,
): string {
	let elapsed = now.getTime() - at.getTime();
	if (elapsed >= decayMs) {
		let date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone }).format(at);
		let time = new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone }).format(at);
		return `${date}, ${time}`.replace(NARROW_SPACES, " ");
	}
	let seconds = Math.max(0, Math.round(elapsed / 1000));
	let format = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "narrow" });
	let unit = UNITS.find(([, length]) => seconds >= length);
	if (unit) return format.format(-Math.floor(seconds / unit[1]), unit[0]);
	return format.format(-seconds, "second");
}
