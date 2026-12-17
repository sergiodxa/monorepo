/**
 * The language and time zone an account prefers: the lists a person chooses from, the check a
 * submitted choice has to pass, and the first guess made when the account is created. Apps get
 * them as the `locale` and `zoneinfo` claims, so both are always well-known names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { AcceptLanguage } from "remix/headers";

import { LANGUAGES } from "~/config/locales";
import { TIME_ZONE_ALIASES, TIME_ZONES } from "~/config/time-zones";

/** What an account prefers; `null` is a choice nobody made or guessed. */
export interface RegionalPreferences {
	locale: string | null;
	timezone: string | null;
}

/** One entry of a list: the stored value, what it is called, and a flag or a second line. */
export interface Choice {
	value: string;
	name: string;
	flag: string;
	/** What sets it apart from entries like it, such as a zone's country and offset. */
	detail: string | null;
	/** The language the name is written in, when it is not the page's. */
	lang?: string;
}

/** Entries that belong together under one heading. */
export interface ChoiceGroup {
	label: string;
	choices: Choice[];
}

/** The zone with no country, offered first. */
const UTC = "UTC";

/** How long computed offsets are reused, so a change of clocks shows up within the hour. */
const OFFSETS_TTL_MS = 60 * 60 * 1000;

/** Languages a browser may name by a code this list spells another way. */
const LANGUAGE_ALIASES: Readonly<Record<string, string>> = { no: "nb", nn: "nb", tl: "fil" };

/** The zones and their retired names, read from the data on first use. */
let zones: { countries: Map<string, string>; aliases: Map<string, string> } | undefined;

/** The list of locales built for each reader's language, on first use. */
const LOCALES = new Map<string, Choice[]>();

/** The last list of zones built for each language, kept while its offsets hold. */
const ZONE_GROUPS = new Map<string, { builtAt: number; groups: ChoiceGroup[] }>();

/** Splits the two-word lines the zone data is written in. */
function readPairs(text: string): [string, string][] {
	return text
		.trim()
		.split("\n")
		.map((line) => {
			let [first = "", second = ""] = line.split(" ");
			return [first, second];
		});
}

function loadZones() {
	zones ??= {
		countries: new Map(readPairs(TIME_ZONES).map(([country, zone]) => [zone, country])),
		aliases: new Map(readPairs(TIME_ZONE_ALIASES)),
	};
	return zones;
}

/** A country's flag, which is its code written in regional indicator letters. */
function countryFlag(country: string): string {
	return Array.from(country)
		.map((letter) => String.fromCodePoint(0x1f1a5 + letter.charCodeAt(0)))
		.join("");
}

/** Whether a value is a language this server offers, with or without a country. */
export function isLocale(value: string): boolean {
	let [code, region, ...rest] = value.split("-");
	let language = LANGUAGES.find((entry) => entry.language === code);
	if (!language || rest.length > 0) return false;
	return region === undefined || language.regions.includes(region);
}

/** The offered locale closest to a language tag, or `null` when its language is not offered. */
function closestLocale(tag: string): string | null {
	let parsed: Intl.Locale;
	try {
		parsed = new Intl.Locale(tag);
	} catch {
		return null;
	}
	let language = LANGUAGE_ALIASES[parsed.language] ?? parsed.language;
	let region = parsed.region ?? (parsed.script === "Hant" ? "TW" : undefined);
	let regional = region ? `${language}-${region}` : language;
	if (isLocale(regional)) return regional;
	return isLocale(language) ? language : null;
}

/** Whether a value is a time zone this server offers, under its current name. */
export function isTimeZone(value: string): boolean {
	return value === UTC || loadZones().countries.has(value);
}

/**
 * The current name of a time zone, or `null` for a value that is not one. Browsers still report
 * names the database has replaced, such as `Asia/Calcutta`.
 *
 * @example currentTimeZone("Asia/Calcutta"); // "Asia/Kolkata"
 */
export function currentTimeZone(value: string): string | null {
	if (isTimeZone(value)) return value;
	return loadZones().aliases.get(value) ?? null;
}

/**
 * Guesses what a new person prefers from the request that creates their account: the first
 * language their browser asks for, and the time zone Cloudflare places their address in.
 */
export function guessPreferences(request: Request): RegionalPreferences {
	let languages = AcceptLanguage.from(request.headers.get("Accept-Language")).languages;
	let locale = languages.map(closestLocale).find((found) => found !== null) ?? null;

	let cf = "cf" in request ? (request.cf as { timezone?: unknown } | undefined) : undefined;
	let timezone = typeof cf?.timezone === "string" ? currentTimeZone(cf.timezone) : null;
	return { locale, timezone };
}

