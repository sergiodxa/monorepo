/**
 * A wiki of a few pages held in memory, for tests of the article: it resolves links by title, alias
 * or address in the language asked and then in English, and records every lookup.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { failure, success } from "@sdxc/result";

import type { ArticleContext } from "../contracts.js";
import type { Page, PageSummary, WikiSource } from "../types.js";

import { createAddresses } from "../addresses.js";
import { WikiSourceError } from "../errors.js";
import { wikiTranslate } from "../localization/define.js";
import { en } from "../localization/en.js";
import { es } from "../localization/es.js";
import { fromPages } from "../source/from-pages.js";

/** The pages the stub knows. */
const PAGES: (PageSummary & { aliases: string[] })[] = [
	{ slug: "caves", language: "en", title: "Caves", spoiler: false, aliases: ["cavern"] },
	{ slug: "caves", language: "es", title: "Cuevas", spoiler: false, aliases: [] },
	{
		slug: "items/iron-sword",
		language: "en",
		title: "Iron sword",
		icon: "/icons/sword.png",
		spoiler: false,
		aliases: [],
	},
	{
		slug: "trap",
		language: "en",
		title: "Trap",
		icon: "javascript:alert(1)",
		spoiler: false,
		aliases: [],
	},
];

/** A question an article has no reason to ask. */
function unasked(): never {
	throw new Error("An article only asks which pages exist");
}

/** A wiki's context, and the targets of each lookup made through it. */
export interface StubWiki {
	context: ArticleContext;
	lookups: string[][];
}

/**
 * @param overrides - The language, tags or anything else a test changes
 * @returns A context whose source answers from memory
 */
export function stubWiki(overrides: Partial<ArticleContext> = {}): StubWiki {
	let lookups: string[][] = [];
	let language = overrides.language ?? "en";

	let source: WikiSource = {
		pages: {
			async existing(targets, asked) {
				lookups.push(targets);
				let found = new Map<string, PageSummary>();
				for (let target of targets) {
					let named = PAGES.filter((page) =>
						[page.title, page.slug, ...page.aliases].includes(target),
					);
					let page = named.find((each) => each.language === asked) ?? named[0];
					if (page) found.set(target, page);
				}
				return success(found);
			},
			find: unasked,
			translations: unasked,
			list: unasked,
			search: unasked,
			linkingTo: unasked,
			random: unasked,
		},
		categories: { list: unasked, pages: unasked },
	};

	return {
		lookups,
		context: {
			source,
			addresses: createAddresses({ base: "/wiki", fallback: "en" }),
			language,
			translate: wikiTranslate(language === "es" ? es : en),
			tags: {},
			navBoxes: {},
			...overrides,
		},
	};
}

/** The source of a wiki whose storage is down. */
export function brokenSource(): WikiSource {
	let { source } = stubWiki().context;
	let existing: WikiSource["pages"]["existing"] = async () => failure(new WikiSourceError("Down"));
	return { ...source, pages: { ...source.pages, existing } };
}

/** A page with a text and whatever else a test needs. */
export function stubPage(body: string, page: Partial<Page> = {}): Page {
	return {
		slug: "skeleton",
		language: "en",
		title: "Skeleton",
		body,
		categories: [],
		aliases: [],
		spoiler: false,
		...page,
	};
}

/** A wiki of a test's own pages, and the lists asked of it, each by its categories. */
export interface ListedWiki {
	context: ArticleContext;
	/** The names of every question for the pages of categories, one per part of a list. */
	asked: string[][];
}

/**
 * @param pages - Every page of the wiki
 * @param overrides - The language, tags or anything else a test changes
 * @returns A context over them that counts what is asked
 */
export function listedWiki(pages: Page[], overrides: Partial<ArticleContext> = {}): ListedWiki {
	let asked: string[][] = [];
	let source = fromPages(() => pages, { language: "en" });
	let { context } = stubWiki(overrides);
	return {
		asked,
		context: {
			...context,
			source: {
				...source,
				categories: {
					...source.categories,
					pages(names, options) {
						asked.push(names);
						return source.categories.pages(names, options);
					},
				},
			},
		},
	};
}
