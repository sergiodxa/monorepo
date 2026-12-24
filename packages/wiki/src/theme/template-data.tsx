/**
 * Everything a template is given: its variables, the `wiki-*` elements it places and the `t` filter.
 * Themes in other repositories are written against these names, so renaming or removing one is a
 * breaking change of the package.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { Liquid } from "@sdxc/liquid";
import type { LiquidComponentDefinition } from "@sdxc/liquid/remix";

import type {
	ArticleFact,
	LanguageLink,
	Screen,
	ScreenLink,
	ScreenSiblings,
	ThemeSettings,
} from "../contracts.js";
import type { Page } from "../types.js";

import { SpoilerToggle } from "../article/spoiler-setting.js";
import { safeURL } from "../article/urls.js";
import { ENGLISH } from "../localization/messages.js";

import { safeColor } from "./color.js";

/** The wiki itself. */
export interface TemplateWiki {
	name: string;
	/** The address of the home page in the interface's language. */
	home: string;
	/** The address of the image shown in place of the name, or `null`. */
	logo: string | null;
	/** The main menu, empty for a wiki that configures none. */
	menu: TemplateLink[];
}

/** A link of a menu. */
export interface TemplateLink {
	label: string;
	href: string;
	/** Whether it leads to the page being read. */
	current: boolean;
}

/** A page of the same group as the one being read. */
export interface TemplateSibling extends TemplateLink {
	/** The address of a small image, or `null`. */
	icon: string | null;
	/** The code of the language its label is in. */
	language: string;
}

/** The pages of the group the page belongs to. */
export interface TemplateSiblings {
	/** The group's name. */
	title: string;
	/** The page about the group, or `null`. */
	href: string | null;
	items: TemplateSibling[];
	/** The one before the page being read, or `null`. */
	previous: TemplateSibling | null;
	/** The one after it, or `null`. */
	next: TemplateSibling | null;
}

/** A row of the infobox its page chose to show large. */
export interface TemplateFact {
	id: string;
	label: string;
	/** Plain text. */
	value: string;
}

/** The main picture of a page. */
export interface TemplateImage {
	src: string;
	alt: string;
}

/** The page being read. */
export interface TemplatePage {
	title: string;
	/** Its address below the wiki's base, the same in every language. */
	slug: string;
	/** The code of the language its text is in, for the `lang` of what shows that text. */
	language: string;
	/** The template's variant, such as `boss`, or `null`. */
	template: string | null;
	/** Named as in the fallback language. */
	categories: string[];
	/** The address of a small image, or `null`. */
	icon: string | null;
	/** The first picture of its infobox, or `null`. */
	image: TemplateImage | null;
	/** Its own color, already in `--wiki-accent`, or `null`. */
	color: string | null;
	/** The highlighted rows of its infobox, for a template that shows them large. */
	facts: TemplateFact[];
	disambiguation: boolean;
	/** Whether the text is in the fallback language because the interface's has none. */
	untranslated: boolean;
	/** Whether `<wiki-infobox />` has something to show. */
	infobox: boolean;
	/** Whether `<wiki-see />` has something to show. */
	see: boolean;
	/** The first paragraph as plain text. */
	description: string;
	/** The day it last changed, written in the interface's language, or `null`. */
	updated: string | null;
	/** The same moment for a `datetime` attribute, or `null`. */
	updated_at: string | null;
}

/** A heading of the page and those below it. */
export interface TemplateContents {
	/** The heading's `id`, for a link to `#id`. */
	id: string;
	text: string;
	children: TemplateContents[];
}

/** A link to the same page in another language. */
export interface TemplateLanguage {
	/** Its code, for `lang` and `hreflang`. */
	language: string;
	/** Its name in itself, such as `Español`. */
	label: string;
	href: string;
	current: boolean;
}

/**
 * The variables of every template, `layout.liquid` included. All of them exist on every screen, empty
 * or `null` where they do not apply, because reading one that does not exist is reported as an error.
 */
export interface TemplateVariables {
	/** `article`, `home` or `not-found`. */
	screen: Screen["template"];
	wiki: TemplateWiki;
	/** The code of the interface's language. */
	language: string;
	/** That language's name as a sentence in it writes it, such as `español`. */
	language_name: string;
	/** The screen in every language it can be read in, the current one included. */
	languages: TemplateLanguage[];
	/** `null` when `screen` is `not-found`. */
	page: TemplatePage | null;
	contents: TemplateContents[];
	/** The neighbors of the page, or `null` for one in no group. */
	siblings: TemplateSiblings | null;
	/** Languages a missing page does exist in; empty on every other screen. */
	available: TemplateLanguage[];
}

/** The elements a template places, each drawn by the package and written as `<wiki-content />`. */
export type TemplateElement =
	/** The page's text. */
	| "wiki-content"
	/** The box of facts, or nothing for a page without one. */
	| "wiki-infobox"
	/** The "for other uses" line, or nothing for a page without one. */
	| "wiki-see"
	/** The button that shows or hides every spoiler, visible once the document runs `SpoilerScript`. */
	| "wiki-spoilers"
	/** The screen's own template, which only `layout.liquid` places. */
	| "wiki-screen";

