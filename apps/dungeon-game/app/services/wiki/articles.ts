/**
 * The pages that are not about an enemy or a stratum: every text in the folder of a family is one. The
 * folder gives it its category and its color, and the catalogs of the engine its name and its numbers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Page } from "@sdxc/wiki";

import { unwrap } from "@sdxc/result";
import { parsePage } from "@sdxc/wiki";

import type { Language } from "~/app/services/play/language";

import { STRATA } from "~/app/services/game/world/types";
import { LANGUAGES } from "~/app/services/play/language";

import type { FamilyId } from "./families";

import { CATALOG } from "./catalog";
import { FAMILIES } from "./families";
import { placeSlugOf } from "./places";
import { slugsIn, textOf } from "./texts";
import { WORDS } from "./words";

/** The strata, whose texts share a folder with other places and have pages of their own. */
const STRATUM_SLUGS: ReadonlySet<string> = new Set(STRATA.map(placeSlugOf));

/** The addresses of a family: everything written for it, and everything its catalog asks for. */
function slugsOf(family: FamilyId): string[] {
	let asked = [...CATALOG.keys()].filter((slug) => slug.startsWith(`${family}/`));
	let all = new Set([...asked, ...slugsIn(family)]);
	return [...all].filter((slug) => !STRATUM_SLUGS.has(slug));
}

/** An article, whose text says its title unless the game already names it. */
function articlePage(family: FamilyId, slug: string, language: Language): Page {
	let { category, color } = FAMILIES[family];
	let page = unwrap(parsePage(textOf(slug, language), { slug, language }));
	let entry = CATALOG.get(slug)?.({ words: WORDS[language], language });
	return {
		...page,
		title: entry?.title ?? page.title,
		body: entry?.more === undefined ? page.body : `${page.body}\n\n${entry.more}\n`,
		categories: [category],
		color,
		group: category,
		icon: entry?.icon ?? page.icon,
		infobox: entry?.infobox ?? page.infobox,
	};
}

/** Every article in every language of the game. */
export function articlePages(): Page[] {
	return (Object.keys(FAMILIES) as FamilyId[]).flatMap((family) =>
		slugsOf(family).flatMap((slug) =>
			LANGUAGES.map((language) => articlePage(family, slug, language)),
		),
	);
}
