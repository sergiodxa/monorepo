/**
 * Choosing the player's language and writing in it: a stored choice wins, any Spanish browser
 * reads Spanish, and numbers, money and the calendar follow the locale.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import en from "../../locales/en";
import es from "../../locales/es";

import { chooseLanguage, localeFor } from "./language";

describe("chooseLanguage", () => {
	test("keeps the language the player picked", () => {
		expect(chooseLanguage("es", ["en-US"])).toBe("es");
	});

	test("reads any Spanish browser as Spanish and falls back to English", () => {
		expect(chooseLanguage(null, ["es-MX", "en"])).toBe("es");
		expect(chooseLanguage("fr", ["fr-FR", "de"])).toBe("en");
	});
});

describe("localeFor", () => {
	test("writes Spanish numbers, money and dates for Argentina", () => {
		let locale = localeFor("es");

		expect(locale.t("toolbar.newCity")).toBe("Nueva ciudad");
		expect(locale.integer(400_000)).toBe("400.000");
		expect(locale.money(400_000)).toBe("$\u00a0400.000");
		expect(locale.date(0)).toBe("1 ene · Año 1, 00:00");
		expect(locale.day(21 * 360 * 1440 - 1440 * 9)).toBe("22 dic · Año 21");
	});

	test("writes English dates the way people read them", () => {
		let locale = localeFor("en");

		expect(locale.money(400_000)).toBe("$400,000");
		expect(locale.date(0)).toBe("Jan 1 · Year 1, 00:00");
		expect(locale.month(7 * 30 * 1440)).toBe("Aug · Year 1");
	});

	test("shortens a metropolis's figures to millions, and keeps a town's exact", () => {
		let es = localeFor("es");
		expect(es.shortInteger(3_979_812)).toBe("3,98\u00a0M");
		expect(es.shortInteger(812_400)).toBe("812.400");
		expect(es.shortMoney(999_964_973_873)).toBe("$\u00a0999.965\u00a0M");
		expect(es.shortMoney(12_345_678)).toBe("$\u00a012,3\u00a0M");

		let en = localeFor("en");
		expect(en.shortInteger(3_979_812)).toBe("3.98M");
		expect(en.shortMoney(999_964_973_873)).toBe("$1T");
		expect(en.shortMoney(999_400_000)).toBe("$999M");
		expect(en.shortMoney(400_000)).toBe("$400,000");
	});

	test("names every zone so Spanish sentences about buildings and demand agree", () => {
		let { t } = localeFor("es");
		let mixed = t("zoneNames.mixed");
		let stalled = (zone: string) =>
			t("engine.development.stalled", { zone, lots: "4", blocks: "4 sin calle" });

		expect(stalled(mixed)).toBe(
			"No se empezó ningún edificio de uso mixto: 4 lotes zonificados, 4 sin calle.",
		);
		expect(stalled(t("zoneNames.residential"))).toMatch(
			/^No se empezó ningún edificio residencial:/,
		);
		expect(t("summary.zoned", { width: 4, height: 4, zone: mixed })).toBe(
			"Zonificaste 4×4 como zona de uso mixto",
		);
	});
});

test("keeps a price below a cent from reading as zero", () => {
	let locale = localeFor("es");
	expect(locale.price(0.0042)).toMatch(/^\$\s0,0042$/);
	expect(locale.price(0.23)).toMatch(/^\$\s0,23$/);
	expect(locale.price(0)).toMatch(/^\$\s0,00$/);
});

describe("bundles", () => {
	test("give every English message a Spanish one", () => {
		let keys = (bundle: object, prefix = ""): string[] =>
			Object.entries(bundle).flatMap(([key, value]) =>
				typeof value === "string" ? [prefix + key] : keys(value as object, `${prefix}${key}.`),
			);

		expect(keys(es)).toEqual(keys(en));
	});
});