/** A filter's options hold what its message reads, typed by the message and known only to the template. */
type AnyTranslate = (key: string, values: Record<string, unknown>) => string;

/** Copies a language link so a template sees only the documented fields. */
function templateLanguage(link: LanguageLink): TemplateLanguage {
	return { language: link.language, label: link.label, href: link.href, current: link.current };
}

/** Copies a menu's link likewise. */
function templateLink(link: ScreenLink): TemplateLink {
	return { label: link.label, href: link.href, current: link.current };
}

/** Finds the neighbors on both sides, since a template can only look at one item at a time. */
function templateSiblings(siblings: ScreenSiblings): TemplateSiblings {
	let items = siblings.items.map(({ icon, language, ...link }) => ({
		...templateLink(link),
		icon: icon === null ? null : (safeURL(icon) ?? null),
		language,
	}));
	let current = items.findIndex((item) => item.current);
	return {
		title: siblings.title,
		href: siblings.href,
		items,
		previous: items[current - 1] ?? null,
		next: current === -1 ? null : (items[current + 1] ?? null),
	};
}

/** The first picture a page's infobox may show. */
function templateImage(page: Page): TemplateImage | null {
	let image = page.infobox?.images?.find((candidate) => safeURL(candidate.src) !== undefined);
	if (image === undefined) return null;
	return { src: image.src, alt: image.alt ?? image.caption ?? page.title };
}

/** Copies a fact likewise. */
function templateFact({ id, label, value }: ArticleFact): TemplateFact {
	return { id, label, value };
}

/** Whether the interface has a message at a dotted key. */
function hasMessage(key: string): boolean {
	let value: unknown = ENGLISH;
	for (let part of key.split(".")) {
		if (typeof value !== "object" || value === null || !Object.hasOwn(value, part)) return false;
		value = (value as Record<string, unknown>)[part];
	}
	return typeof value === "string";
}

/** What a template is told of the page a screen shows. */
function templatePage(screen: Screen): TemplatePage | null {
	if (screen.template === "not-found") return null;
	let { article, language, page } = screen;
	return {
		title: page.title,
		slug: page.slug,
		language: page.language,
		template: page.template ?? null,
		categories: page.categories,
		icon: page.icon ?? null,
		image: templateImage(page),
		color: safeColor(page.color) ?? null,
		facts: article.facts.map(templateFact),
		disambiguation: page.disambiguation ?? false,
		untranslated: page.language !== language,
		infobox: article.infobox !== null,
		see: article.see !== null,
		description: article.description,
		updated: page.updatedAt
			? new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(
					page.updatedAt,
				)
			: null,
		updated_at: page.updatedAt?.toISOString() ?? null,
	};
}

/**
 * @param screen - What is being drawn
 * @param settings - The theme's settings
 * @returns The variables of the screen's template and of the layout around it
 */
export function templateVariables(screen: Screen, settings: ThemeSettings): TemplateVariables {
	let names = new Intl.DisplayNames([screen.language], { type: "language" });
	return {
		screen: screen.template,
		wiki: {
			name: screen.name,
			home: screen.home,
			logo: settings.logo ?? null,
			menu: screen.menu.map(templateLink),
		},
		language: screen.language,
		language_name: names.of(screen.language) ?? screen.language,
		languages: screen.languages.map(templateLanguage),
		page: templatePage(screen),
		contents: screen.template === "not-found" ? [] : screen.article.contents,
		siblings:
			screen.template === "not-found" || screen.siblings === null
				? null
				: templateSiblings(screen.siblings),
		available: screen.template === "not-found" ? screen.available.map(templateLanguage) : [],
	};
}

/**
 * The filters added to Liquid's own. `t` writes a message of the interface by its key, with the values
 * the message reads: `{{ "page.updated" | t: date: page.updated }}`.
 *
 * @param screen - What is being drawn, whose language the messages are in
 */
export function templateFilters(screen: Screen): Record<string, Liquid.Filter> {
	let translate = screen.translate as unknown as AnyTranslate;
	return {
		t(input, _args, values) {
			let key = String(input);
			if (!hasMessage(key)) throw new Error(`The interface has no message '${key}'`);
			return translate(key, values);
		},
	};
}

/** An element that shows a node as it is. */
function place(node: RemixNode): LiquidComponentDefinition {
	return {
		component: function Placed() {
			return () => node;
		},
	};
}

/**
 * @param screen - What is being drawn
 * @param content - The screen's own template already drawn, which the layout surrounds
 * @returns The component of every {@link TemplateElement}
 */
export function templateElements(
	screen: Screen,
	content: RemixNode,
): Record<TemplateElement, LiquidComponentDefinition> {
	let article = screen.template === "not-found" ? null : screen.article;
	return {
		"wiki-content": place(article?.content ?? null),
		"wiki-infobox": place(article?.infobox ?? null),
		"wiki-see": place(article?.see ?? null),
		"wiki-spoilers": place(<SpoilerToggle translate={screen.translate} class="wiki-spoilers" />),
		"wiki-screen": place(content),
	};
}
