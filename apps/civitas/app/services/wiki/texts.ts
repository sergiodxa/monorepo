/**
 * The texts of the wiki, one Markdown file for each page and language under `wiki/content/`, and what they may
 * ask for: any number the engine exports as `{{module.CONSTANT.key}}`, and what each area works out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Page } from "@sdxc/wiki";

import { unwrap } from "@sdxc/result";
import { readPages, textFiller } from "@sdxc/wiki";

import type { Language } from "~/resources/components/game/language";

import { LANGUAGES } from "~/resources/components/game/language";

import type { Area } from "./areas/area";
import type { Writing } from "./words";

import { AREAS } from "./areas";
import { POLICY_TABLES } from "./policies";
import { SETTING_TABLES } from "./settings";
import { WRITING } from "./words";

/** The text of every file, by its path. */
const FILES = import.meta.glob<string>("../../../wiki/content/**/*.md", {
	query: "?raw",
	import: "default",
	eager: true,
});

/** The modules of the engine, whose exported numbers a text names by file and constant. */
const ENGINE = import.meta.glob<Record<string, unknown>>(
	["../simulation/*.ts", "!../simulation/*.test.ts", "!../simulation/worker.ts"],
	{ eager: true },
);

/** The engine's exports by the name of their file. */
function engineNumbers(): Record<string, unknown> {
	return Object.fromEntries(
		Object.entries(ENGINE).map(([path, exports]) => [
			path.slice(path.lastIndexOf("/") + 1, -".ts".length),
			{ ...exports },
		]),
	);
}

/** Every table a text can ask for, by its name. */
const TABLES: Area["tables"] = Object.assign(
	{},
	POLICY_TABLES,
	SETTING_TABLES,
	...AREAS.map(({ tables }) => tables),
);

/** What each language of the wiki is written with, found by a language's code. */
function writingIn(language: string): Writing {
	return WRITING[language as Language];
}

/** The page of every text, with the numbers, names and tables it asks for in place. */
export async function writtenPages(): Promise<Page[]> {
	let fill = textFiller({
		numbers: Object.assign(engineNumbers(), ...AREAS.map(({ numbers }) => numbers)),
		names: { en: WRITING.en.game, es: WRITING.es.game },
		tables: Object.fromEntries(
			Object.entries(TABLES).map(([id, table]) => [id, (language) => table(writingIn(language))]),
		),
		formats: {
			money: (value, language) => writingIn(language).locale.money(value),
			price: (value, language) => writingIn(language).locale.price(value),
		},
	});
	let [language, ...translations] = LANGUAGES;
	return unwrap(await readPages(FILES, { language, translations, fill }));
}
