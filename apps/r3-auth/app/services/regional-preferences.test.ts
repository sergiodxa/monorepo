/**
 * Tests of the language and time zone lists: every entry is one `Intl` knows, retired zone
 * names resolve to current ones, and a new account's first guess comes from its request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	currentTimeZone,
	guessPreferences,
	isLocale,
	isTimeZone,
	localeChoices,
	timeZoneGroups,
} from "~/app/services/regional-preferences";

const NOW = Date.UTC(2026, 11, 17);

/** A request as Cloudflare delivers it, placed in a time zone. */
function request(languages: string | null, timezone?: string): Request {
	let headers = languages ? { "Accept-Language": languages } : undefined;
	let incoming = new Request("https://auth.sergiodxa.com/", { headers });
	return Object.assign(incoming, { cf: { timezone } });
}

describe("localeChoices", () => {
	let choices = localeChoices("en");

	test("offers each locale once, named and flagged", () => {
		expect(new Set(choices.map((choice) => choice.value)).size).toBe(choices.length);
		for (let choice of choices) {
			expect(isLocale(choice.value)).toBe(true);
			expect(choice.name).not.toBe(choice.value);
			expect(choice.flag).not.toBe("");
		}
	});

	test("gives a language its usual flag and a country's version that country's", () => {
		let flagOf = (value: string) => choices.find((choice) => choice.value === value)?.flag;
		expect(flagOf("en")).toBe("\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}");
		expect(flagOf("en-US")).toBe("🇺🇸");
		expect(flagOf("es")).toBe("🇪🇸");
		expect(flagOf("es-AR")).toBe("🇦🇷");
	});

	test("names each one in its own language, for someone who reads only that", () => {
		let nameOf = (value: string) => choices.find((choice) => choice.value === value)?.name;
		expect(nameOf("es")).toBe("Español");
		expect(nameOf("es-AR")).toBe("Español (Argentina)");
		expect(nameOf("ja")).toBe("日本語");
		expect(nameOf("tr")).toBe("Türkçe");
	});
});

describe("timeZoneGroups", () => {
	test("offers every zone with its country and offset", () => {
		let zones = timeZoneGroups("en", NOW).flatMap((group) => group.choices);
		expect(zones).toContainEqual({
			value: "America/Argentina/Buenos_Aires",
			name: "Buenos Aires",
			flag: "🇦🇷",
			detail: "Argentina, GMT-3",
		});
		expect(zones.every((zone) => isTimeZone(zone.value))).toBe(true);
	});
});

describe("currentTimeZone", () => {
	test("covers every name this runtime reports", () => {
		let unknown = Intl.supportedValuesOf("timeZone").filter((zone) => !currentTimeZone(zone));
		expect(unknown).toEqual([]);
	});

	test.each([
		["Asia/Calcutta", "Asia/Kolkata"],
		["Etc/UTC", "UTC"],
		["America/Lima", "America/Lima"],
		["Mars/Olympus", null],
	])("reads %s as %s", (reported, current) => {
		expect(currentTimeZone(reported)).toBe(current);
	});
});

describe("guessPreferences", () => {
	test.each([
		["es-AR,es;q=0.9,en;q=0.8", "es-AR"],
		["en-DK,en;q=0.9", "en"],
		["tlh,pt-BR;q=0.8", "pt-BR"],
		["zh-Hant-TW", "zh-TW"],
		["no", "nb"],
		["*", null],
		[null, null],
	])("takes the first language offered here from %s", (languages, locale) => {
		expect(guessPreferences(request(languages)).locale).toBe(locale);
	});

	test("takes the zone Cloudflare places the address in", () => {
		expect(guessPreferences(request(null, "America/Buenos_Aires")).timezone).toBe(
			"America/Argentina/Buenos_Aires",
		);
		expect(guessPreferences(request(null)).timezone).toBeNull();
	});
});
