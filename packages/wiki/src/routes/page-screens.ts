/**
 * Prepares the screen of a page and the one that says there is none. Both link to the languages a page
 * can be read in, which is where they lead a reader who came for another one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ScreenLink, ScreenSiblings } from "../contracts.js";
import type { WikiSourceError } from "../errors.js";
import type { Page } from "../types.js";

import { categoryPages, categoryTitles } from "../source/category-titles.js";

import type { Prepared, ScreenContext, ScreenError } from "./frame.js";
import type { PageFound, PageMissing } from "./lookup.js";

import { HOME_SLUG } from "./lookup.js";

/** How many neighbors of a page are listed, enough for a whole family of enemies or items. */
const SIBLINGS_LIMIT = 100;

/**
 * The page about a group is found by the group's name, as a link to it in a text would be. Without one the
 * category's own screen stands in, unless opening it would tell a reader of a spoiler.
 */
async function siblingsOf(
	{ options, addresses }: ScreenContext,
	page: Page,
	language: string,
): Promise<Result<ScreenSiblings | null, WikiSourceError>> {
	let { source } = options;
	let { group } = page;
	if (group === undefined) return success(null);
	let [about, described, pages] = await Promise.all([
		source.pages.existing([group], language),
		categoryPages(source, [group], language),
		source.categories.pages([group], { language, limit: SIBLINGS_LIMIT }),
	]);
	if (isFailure(about)) return about;
	if (isFailure(described)) return described;
	if (isFailure(pages)) return pages;

	let owner = about.data.get(group);
	let category = described.data.get(group);
	let isListed = !category?.spoiler && pages.data.items.some((item) => !item.spoiler);
	let listed = isListed ? addresses.category(group, language) : null;
	return success({
		title: owner?.title ?? (isListed ? category?.title : undefined) ?? group,
		href: owner === undefined ? listed : addresses.page(owner.slug, language),
		items: pages.data.items
			.filter((item) => !item.spoiler || item.slug === page.slug)
			.map((item) => ({
				label: item.title,
				href: addresses.page(item.slug, language),
				current: item.slug === page.slug,
				icon: item.icon ?? null,
				language: item.language,
			})),
	});
}

/** The categories of a page, whose names are the same in every language and whose titles are not. */
async function categoriesOf(
	{ options, addresses }: ScreenContext,
	{ categories }: Page,
	language: string,
): Promise<Result<ScreenLink[], WikiSourceError>> {
	let titles = await categoryTitles(options.source, categories, language);
	if (isFailure(titles)) return titles;
	return success(
		categories.map((name) => ({
			label: titles.data.get(name) ?? name,
			href: addresses.category(name, language),
			current: false,
		})),
	);
}

/**
 * Every language is linked when the fallback has the page, since each shows it at least untranslated.
 * Only real translations are alternates, and the canonical address is the one in the page's language.
 *
 * @param context - What screens are prepared from
 * @param found - The page and the language of the interface
 */
export async function preparePage(
	context: ScreenContext,
	found: PageFound,
): Promise<Result<Prepared, ScreenError>> {
	let { addresses, codes, fallback } = context;
	let { page, language, translations } = found;

	function address(code: string): string {
		return addresses.page(page.slug, code);
	}

	let [frame, siblings, categories, article] = await Promise.all([
		context.frame(language, {
			languages: translations.includes(fallback) ? codes : translations,
			address,
			current: page.slug,
		}),
		siblingsOf(context, page, language),
		categoriesOf(context, page, language),
		context.renderArticle(page, context.article(language)),
	]);
	if (isFailure(frame)) return frame;
	if (isFailure(siblings)) return siblings;
	if (isFailure(categories)) return categories;
	if (isFailure(article)) return article;

	return success({
		screen: {
			...frame.data,
			template: page.slug === HOME_SLUG ? "home" : "article",
			page,
			article: article.data,
			siblings: siblings.data,
			categories: categories.data,
			linksHere: addresses.links(page.slug, language),
		},
		about: {
			title: page.title,
			description: article.data.description,
			canonical: address(page.language),
			alternates: translations.map((code) => ({ language: code, href: address(code) })),
			index: true,
		},
		color: page.color,
	});
}

/**
 * Links languages to their home pages, since the missing page is missing in most of them.
 *
 * @param context - What screens are prepared from
 * @param missing - What was looked for and where it does exist
 * @param pathname - The request's path
 */
export async function prepareMissing(
	context: ScreenContext,
	missing: PageMissing,
	pathname: string,
): Promise<Result<Prepared, ScreenError>> {
	let { addresses, codes } = context;
	let { language, slug, translations } = missing;
	let frame = await context.frame(language, {
		languages: codes,
		address: (code) => addresses.home(code),
		current: null,
	});
	if (isFailure(frame)) return frame;

	let translate = context.translate(language);
	return success({
		screen: {
			...frame.data,
			template: "not-found",
			available:
				slug === null
					? []
					: context.languages(translations, language, (code) => addresses.page(slug, code)),
		},
		about: {
			title: translate("missing.title"),
			description: translate("missing.text"),
			canonical: pathname,
			alternates: [],
			index: false,
		},
	});
}
