/**
 * What a page's tags and links read while they render: the pages the wiki links resolved to, the
 * interface's language and the inline Markdown of attributes. It wraps each part of an article, so a
 * template may place the text, the infobox and the "other uses" line apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import type { WikiTranslate } from "../localization/index.js";
import type { PageSummary } from "../types.js";

/** Where a wiki link leads. */
export interface LinkedPage {
	/** In the interface's language, also when only the fallback language has the page. */
	href: string;
	/** `null` when no page has that name. */
	page: PageSummary | null;
}

/** A category as lists name it. */
export interface NamedCategory {
	/** In the reader's language. */
	title: string;
	/** The screen of its pages. */
	href: string;
}

/** Types of {@link ArticleScope}. */
export namespace ArticleScope {
	/** What an article shares with everything it draws. */
	export interface Context {
		translate: WikiTranslate;
		/** The interface's language. */
		language: string;
		/** The address below the wiki's base of the page being read. */
		slug: string;
		/** The link to a page a list holds. */
		address(slug: string): string;
		/** Resolves the target of a wiki link, as written. */
		link(target: string): LinkedPage;
		/** Draws an infobox value: inline Markdown, or a number as the page's language writes it. */
		inline(value: string | number): RemixNode;
		/** The pages in all the categories, spoilers left out. */
		pages(categories: string[]): PageSummary[];
		category(name: string): NamedCategory;
	}

	/** The shared values and the part of the article that reads them. */
	export interface Props {
		value: Context;
		children?: RemixNode;
	}
}

/** Shares an article's {@link ArticleScope.Context} with its tags and links. */
export function ArticleScope(handle: Handle<ArticleScope.Props, ArticleScope.Context>) {
	return () => {
		handle.context.set(handle.props.value);
		return <>{handle.props.children}</>;
	};
}
