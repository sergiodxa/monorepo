/**
 * The player's language: chosen from what they picked before or from the browser's languages,
 * kept in `localStorage`, and turned into a translator plus number, money and calendar formats
 * for that locale. Every string the page shows goes through the `Locale` this module builds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { createI18n } from "@sdxc/i18n";

import { toCalendar } from "~/app/services/simulation/calendar";

import en from "../../locales/en";
import es from "../../locales/es";

declare module "@sdxc/i18n" {
	interface I18nTypes {
		messages: typeof en;
	}
}

/** The languages the game is written in, the first being the fallback. */
export const LANGUAGES = ["en", "es"] as const;

/** One of the game's languages. */
export type Language = (typeof LANGUAGES)[number];

/** Where the player's choice of language is kept between visits. */
export const LANGUAGE_KEY = "civitas:language";

/** The locale each language formats numbers in: Spanish is written for Argentina. */
const INTL_LOCALES: Readonly<Record<Language, string>> = { en: "en-US", es: "es-AR" };

/** Every bundle, one object for the whole page so compiled messages are cached once. */
const RESOURCES = { en, es };

/** The game's twelve months, which name their short label in the bundles. */
type MonthNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** A translator and the formats of one language, everything the page needs to write in it. */
export interface Locale {
	language: Language;
	/** The BCP 47 tag numbers and dates format in, which the document's `lang` carries. */
	tag: string;
	t: I18n["t"];
	integer: (value: number) => string;
	percent: (share: number) => string;
	/** A tax rate, to the hundredth of a point, so half-point changes read as they are. */
	rate: (share: number) => string;
	/** Whole currency units, with the currency sign. */
	money: (units: number) => string;
	/** A small amount to the cent, such as a toll, where whole units would round it away. */
	price: (units: number) => string;
	/** A minute of the game's clock as a date people read, "22 ago · Año 21", with the time. */
	date: (minutes: number) => string;
	/** A minute of the game's clock as its year and month only. */
	month: (minutes: number) => string;
	/** The game day as people read it, "Aug 22 · Year 21": the status bar's clock. */
	day: (minutes: number) => string;
}

/** Whether `value` names one of the game's languages. */
function isLanguage(value: unknown): value is Language {
	return LANGUAGES.some((language) => language === value);
}

/**
 * The language to play in: the one the player picked before, else the first of the browser's
 * languages the game speaks (any Spanish reads the Rioplatense bundle), else English.
 */
export function chooseLanguage(stored: string | null, preferred: ReadonlyArray<string>): Language {
	if (isLanguage(stored)) return stored;
	for (let tag of preferred) {
		let primary = tag.toLowerCase().split("-")[0];
		if (isLanguage(primary)) return primary;
	}
	return "en";
}

/** The translator and formats for `language`. */
export function localeFor(language: Language): Locale {
	let tag = INTL_LOCALES[language];
	let i18n = createI18n({ locale: tag, fallbackLanguage: "en", resources: RESOURCES });
	let integer = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
	let percent = new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: 0 });
	let rate = new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: 2 });
	let money = new Intl.NumberFormat(tag, {
		style: "currency",
		currency: "USD",
		currencyDisplay: "narrowSymbol",
		maximumFractionDigits: 0,
	});
	let price = new Intl.NumberFormat(tag, {
		style: "currency",
		currency: "USD",
		currencyDisplay: "narrowSymbol",
		minimumFractionDigits: 2,
	});
	let pad = (value: number) => String(value).padStart(2, "0");
	let monthName = (month: number) => i18n.t(`calendar.months.m${month as MonthNumber}`);
	return {
		language,
		tag,
		t: i18n.t,
		integer: (value) => integer.format(value),
		percent: (share) => percent.format(share),
		rate: (share) => rate.format(share),
		money: (units) => money.format(units),
		price: (units) => price.format(units),
		month: (minutes) => {
			let date = toCalendar(minutes);
			return i18n.t("calendar.month", { year: date.year, month: monthName(date.month) });
		},
		day: (minutes) => {
			let date = toCalendar(minutes);
			return i18n.t("calendar.day", {
				year: date.year,
				month: monthName(date.month),
				day: date.day,
			});
		},
		date: (minutes) => {
			let date = toCalendar(minutes);
			return i18n.t("calendar.date", {
				year: date.year,
				month: monthName(date.month),
				day: date.day,
				time: `${pad(date.hour)}:${pad(date.minute)}`,
			});
		},
	};
}
