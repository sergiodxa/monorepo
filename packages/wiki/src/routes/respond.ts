/**
 * Answers a request for a wiki's address: finds the page, renders its text, draws the screen and hands it
 * to the app's document with the status and cache headers. The article renderer and the theme are given to
 * it, so each is replaced on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RequestContext } from "@remix-run/fetch-router";
import type { Result } from "@sdxc/result";

import { conditional } from "@sdxc/http/cache";
import { redirect, text } from "@sdxc/http/response";
import { InternalServerError, NotFound, Ok } from "@sdxc/http/status-code";
import { currentLog } from "@sdxc/logger";
import { isFailure, success } from "@sdxc/result";

import type {
	LanguageLink,
	RenderArticle,
	RenderScreen,
	Screen,
	ScreenFrame,
	ScreenLink,
	ScreenSiblings,
	WikiDocument,
	WikiOptions,
} from "../contracts.js";
import type { WikiContentError, WikiSourceError, WikiThemeError } from "../errors.js";
import type { WikiTranslate } from "../localization/index.js";
import type { Page } from "../types.js";

import { createAddresses } from "../addresses.js";
import { wikiTranslate } from "../localization/define.js";
import { categoryTitles } from "../source/category-titles.js";
import { classic } from "../theme/classic.js";
import { stylesheet } from "../theme/stylesheet.js";

import type { PageFound, PageMissing } from "./resolve.js";

import { cacheHeaders } from "./caching.js";
import { addressOf, HOME_SLUG, resolve } from "./resolve.js";

/** What turns a page into something to look at. */
export interface Renderers {
	renderArticle: RenderArticle;
	renderScreen: RenderScreen;
}

/** Anything that keeps a screen from being drawn. */
type ScreenError = WikiContentError | WikiSourceError | WikiThemeError;

/** A screen before the theme draws it, with what the document says about it. */
interface Prepared {
	screen: Screen;
	about: Pick<WikiDocument, "title" | "description" | "canonical" | "alternates" | "index">;
}

/** How many neighbors of a page are listed, enough for a whole family of enemies or items. */
const SIBLINGS_LIMIT = 100;

/** A language's name in that language, capitalized as the start of a menu entry is. */
function nameOf(code: string): string {
	let name = new Intl.DisplayNames(code, { type: "language" }).of(code) ?? code;
	let [first = "", ...rest] = name;
	return first.toLocaleUpperCase(code) + rest.join("");
}

/**
 * @param options - The wiki's options, already checked
 * @param renderers - What renders a page's text and draws a screen
 * @returns A handler for every address of the wiki. A failure answers a 500 that says nothing of its
 *   cause, which is recorded in the request's log.
 */
