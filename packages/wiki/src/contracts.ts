/**
 * The seams between the parts of the package: rendering a page's text, drawing a screen with the theme,
 * and handing the result to the app's document. Each part is written and tested against these.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RequestContext } from "@remix-run/fetch-router";
import type { LiquidComponentDefinition } from "@sdxc/liquid/remix";
import type { Markdown } from "@sdxc/markdown";
import type { MarkdownComponent } from "@sdxc/markdown/remix";
import type { Result } from "@sdxc/result";

import type { Addresses } from "./addresses.js";
import type { WikiContentError, WikiSourceError, WikiThemeError } from "./errors.js";
import type { WikiLocalization, WikiTranslate } from "./localization/index.js";
import type { Page, WikiSource } from "./types.js";

/** A tag pages may use, with the component that draws it. */
export interface WikiTag extends Markdown.TagDefinition {
	component: MarkdownComponent;
}

/** What rendering a page's text needs beyond the page. */
export interface ArticleContext {
	source: WikiSource;
	addresses: Addresses;
	/** The language of the interface and of its links, which a page shown untranslated differs from. */
	language: string;
	translate: WikiTranslate;
	/** The app's tags, added to the package's. */
	tags: Record<string, WikiTag>;
}

/** A heading of the page, with those below it. */
export interface ContentsEntry {
	id: string;
	text: string;
	children: ContentsEntry[];
}

/** A highlighted row of the infobox as plain text, for a theme that shows it large. */
export interface ArticleFact {
	id: string;
	label: string;
	value: string;
}

/** A page's text, ready for a template to place. */
export interface Article {
	content: RemixNode;
	/** `null` for a page without one. */
	infobox: RemixNode | null;
	/** The "for other uses" line; `null` for a page without one. */
	see: RemixNode | null;
	/** The highlighted rows of the infobox, with spoilers left out. */
	facts: ArticleFact[];
	contents: ContentsEntry[];
	/** The first paragraph as plain text, with spoilers left out. */
	description: string;
}

/** Turns a page into an {@link Article}. */
export type RenderArticle = (
	page: Page,
	context: ArticleContext,
) => Promise<Result<Article, WikiContentError | WikiSourceError>>;

/** Changes a theme makes without a template of its own. */
export interface ThemeSettings {
	/** A CSS color, for links and marks. */
	accent?: string;
	/** @default "standard" */
	width?: "standard" | "wide";
	/** The address of an image shown in place of the wiki's name. */
	logo?: string;
	/** Whether pictures are pixel art, which grows to fill its place with its pixels sharp. */
	pixelated?: boolean;
}

/** How a wiki looks: every template and all of its styles, the app's own files included. */
export interface Theme {
	/** Liquid text by file name, such as `article.boss.liquid`. */
	templates: Record<string, string>;
	/** Everything the screens need styled, with what the settings change. */
	stylesheet: string;
	settings: ThemeSettings;
}

/** A link in a menu. */
export interface ScreenLink {
	label: string;
	href: string;
	current: boolean;
}

/** A link to the same screen in another language. */
export interface LanguageLink extends ScreenLink {
	language: string;
}

/** A page of the same group as the one being read. */
export interface ScreenSibling extends ScreenLink {
	icon: string | null;
	/** The code of the language its title is in. */
	language: string;
}

/** The neighbors of a page, in the order its group lists them. */
export interface ScreenSiblings {
	/** The group's name, or the title of the page about it. */
	title: string;
	/** The page about the group; `null` when nobody has written one. */
	href: string | null;
	/** The page being read included, when it is one of them. */
	items: ScreenSibling[];
}

/** What every screen has around it. */
export interface ScreenFrame {
	/** The wiki's name. */
	name: string;
	home: string;
	menu: ScreenLink[];
	/** The code of the interface's language. */
	language: string;
	languages: LanguageLink[];
	translate: WikiTranslate;
}

/** A page's screen; `home` is the page a wiki opens with. */
export interface ArticleScreen extends ScreenFrame {
	template: "article" | "home";
	page: Page;
	article: Article;
	/** `null` for a page with no group. */
	siblings: ScreenSiblings | null;
}

/** The screen for an address with no page. */
export interface NotFoundScreen extends ScreenFrame {
	template: "not-found";
	/** Languages the page does exist in. */
	available: LanguageLink[];
}

/** Every screen a theme draws. */
export type Screen = ArticleScreen | NotFoundScreen;

/** Draws a screen with the theme's template, or the package's where the theme has none. */
export type RenderScreen = (
	screen: Screen,
	theme: Theme,
	components: Record<string, LiquidComponentDefinition>,
) => Result<RemixNode, WikiThemeError>;

/** What the app's document needs from a screen. */
export interface WikiDocument {
	title: string;
	description: string;
	/** The code for `<html lang>`. */
	language: string;
	/** The path search engines should index. */
	canonical: string;
	/** The page's translations, for `<link rel="alternate" hreflang>`. */
	alternates: { language: string; href: string }[];
	/** Whether search engines may index the address. */
	index: boolean;
	/** The theme's styles, for a `<style>` in the head. */
	stylesheet: string;
	body: RemixNode;
}

/** What configures a wiki. */
export interface WikiOptions {
	name: string;
	/** The path the wiki is mounted at, such as `/wiki` or `/`. */
	base: string;
	/** The language of the pages with no language folder, which the others fall back to. */
	language: WikiLocalization;
	translations?: WikiLocalization[];
	source: WikiSource;
	/**
	 * The pages of the main menu, by title or address, in order. One with no page yet is left out, so
	 * the menu grows as pages are written.
	 */
	menu?: string[];
	/**
	 * Names the build the pages come from, such as a commit. With it pages are cached, by shared
	 * caches too, and an unchanged one answers 304; without it a browser asks for the page every
	 * time. A shared cache replays a CSP nonce to every reader, so cached pages need a policy without one.
	 */
	version?: string;
	/** @default classic() */
	theme?: Theme;
	tags?: Record<string, WikiTag>;
	/** Components templates may use, by element name. */
	components?: Record<string, LiquidComponentDefinition>;
	/** Puts a screen in the app's document; the response carries the status and headers of `init`. */
	render(
		context: RequestContext,
		document: WikiDocument,
		init: ResponseInit,
	): Response | Promise<Response>;
}
