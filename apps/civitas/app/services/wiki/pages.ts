/**
 * Every page of the wiki: each text with the category of its folder, and with the name and the numbers of the
 * engine when it is about something the engine has. The first request that reads a page imports it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Page } from "@sdxc/wiki";

import type { Language } from "~/resources/components/game/language";

import { CATALOG } from "./catalog";
import { categoryPages } from "./categories";
import { FAMILIES } from "./families";
import { writtenPages } from "./texts";
import { WRITING } from "./words";

/** The category of the folder a page is in; none for one outside every folder. */
function familyOf(slug: string): string | undefined {
	let folder = slug.slice(0, slug.indexOf("/"));
	return Object.entries(FAMILIES).find(([id]) => id === folder)?.[1];
}

/** A page with what its folder and the engine say about it. */
function completed(page: Page): Page {
	let entry = CATALOG.get(page.slug)?.(WRITING[page.language as Language]);
	let categories = [...(entry?.categories ?? []), familyOf(page.slug)].filter(
		(name) => name !== undefined,
	);
	return {
		...page,
		title: entry?.title ?? page.title,
		categories,
		group: categories[0],
		icon: entry?.icon ?? page.icon,
		infobox: entry?.infobox ?? page.infobox,
	};
}

/** Every page in every language of the game. */
export async function wikiPages(): Promise<Page[]> {
	let written = await writtenPages();
	return [...written.map(completed), ...categoryPages()];
}
