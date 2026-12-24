/**
 * Every page of the wiki: those joined with the engine's numbers, and those written whole. It bundles the
 * texts, so it is imported by the first request that reads a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Page } from "@sdxc/wiki";

import { unwrap } from "@sdxc/result";
import { parsePage } from "@sdxc/wiki";

import type { Language } from "~/app/services/play/language";

import { LANGUAGES } from "~/app/services/play/language";

import { enemyPages } from "./enemies";
import { placePages } from "./places";

/** The text of every file, by its path. */
const TEXTS = import.meta.glob<string>("../../../wiki/content/**/*.md", {
	query: "?raw",
	import: "default",
	eager: true,
});

/** The text of a page, by its address. Every page is written in both languages. */
function textOf(slug: string, language: Language): string {
	let folder = language === "en" ? "" : `${language}/`;
	return TEXTS[`../../../wiki/content/${folder}${slug}.md`]!;
}

/** Every page in every language of the game. */
export function wikiPages(): Page[] {
	return [
		...LANGUAGES.map((language) =>
			unwrap(parsePage(textOf("home", language), { slug: "home", language })),
		),
		...placePages((place, language) => textOf(`places/${place}`, language)),
		...enemyPages((species, language) => textOf(`enemies/${species}`, language)),
	];
}
