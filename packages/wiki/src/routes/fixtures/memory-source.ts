/**
 * A small wiki held in memory for the tests of the routes, with one page for each situation an address
 * can be in: translated, untranslated, only in a translation, and in a folder that looks like a language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { success } from "@sdxc/result";

import type { Page, PageSummary, WikiSource } from "../../types.js";

/** Builds a page from what a test cares about. */
export function page(slug: string, language: string, title: string, aliases: string[] = []): Page {
	return { slug, language, title, aliases, body: title, categories: [], spoiler: false };
}

/** The pages the tests of the routes read. */
export const PAGES: Page[] = [
	page("home", "en", "Welcome"),
	page("caves", "en", "Caves", ["caverns"]),
	page("caves", "es", "Cuevas", ["grutas"]),
	page("enemies/skeleton", "en", "Skeleton", ["skeletons"]),
	page("mate", "es", "Mate"),
	page("ai/tips", "en", "Tips for computer players"),
	page("fr/tips", "en", "Tips in a folder named as a language"),
	page("café", "en", "Café"),
	page("-/search", "en", "Hidden by the tools"),
];

/** A source over `pages`; the questions phase one never asks answer with nothing. */
export function memorySource(pages: Page[] = PAGES): WikiSource {
	let nothing = async () => success({ items: [], cursor: null });
	return {
		pages: {
			async find(slug, language) {
				let found = pages.find((entry) => entry.slug === slug && entry.language === language);
				return success(found ?? null);
			},
			async existing(targets, language) {
				let found = new Map<string, PageSummary>();
				for (let target of targets) {
					let match = [language, "en"]
						.flatMap((code) => pages.filter((entry) => entry.language === code))
						.find((entry) => [entry.slug, entry.title, ...entry.aliases].includes(target));
					if (match !== undefined) found.set(target, match);
				}
				return success(found);
			},
			async translations(slug) {
				let found = pages.filter((entry) => entry.slug === slug);
				return success(found.map((entry) => entry.language).reverse());
			},
			list: nothing,
			search: nothing,
			linkingTo: nothing,
			async random() {
				return success(null);
			},
		},
		categories: {
			async list() {
				return success([]);
			},
			pages: nothing,
		},
	};
}
