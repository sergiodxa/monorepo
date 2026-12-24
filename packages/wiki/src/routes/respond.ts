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

import { conditional, etag, Policies, policy } from "@sdxc/http/cache";
import { redirect, text } from "@sdxc/http/response";
import { InternalServerError, NotFound, Ok } from "@sdxc/http/status-code";
import { currentLog } from "@sdxc/logger";
import { isFailure, isSuccess, success } from "@sdxc/result";

import type {
	LanguageLink,
	RenderArticle,
	RenderScreen,
	Screen,
	ScreenFrame,
	Theme,
	WikiDocument,
} from "../contracts.js";
import type { WikiContentError, WikiSourceError, WikiThemeError } from "../errors.js";
import type { WikiTranslate } from "../localization/index.js";

import { createAddresses } from "../addresses.js";
import { wikiTranslate } from "../localization/define.js";

import type { RoutesOptions } from "./options.js";
import type { PageFound, PageMissing } from "./resolve.js";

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

/** The theme of a wiki that configures none: the package's templates and styles alone. */
const DEFAULT_THEME: Theme = { templates: {}, stylesheet: "", settings: {} };

/** How long any cache reuses a page before asking again, and so how long a deploy takes to show. */
const PAGE_MAX_AGE = "5 minutes";

/** Short enough for a page written after its address was asked for to appear soon. */
const BRIEF_MAX_AGE = "1 minute";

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
	options: RoutesOptions,
	renderers: Renderers,
): (context: RequestContext) => Promise<Response> {
	let { source, version, theme = DEFAULT_THEME } = options;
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

	function frameOf(language: string, languages: LanguageLink[]): ScreenFrame {
		return {
			name: options.name,
			home: addresses.home(language),
			language,
			languages,
			translate: translatorFor(language),
		};
	}

	/**
	 * Every language is linked when the fallback has the page, since each shows it at least untranslated.
	 * Only real translations are alternates, and the canonical address is the one in the page's language.
	 */
	async function preparePage(found: PageFound): Promise<Result<Prepared, ScreenError>> {
		let { page, language, translations } = found;
		let frame = frameOf(
			language,
			linksTo(page.slug, translations.includes(fallback) ? codes : translations, language),
		);
		let article = await renderers.renderArticle(page, {
			source,
			addresses,
			language,
			translate: frame.translate,
			tags: options.tags ?? {},
		});
		if (isFailure(article)) return article;

		return success({
			screen: {
				...frame,
				template: page.slug === HOME_SLUG ? "home" : "article",
				page,
				article: article.data,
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
	function prepareMissing(missing: PageMissing, pathname: string): Prepared {
		let { language, slug, translations } = missing;
		let frame = frameOf(language, linksTo(HOME_SLUG, codes, language));
		return {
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
		};
	}

	/**
	 * The validator names the build and the address: the app's document carries values made for each
	 * request, such as a script nonce, which would give an unchanged page a different one every time.
	 */
	async function pageHeaders(pathname: string): Promise<Headers> {
		if (!version) {
			return new Headers({
				"Cache-Control": policy({ visibility: "public", noCache: true }).toString(),
			});
		}

		let headers = new Headers({
			"Cache-Control": policy({ visibility: "public", maxAge: PAGE_MAX_AGE }).toString(),
		});
		let tag = await etag(JSON.stringify([version, pathname]), { weak: true });
		if (isSuccess(tag)) headers.set("ETag", tag.data);
		return headers;
	}

	function briefHeaders(): Headers {
		return new Headers({
			"Cache-Control": policy({ visibility: "public", maxAge: BRIEF_MAX_AGE }).toString(),
		});
	}

	function fail(error: ScreenError): Response {
		currentLog()?.fail(error);
		return text(InternalServerError.statusText, {
			...InternalServerError,
			headers: { "Cache-Control": Policies.noStore().toString() },
		});
	}

	async function draw(
		context: RequestContext,
		{ screen, about }: Prepared,
		init: ResponseInit,
	): Promise<Response> {
		let body = renderers.renderScreen(screen, theme, options.components ?? {});
		if (isFailure(body)) return fail(body.error);

		return await options.render(
			context,
			{ ...about, language: screen.language, stylesheet: theme.stylesheet, body: body.data },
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
		if (isFailure(resolved)) return fail(resolved.error);

		let resolution = resolved.data;
		if (resolution.kind === "redirect") {
			return redirect(resolution.location + search, {
				status: resolution.permanent ? redirect.Status.Permanent : redirect.Status.Temporary,
				headers: briefHeaders(),
			});
		}

		if (resolution.kind === "missing") {
			return await draw(context, prepareMissing(resolution, pathname), {
				...NotFound,
				headers: briefHeaders(),
			});
		}

		let headers = await pageHeaders(pathname);
		let current = await conditional(context.request, new Response(null, { ...Ok, headers }));
		if (current.status !== Ok.status) return current;

		let prepared = await preparePage(resolution);
		if (isFailure(prepared)) return fail(prepared.error);
		return await draw(context, prepared.data, { ...Ok, headers });
	};
}
