/**
 * A wiki source over pages held in memory, for pages an app builds in code or reads from bundled files.
 * Nothing runs until the first question, since Cloudflare Workers forbid heavy work while starting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type {
	CategorySummary,
	List,
	ListOptions,
	Page,
	PageSummary,
	SearchHit,
	SourceResult,
	WikiSource,
} from "../types.js";

import { WikiSourceError } from "../errors.js";
import { trimSlashes } from "../slashes.js";

import type { PageText } from "./page-text.js";
import type { SearchablePage } from "./search.js";

import { readPageText } from "./page-text.js";
import { matcher, searchable } from "./search.js";

/** How many entries a list holds when its caller names no limit. */
const DEFAULT_LIMIT = 50;

/** Addresses under it describe the wiki's own screens, such as a category, and are not articles. */
const TOOLS = "-/";

/** A cursor whose part ended in spoilers. */
const HIDDEN_CURSOR = /^(?<slug>.*)~(?<hidden>\d+)$/su;

/** What a load may answer: the pages, or a result for one that can say why it failed. */
export type LoadedPages = readonly Page[] | Result<readonly Page[], Error>;

/** What {@link fromPages} needs beyond the pages. */
export interface FromPagesOptions {
	/** The code of the wiki's fallback language. */
	language: string;
}

/**
 * Answers every question of a wiki from pages in memory. The pages load on the first question, once for
 * everyone waiting, and stay. A load that fails is reported to those waiting and tried again on the next
 * question, so a passing failure heals itself, and so is one whose request ended halfway.
 *
 * @param load - Returns every page in every language; two at one address and language are refused
 * @param options - The wiki's fallback language
 * @example fromPages(() => SPECIES.map(speciesPage), { language: "en" })
 */
export function fromPages(
	load: () => LoadedPages | Promise<LoadedPages>,
	options: FromPagesOptions,
): WikiSource {
	let loaded: Library | null = null;
	let loading: Promise<Result<Library, WikiSourceError>> | null = null;

	async function read(): Promise<Result<Library, WikiSourceError>> {
		let result = await wrap(async () => load());
		if (isFailure(result)) return failure(unreadable(result.error));

		let pages = result.data;
		if ("status" in pages) {
			if (isFailure(pages)) return failure(unreadable(pages.error));
			pages = pages.data;
		}

		return createLibrary(pages, options.language);
	}

	/**
	 * The load everyone waits for. Cloudflare Workers never settle a promise of a request that ended, and reject whoever
	 * waits for it from another one, so a load left that way makes room for a new one.
	 */
	async function shared(): Promise<Result<Library, WikiSourceError>> {
		let current = (loading ??= read().finally(() => {
			loading = null;
		}));
		let waited = await wrap(() => current);
		if (!isFailure(waited)) return waited.data;
		if (loading === current) loading = null;
		return await shared();
	}

	async function answer<Value>(ask: (library: Library) => Value): SourceResult<Value> {
		if (loaded === null) {
			let result = await shared();
			if (isFailure(result)) return result;
			loaded = result.data;
		}

		let library = loaded;
		let result = await wrap(async () => ask(library));
		return isFailure(result) ? failure(unreadable(result.error)) : result;
	}

	return {
		pages: {
			find(slug, language) {
				return answer((library) => library.find(slug, language));
			},
			existing(targets, language) {
				return answer((library) => {
					let found = new Map<string, PageSummary>();
					for (let target of targets) {
						let page = library.resolve(target, language);
						if (page !== null) found.set(target, summaryOf(page));
					}
					return found;
				});
			},
			all() {
				return answer((library) => library.pages);
			},
			translations(slug) {
				return answer((library) => library.translations(slug));
			},
			list(list) {
				return answer((library) => cut(library.articles(list.language).map(summaryOf), list));
			},
			search(query, list) {
				return answer((library) => cut(search(library, query, list.language), list));
			},
			linkingTo(slug, list) {
				return answer((library) => {
					let target = slug.normalize();
					let pages = library
						.articles(list.language)
						.filter((page) => page.slug.normalize() !== target && library.links(page).has(target));
					return cut(pages.map(summaryOf), list);
				});
			},
			random(language) {
				return answer((library) => {
					let pages = library.articles(language).filter((page) => !page.spoiler);
					let page = pages[Math.floor(Math.random() * pages.length)];
					return page === undefined ? null : summaryOf(page);
				});
			},
		},
		categories: {
			list(language) {
				return answer((library) => categoriesOf(library.articles(language), language));
			},
			pages(names, list) {
				return answer((library) => {
					let pages = library
						.articles(list.language)
						.filter((page) => names.every((name) => page.categories.includes(name)));
					return cut(pages.map(summaryOf), list);
				});
			},
		},
	};
}

