/**
 * What surrounds every screen of a wiki: its menu, its languages and the addresses of its tools. It also
 * holds what each screen is prepared from, worked out once when the wiki is mapped.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { Addresses } from "../addresses.js";
import type {
	ArticleContext,
	LanguageLink,
	RenderArticle,
	RenderScreen,
	Screen,
	ScreenFrame,
	ScreenLink,
	WikiDocument,
	WikiOptions,
} from "../contracts.js";
import type { WikiContentError, WikiSourceError, WikiThemeError } from "../errors.js";
import type { WikiTranslate } from "../localization/index.js";

import { createAddresses } from "../addresses.js";
import { wikiTranslate } from "../localization/define.js";

/** What turns a page into something to look at. */
export interface Renderers {
	renderArticle: RenderArticle;
	renderScreen: RenderScreen;
}

/** Anything that keeps a screen from being drawn. */
export type ScreenError = WikiContentError | WikiSourceError | WikiThemeError;

/** A screen before the theme draws it, with what the document says about it. */
export interface Prepared {
	screen: Screen;
	about: Pick<WikiDocument, "title" | "description" | "canonical" | "alternates" | "index">;
	/** The color of the page it is about. */
	color?: string;
}

/** What makes one screen's frame differ from another's in the same language. */
export interface FrameOptions {
	/** The languages the screen can be read in. */
	languages: string[];
	/** The screen's address in a language. */
	address: (language: string) => string;
	/** The page being read, which its menu entry is marked with; `null` for none. */
	current: string | null;
}

/** What every screen is prepared from. */
export interface ScreenContext {
	options: WikiOptions;
	addresses: Addresses;
	/** The language served without a prefix. */
	fallback: string;
	/** Every configured language, the fallback first. */
	codes: string[];
	renderArticle: RenderArticle;
	translate(language: string): WikiTranslate;
	/** What rendering a page's text needs, for an interface in the language. */
	article(language: string): ArticleContext;
	/** Links to one screen in several languages. */
	languages(codes: string[], current: string, address: FrameOptions["address"]): LanguageLink[];
	frame(language: string, options: FrameOptions): Promise<Result<ScreenFrame, WikiSourceError>>;
}

/** A language's name in that language, capitalized as the start of a menu entry is. */
function nameOf(code: string): string {
	let name = new Intl.DisplayNames(code, { type: "language" }).of(code) ?? code;
	let [first = "", ...rest] = name;
	return first.toLocaleUpperCase(code) + rest.join("");
}

/**
 * @param options - The wiki's options, already checked
 * @param renderArticle - What renders a page's text
 * @returns What prepares every screen; its translators are kept, since each compiles a message once
 */
export function createScreenContext(
	options: WikiOptions,
	renderArticle: RenderArticle,
): ScreenContext {
	let { source, menu = [] } = options;
	let localizations = [options.language, ...(options.translations ?? [])];
	let codes = localizations.map((localization) => localization.code);
	let fallback = options.language.code;
	let addresses = createAddresses({ base: options.base, fallback });
	let names = new Map(codes.map((code) => [code, nameOf(code)]));
	let translators = new Map<string, WikiTranslate>();

	function translate(code: string): WikiTranslate {
		let translator = translators.get(code);
		if (translator === undefined) {
			let localization = localizations.find((entry) => entry.code === code) ?? options.language;
			translator = wikiTranslate(localization);
			translators.set(code, translator);
		}
		return translator;
	}

	function languages(
		shown: string[],
		current: string,
		address: FrameOptions["address"],
	): LanguageLink[] {
		return shown.map((language) => ({
			language,
			label: names.get(language) ?? language,
			href: address(language),
			current: language === current,
		}));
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
				let href = addresses.page(page.slug, language);
				return [{ label: page.title, href, current: page.slug === current }];
			}),
		);
	}

	return {
		options,
		addresses,
		fallback,
		codes,
		renderArticle,
		translate,
		languages,
		article: (language) => ({
			source,
			addresses,
			language,
			translate: translate(language),
			tags: options.tags ?? {},
			navBoxes: options.navBoxes ?? {},
		}),
		async frame(language, screen) {
			let links = await menuOf(language, screen.current);
			if (isFailure(links)) return links;
			return success({
				name: options.name,
				home: addresses.home(language),
				menu: links.data,
				language,
				languages: languages(screen.languages, language, screen.address),
				tools: {
					search: addresses.search(language),
					index: addresses.index(language),
					random: addresses.random(language),
				},
				license: options.license ?? null,
				translate: translate(language),
			});
		},
	};
}
