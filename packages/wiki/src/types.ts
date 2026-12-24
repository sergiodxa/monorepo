/**
 * The data a wiki reads and the source it reads it from. A source answers finished pages, so a game may
 * build them from its own catalog while a folder of Markdown parses them from files.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { WikiSourceError } from "./errors.js";

/** An image of an infobox. */
export interface InfoboxImage {
	src: string;
	/** Read aloud in place of the image; the caption serves when it is missing. */
	alt?: string;
	caption?: string;
}

/** A line of an infobox. */
export interface InfoboxRow {
	/** The same in every translation, since lists of pages choose their columns by it. */
	id: string;
	label: string;
	/** Inline Markdown, so it may hold wiki links and tags; a number prints in the page's language. */
	value: string | number;
	spoiler?: boolean;
	/** Whether a theme may also show it large, away from the box; a spoiler never is. */
	highlight?: boolean;
}

/** Rows shown together. */
export interface InfoboxGroup {
	title?: string;
	/** Starts closed, which needs a title to open it by. */
	collapsed?: boolean;
	spoiler?: boolean;
	rows: InfoboxRow[];
}

/** The box of facts beside a page's text. */
export interface Infobox {
	images?: InfoboxImage[];
	groups: InfoboxGroup[];
}

/** A page in one language. */
export interface Page {
	/** The address below the wiki's base with no slashes around it, the same in every language. */
	slug: string;
	/** The code of the language the text is written in. */
	language: string;
	title: string;
	/** The page's Markdown, without its frontmatter. */
	body: string;
	/** Named as in the fallback language, whatever the page's own. */
	categories: string[];
	/** Other names links find the page by, each redirecting to it. */
	aliases: string[];
	/** The article template's variant, such as `boss` for `article.boss.liquid`. */
	template?: string;
	/** Replaces the title when ordering lists. */
	sort?: string;
	/** A small image shown beside links to the page. */
	icon?: string;
	/** The page's color where the theme uses one: a hex, a name, or a function such as `oklch()`. */
	color?: string;
	/** The category whose pages are its neighbors: listed beside it, with the previous and the next. */
	group?: string;
	/** Whether the page's existence gives something away, which keeps it out of automatic lists. */
	spoiler: boolean;
	infobox?: Infobox;
	/** Whether the page lists what an ambiguous name may mean. */
	disambiguation?: boolean;
	/** Inline Markdown for the "for other uses" line above the text. */
	see?: string;
	updatedAt?: Date;
}

/** What links and lists show of a page, which a source answers without loading its text. */
export interface PageSummary extends Pick<
	Page,
	"slug" | "language" | "title" | "sort" | "icon" | "color" | "spoiler" | "infobox"
> {}

/** A page found by a search. */
export interface SearchHit extends PageSummary {
	/** Plain text around the match, with spoilers left out. */
	excerpt: string;
}

/** A category and how many pages it holds, those marked as spoilers left out. */
export interface CategorySummary {
	name: string;
	count: number;
}

/** What every list takes. */
export interface ListOptions {
	/** A page with no translation in this language is listed in the fallback one. */
	language: string;
	/** The `cursor` of the previous list, to continue after it. */
	cursor?: string;
	limit?: number;
}

/** A part of a list. */
export interface List<Item> {
	items: Item[];
	/** Continues the list; `null` at its end. */
	cursor: string | null;
}

/** What a source answers with: a value, or the reason its storage could not be read. */
export type SourceResult<Value> = Promise<Result<Value, WikiSourceError>>;

/**
 * Where a wiki reads its pages. Each method is one question a screen asks, so a database answers it
 * with one query. A page that does not exist is an answer, `null` or an absent entry, and never a failure.
 */
export interface WikiSource {
	pages: {
		/** Finds a page by its exact address and language, with no fallback. */
		find(slug: string, language: string): SourceResult<Page | null>;
		/**
		 * Resolves the targets of wiki links, as written, to the pages they name by title, alias or
		 * address: in `language` first, then in the fallback. Targets naming no page are absent.
		 */
		existing(targets: string[], language: string): SourceResult<Map<string, PageSummary>>;
		/** The codes of every language the page exists in, the fallback included. */
		translations(slug: string): SourceResult<string[]>;
		/** Every page, ordered by `sort` or title as the language orders text. */
		list(options: ListOptions): SourceResult<List<PageSummary>>;
		search(query: string, options: ListOptions): SourceResult<List<SearchHit>>;
		/** Pages whose text or infobox links to the page. */
		linkingTo(slug: string, options: ListOptions): SourceResult<List<PageSummary>>;
		/** Any page a reader may land on; `null` when the wiki is empty. */
		random(language: string): SourceResult<PageSummary | null>;
		/**
		 * Every page in every language, the descriptions of categories included, which only the checker asks
		 * for. Without it the checker reads the lists page by page and cannot tell a misplaced description.
		 */
		all?(): SourceResult<readonly Page[]>;
	};
	categories: {
		list(language: string): SourceResult<CategorySummary[]>;
		/** The pages that are in all the named categories. */
		pages(names: string[], options: ListOptions): SourceResult<List<PageSummary>>;
	};
}