/** Loaded pages, with what is worked out from them kept after the first time it is needed. */
interface Library {
	/** Every page in every language, descriptions of categories included. */
	pages: readonly Page[];
	find(slug: string, language: string): Page | null;
	/** The fallback language comes first, then the others as they were loaded. */
	translations(slug: string): string[];
	/** Every article once, in the language or else in the fallback, in the language's order. */
	articles(language: string): readonly Page[];
	/** The page a link's target names for a reader of the language. */
	resolve(target: string, language: string): Page | null;
	/** The addresses the page links to, resolved in the page's own language. */
	links(page: Page): ReadonlySet<string>;
	searchable(page: Page): SearchablePage;
}

/**
 * @param pages - Every page in every language
 * @param fallback - The code of the fallback language
 * @returns The library, or a failure naming an address two pages claim
 */
function createLibrary(pages: readonly Page[], fallback: string): Result<Library, WikiSourceError> {
	let addresses = new Map<string, Map<string, Page>>();
	for (let page of pages) {
		let slug = page.slug.normalize();
		let languages = addresses.get(slug) ?? new Map<string, Page>();
		if (languages.has(page.language)) {
			return failure(
				new WikiSourceError(
					`The wiki has two pages at "${page.slug}" (${page.language}); remove one or change its address`,
				),
			);
		}
		addresses.set(slug, languages.set(page.language, page));
	}

	let names = namesOf(pages);
	let texts = new Map<Page, PageText>();
	let ordered = new Map<string, readonly Page[]>();
	let links = new Map<Page, ReadonlySet<string>>();
	let searchables = new Map<Page, SearchablePage>();

	let library: Library = {
		pages,
		find(slug, language) {
			return addresses.get(slug.normalize())?.get(language) ?? null;
		},
		translations(slug) {
			let codes = [...(addresses.get(slug.normalize())?.keys() ?? [])];
			return codes.sort((a, b) => Number(b === fallback) - Number(a === fallback));
		},
		articles(language) {
			return remember(ordered, language, () => {
				let found: Page[] = [];
				for (let [slug, languages] of addresses) {
					let page = languages.get(language) ?? languages.get(fallback);
					if (page !== undefined && !slug.startsWith(TOOLS)) found.push(page);
				}
				let { compare } = new Intl.Collator(language);
				return found.sort(
					(a, b) => compare(a.sort ?? a.title, b.sort ?? b.title) || (a.slug < b.slug ? -1 : 1),
				);
			});
		},
		resolve(target, language) {
			for (let name of namesIn(target)) {
				let page = names.get(language)?.get(name) ?? names.get(fallback)?.get(name);
				if (page !== undefined) return library.find(page.slug, language) ?? page;
			}
			return null;
		},
		links(page) {
			return remember(links, page, () => {
				let targets = remember(texts, page, () => readPageText(page)).links;
				let slugs = new Set<string>();
				for (let target of targets) {
					let linked = library.resolve(target, page.language);
					if (linked !== null) slugs.add(linked.slug.normalize());
				}
				return slugs;
			});
		},
		searchable(page) {
			return remember(searchables, page, () =>
				searchable(page, remember(texts, page, () => readPageText(page)).text),
			);
		},
	};
	return success(library);
}

/**
 * The page each name means, by language. A title wins over an alias and an alias over an address,
 * whichever page was loaded first; of two equal titles, the first loaded keeps the name.
 */
function namesOf(pages: readonly Page[]): Map<string, Map<string, Page>> {
	let names = new Map<string, Map<string, Page>>();

	function claim(name: string, page: Page): void {
		let known = remember(names, page.language, () => new Map<string, Page>());
		let key = nameKey(name);
		if (key !== "" && !known.has(key)) known.set(key, page);
	}

	let articles = pages.filter((page) => !page.slug.startsWith(TOOLS));
	for (let page of articles) claim(page.title, page);
	for (let page of articles) for (let alias of page.aliases) claim(alias, page);
	for (let page of pages) claim(page.slug, page);
	return names;
}

/**
 * The names a link's target may stand for, the most literal first: the target whole, so a page called
 * `C#` is found, then without each `#section` at its end. Slashes around an address are ignored.
 *
 * @yields A key to look up among the known names
 */