/** What a locale is called in a language. */
function languageName(value: string, readerLocale: string): string {
	let options = { type: "language", languageDisplay: "standard" } as const;
	return new Intl.DisplayNames(readerLocale, options).of(value) ?? value;
}

/**
 * What a locale is called in its own language, such as `Español (Argentina)`, so whoever reads
 * the language can find it. Most languages write their name in lower case inside a sentence; on
 * its own line it starts with a capital.
 */
function ownName(value: string): string {
	let written = LANGUAGES.find((entry) => entry.language === value)?.name;
	if (written) return written;
	let name = languageName(value, value);
	let first = String.fromCodePoint(name.codePointAt(0) ?? 0);
	return first.toLocaleUpperCase(value) + name.slice(first.length);
}

/**
 * Every locale offered, sorted by its name in its own language. The reader's name for it comes
 * second, so a person choosing for someone else can find it too.
 */
export function localeChoices(readerLocale: string): Choice[] {
	let kept = LOCALES.get(readerLocale);
	if (kept) return kept;

	let choices = LANGUAGES.flatMap(({ language, regions }) =>
		[language, ...regions.map((region) => `${language}-${region}`)].map((value) => {
			let name = ownName(value);
			let readerName = languageName(value, readerLocale);
			let detail = readerName === name ? null : readerName;
			return { value, name, flag: localeFlag(value), detail, lang: value };
		}),
	).sort((a, b) => a.name.localeCompare(b.name, "en"));
	LOCALES.set(readerLocale, choices);
	return choices;
}

/** A zone's offset now, such as `GMT-3`. */
function offsetOf(zone: string, readerLocale: string, now: number): string {
	let parts = new Intl.DateTimeFormat(readerLocale, {
		timeZone: zone,
		timeZoneName: "shortOffset",
	}).formatToParts(now);
	return parts.find((part) => part.type === "timeZoneName")?.value ?? "";
}

/**
 * Every time zone offered, under the part of the world its name starts with. Each is called by
 * its city, with its country and its offset at the moment.
 */
export function timeZoneGroups(readerLocale: string, now: number): ChoiceGroup[] {
	let kept = ZONE_GROUPS.get(readerLocale);
	if (kept && now - kept.builtAt < OFFSETS_TTL_MS) return kept.groups;

	let countries = new Intl.DisplayNames(readerLocale, { type: "region" });
	let areas = new Map<string, Choice[]>([
		[UTC, [{ value: UTC, name: UTC, flag: "", detail: null }]],
	]);

	for (let [zone, country] of loadZones().countries) {
		let [area = "", ...place] = zone.split("/");
		let choices = areas.get(area) ?? [];
		areas.set(area, choices);
		let countryName = countries.of(country) ?? country;
		let names = place.reverse().map((part) => part.replaceAll("_", " "));
		choices.push({
			value: zone,
			name: names.filter((part) => part !== countryName).join(", ") || countryName,
			flag: countryFlag(country),
			detail: `${countryName}, ${offsetOf(zone, readerLocale, now)}`,
		});
	}

	let groups = [...areas].map(([label, choices]) => ({
		label,
		choices: choices.sort((a, b) => a.name.localeCompare(b.name, readerLocale)),
	}));
	ZONE_GROUPS.set(readerLocale, { builtAt: now, groups });
	return groups;
}

/**
 * A stored locale with its flag, or `null` when there is none.
 *
 * @param readerLocale - The language to name it in; left out, the locale's own.
 */
export function describeLocale(value: string | null, readerLocale?: string): string | null {
	if (value === null) return null;
	let name = readerLocale ? languageName(value, readerLocale) : ownName(value);
	return `${localeFlag(value)} ${name}`.trim();
}

/** The country's flag, or the one a language is usually shown with. */
function localeFlag(value: string): string {
	let [code, region] = value.split("-");
	if (region) return countryFlag(region);
	return LANGUAGES.find((entry) => entry.language === code)?.flag ?? "";
}

/** A stored time zone as a reader sees it, or `null` when there is none. */
export function describeTimeZone(value: string | null): string | null {
	if (value === null) return null;
	let country = loadZones().countries.get(value);
	let name = value.replaceAll("_", " ");
	return country ? `${countryFlag(country)} ${name}` : name;
}