export function createResponder(
	options: WikiOptions,
	renderers: Renderers,
): (context: RequestContext) => Promise<Response> {
	let { source, version, menu = [], theme = classic() } = options;
	let localizations = [options.language, ...(options.translations ?? [])];
	let codes = localizations.map((localization) => localization.code);
	let fallback = options.language.code;
	let addresses = createAddresses({ base: options.base, fallback });
	let names = new Map(codes.map((code) => [code, nameOf(code)]));
	let translators = new Map<string, WikiTranslate>();

	/** Kept per language, since a translator compiles each message on its first use. */
	function translatorFor(code: string): WikiTranslate {
		let translate = translators.get(code);
		if (translate === undefined) {
			let localization = localizations.find((entry) => entry.code === code) ?? options.language;
			translate = wikiTranslate(localization);
			translators.set(code, translate);
		}
		return translate;
	}

	function linksTo(slug: string, languages: string[], current: string): LanguageLink[] {
		return languages.map((language) => ({
			language,
			label: names.get(language) ?? language,
			href: addressOf(addresses, slug, language),
			current: language === current,
		}));
	}

	/** A page's address in the interface's language, whatever language its text is in. */
	function pageAddress(slug: string, language: string): string {
		return addressOf(addresses, slug, language);
	}

	async function menuOf(
		language: string,
		current: string | null,
	): Promise<Result<ScreenLink[], WikiSourceError>> {
		if (menu.length === 0) return success([]);
		let pages = await source.pages.existing(menu, language);
		if (isFailure(pages)) return pages;
		return success(
			menu.flatMap((name) => {
				let page = pages.data.get(name);
				if (page === undefined) return [];
				let href = pageAddress(page.slug, language);
				return [{ label: page.title, href, current: page.slug === current }];
			}),
		);
	}

	/** The page about a group is found by the group's name, as a link to it in a text would be. */
	async function siblingsOf(
		page: Page,
		language: string,
	): Promise<Result<ScreenSiblings | null, WikiSourceError>> {
		let { group } = page;
		if (group === undefined) return success(null);
		let [about, pages] = await Promise.all([
			source.pages.existing([group], language),
			source.categories.pages([group], { language, limit: SIBLINGS_LIMIT }),
		]);
		if (isFailure(about)) return about;
		if (isFailure(pages)) return pages;

		let owner = about.data.get(group);
		return success({
			title: owner?.title ?? group,
			href: owner === undefined ? null : pageAddress(owner.slug, language),
			items: pages.data.items
				.filter((item) => !item.spoiler || item.slug === page.slug)
				.map((item) => ({
					label: item.title,
					href: pageAddress(item.slug, language),
					current: item.slug === page.slug,
					icon: item.icon ?? null,
					language: item.language,
				})),
		});
	}

	/** The categories of a page, whose names are the same in every language and whose titles are not. */
	async function categoriesOf(
		{ categories }: Page,
		language: string,
	): Promise<Result<ScreenLink[], WikiSourceError>> {
		let titles = await categoryTitles(source, categories, language);
		if (isFailure(titles)) return titles;
		return success(
			categories.map((name) => ({
				label: titles.data.get(name) ?? name,
				href: addresses.category(name, language),
				current: false,
			})),
		);
	}

	function frameOf(language: string, languages: LanguageLink[], links: ScreenLink[]): ScreenFrame {
		return {
			name: options.name,
			home: addresses.home(language),
			menu: links,
			language,
			languages,
			tools: {
				search: addresses.search(language),
				index: addresses.index(language),
				random: addresses.random(language),
			},
			license: options.license ?? null,
			translate: translatorFor(language),
		};
	}

	/**
	 * Every language is linked when the fallback has the page, since each shows it at least untranslated.
	 * Only real translations are alternates, and the canonical address is the one in the page's language.
	 */
	async function preparePage(found: PageFound): Promise<Result<Prepared, ScreenError>> {
		let { page, language, translations } = found;
		let [links, siblings, categories, article] = await Promise.all([
			menuOf(language, page.slug),
			siblingsOf(page, language),
			categoriesOf(page, language),
			renderers.renderArticle(page, {
				source,
				addresses,
				language,
				translate: translatorFor(language),
				tags: options.tags ?? {},
				navBoxes: options.navBoxes ?? {},
			}),
		]);
		if (isFailure(links)) return links;
		if (isFailure(siblings)) return siblings;
		if (isFailure(categories)) return categories;
		if (isFailure(article)) return article;

		let frame = frameOf(
			language,
			linksTo(page.slug, translations.includes(fallback) ? codes : translations, language),
			links.data,
		);

		return success({
			screen: {
				...frame,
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
				canonical: addressOf(addresses, page.slug, page.language),
				alternates: translations.map((code) => ({
					language: code,
					href: addressOf(addresses, page.slug, code),
				})),
				index: true,
			},
		});
	}

	/** Links languages to their home pages, since the missing page is missing in most of them. */
	async function prepareMissing(
		missing: PageMissing,
		pathname: string,
	): Promise<Result<Prepared, ScreenError>> {
		let { language, slug, translations } = missing;
		let links = await menuOf(language, null);
		if (isFailure(links)) return links;
		let frame = frameOf(language, linksTo(HOME_SLUG, codes, language), links.data);
		return success({
			screen: {
				...frame,
				template: "not-found",
				available: slug === null ? [] : linksTo(slug, translations, language),
			},
			about: {
				title: frame.translate("missing.title"),
				description: frame.translate("missing.text"),
				canonical: pathname,
				alternates: [],
				index: false,
			},
		});
	}

	async function fail(error: ScreenError, pathname: string): Promise<Response> {
		currentLog()?.fail(error);
		return text(InternalServerError.statusText, {
			...InternalServerError,
			headers: await cacheHeaders("failure", pathname, version),
		});
	}

	async function draw(
		context: RequestContext,
		{ screen, about }: Prepared,
		init: ResponseInit,
	): Promise<Response> {
		let body = renderers.renderScreen(screen, theme, options.components ?? {});
		if (isFailure(body)) return await fail(body.error, context.url.pathname);

		let styles = stylesheet(theme, "page" in screen ? screen.page.color : undefined);
		return await options.render(
			context,
			{ ...about, language: screen.language, stylesheet: styles, body: body.data },
			init,
		);
	}

	return async function respond(context) {
		let { pathname, search } = context.url;
		let resolved = await resolve(pathname, {
			source,
			addresses,
			fallback,
			translations: codes.slice(1),
		});
		if (isFailure(resolved)) return await fail(resolved.error, pathname);

		let resolution = resolved.data;
		if (resolution.kind === "redirect") {
			return redirect(resolution.location + search, {
				status: resolution.permanent ? redirect.Status.Permanent : redirect.Status.Temporary,
				headers: await cacheHeaders("redirect", pathname, version),
			});
		}

		if (resolution.kind === "missing") {
			let missing = await prepareMissing(resolution, pathname);
			if (isFailure(missing)) return await fail(missing.error, pathname);
			return await draw(context, missing.data, {
				...NotFound,
				headers: await cacheHeaders("missing", pathname, version),
			});
		}

		let headers = await cacheHeaders("page", pathname, version);
		let current = await conditional(context.request, new Response(null, { ...Ok, headers }));
		if (current.status !== Ok.status) return current;

		let prepared = await preparePage(resolution);
		if (isFailure(prepared)) return await fail(prepared.error, pathname);
		return await draw(context, prepared.data, { ...Ok, headers });
	};
}