function* namesIn(target: string): Generator<string> {
	let name = target;
	while (name !== "") {
		yield nameKey(name);
		yield nameKey(trimSlashes(name.trim()));
		name = name.slice(0, Math.max(0, name.lastIndexOf("#")));
	}
}

/** Two names are one when they differ only in case, spacing or how their accents are encoded. */
export function nameKey(name: string): string {
	return name.normalize().trim().replace(/\s+/gu, " ").toLowerCase();
}

/** The pages matching a query: those in the reader's language first, each part by how well it matched. */
function search(library: Library, query: string, language: string): SearchHit[] {
	let match = matcher(query, language);
	let hits: { hit: SearchHit; untranslated: number; rank: number }[] = [];
	for (let page of library.articles(language)) {
		let found = match(library.searchable(page));
		if (found === null) continue;
		hits.push({
			hit: { ...summaryOf(page), excerpt: found.excerpt },
			untranslated: Number(page.language !== language),
			rank: found.rank,
		});
	}
	return hits
		.sort((a, b) => a.untranslated - b.untranslated || a.rank - b.rank)
		.map((each) => each.hit);
}

/**
 * Every category the pages name, in the language's order, a page counting once in each. Spoilers are not
 * counted, so a category holding nothing else stays as hidden as its pages.
 */
function categoriesOf(pages: readonly Page[], language: string): CategorySummary[] {
	let counts = new Map<string, number>();
	for (let page of pages) {
		if (page.spoiler) continue;
		for (let name of new Set(page.categories)) counts.set(name, (counts.get(name) ?? 0) + 1);
	}
	let { compare } = new Intl.Collator(language);
	return [...counts]
		.map(([name, count]) => ({ name, count }))
		.sort((a, b) => compare(a.name, b.name));
}

/**
 * The part of a list its options ask for. A cursor is the last address shown, so it keeps its place when
 * a deploy adds pages; one naming a page that is gone starts the list again.
 */
function cut<Item extends PageSummary>(items: Item[], options: ListOptions): List<Item> {
	let limit = Math.max(1, Math.trunc(options.limit ?? DEFAULT_LIMIT));
	let start = options.cursor === undefined ? 0 : positionOf(items, options.cursor);
	let end = start + limit;
	return {
		items: items.slice(start, end),
		cursor: end < items.length ? cursorAt(items, end) : null,
	};
}

/**
 * Readers see cursors in addresses, so a part ending in spoilers is named by the page before them and how
 * many follow it, as `caves~2`; the page is empty when spoilers open the list.
 */
function cursorAt(items: readonly PageSummary[], end: number): string {
	let shown = end;
	while (items[shown - 1]?.spoiler) shown -= 1;
	let slug = items[shown - 1]?.slug ?? "";
	let hidden = end - shown;
	return hidden === 0 ? slug : `${slug}~${hidden}`;
}

/** Where the list continues after a cursor, passing over spoilers only, however many it asks for. */
function positionOf(items: readonly PageSummary[], cursor: string): number {
	let exact = items.findIndex((item) => item.slug === cursor);
	if (exact !== -1) return exact + 1;

	let { slug, hidden } = HIDDEN_CURSOR.exec(cursor)?.groups ?? {};
	if (slug === undefined) return 0;

	let position = items.findIndex((item) => item.slug === slug) + 1;
	if (position === 0 && slug !== "") return 0;
	let last = position + Number(hidden);
	while (position < last && items[position]?.spoiler) position += 1;
	return position;
}

/** What lists show of a page. */
function summaryOf(page: Page): PageSummary {
	return {
		slug: page.slug,
		language: page.language,
		title: page.title,
		sort: page.sort,
		icon: page.icon,
		color: page.color,
		spoiler: page.spoiler,
		infobox: page.infobox,
	};
}

/** Answers from the map, working the value out the first time. */
function remember<Key, Value>(map: Map<Key, Value>, key: Key, make: () => Value): Value {
	let known = map.get(key);
	if (known !== undefined) return known;
	let made = make();
	map.set(key, made);
	return made;
}

/** Tells a wiki why its pages cannot be read, keeping the original error for a log. */
function unreadable(cause: unknown): WikiSourceError {
	let reason = cause instanceof Error ? cause.message : String(cause);
	return new WikiSourceError(`The wiki's pages could not be read: ${reason}`, { cause });
}
