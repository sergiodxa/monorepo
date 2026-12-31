/**
 * What the stories share: the site's document around a page, one moment every sample happens at,
 * and pictures that load from the page itself. The stories server adds the real stylesheets and
 * script to the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { StoryFrames } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { isFailure } from "@sdxc/result";
import { is, maxIs, mi, p } from "@sdxc/u/size";

import type { SearchDocument, SearchKind } from "~/app/services/search-query";
import type { Sponsor } from "~/app/services/sponsors";

import { kindNamed, matchDocuments, parseSearch } from "~/app/services/search-query";
import { SearchResults } from "~/app/services/search-results";
import DocumentLayout from "~/resources/layouts/document";
import { SearchFrameView } from "~/resources/views/search-frame";
import routes from "~/routes/web";

/** The assets of a page with nothing of its own to load. */
export const STORY_ASSETS: DocumentAssets = {
	stylesheets: [],
	script: { href: "data:text/javascript,", preloads: [], importMap: { imports: {} } },
};

/** A profile picture that loads from the page itself. */
export const STORY_PICTURE = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="#7a8aa8" d="M0 0h1v1H0z"/></svg>',
)}`;

namespace StoryPage {
	export interface Props {
		children: RemixNode;
		/** Whether the site footer closes the page, which every page outside the docs shell has. */
		siteFooter?: boolean;
		/** Selector of the control the stories browser presses once the page is up. */
		press?: string;
	}
}

/** The document a controller puts around a page, so the page fills its window. */
export function StoryPage(handle: Handle<StoryPage.Props>) {
	return () => (
		<DocumentLayout
			assets={STORY_ASSETS}
			title="Story"
			analytics={false}
			siteFooter={handle.props.siteFooter}
		>
			{handle.props.press ? (
				<div data-story-press={handle.props.press} mix={is("100%")}>
					{handle.props.children}
				</div>
			) : (
				handle.props.children
			)}
		</DocumentLayout>
	);
}

/** Shortens a corpus entry to what tells it apart. */
function entry(
	kind: SearchKind,
	href: string,
	page: string,
	title: string,
	section: string,
	summary?: string,
): SearchDocument {
	return { kind, href, page, title, section, summary };
}

const COOKIES = "Keep a session in a signed cookie";

/** A small corpus with every kind of page, pages with headings, and enough to fill two pages. */
export const STORY_SEARCH_DOCUMENTS: SearchDocument[] = [
	entry(
		"guide",
		"/docs/identity-and-security/session-cookies",
		COOKIES,
		COOKIES,
		"Identity and security",
		"Sign a cookie, read it back on every request and rotate its secret without signing anyone out.",
	),
	entry(
		"guide",
		"/docs/identity-and-security/session-cookies#rotate-the-secret",
		COOKIES,
		"Rotate the cookie secret",
		"Identity and security",
	),
	entry(
		"guide",
		"/docs/identity-and-security/session-cookies#test-it",
		COOKIES,
		"Test the cookie",
		"Identity and security",
	),
	entry(
		"api",
		"/pkg/http",
		"@sdxc/http",
		"@sdxc/http",
		"Packages › HTTP",
		"Typed readers and writers for the headers, cookies and bodies of a Request and a Response.",
	),
	entry("api", "/pkg/http/api#cookies", "@sdxc/http", "cookies()", "Packages › HTTP"),
	entry(
		"u",
		"/pkg/u/utilities/bg",
		"background-color",
		"background-color",
		"@sdxc/u · Color",
		"Sets the background of an element, a cookie banner included, from a role of the theme.",
	),
	entry(
		"ui",
		"/pkg/ui/components/callout",
		"Callout",
		"Callout",
		"@sdxc/ui · Components",
		"An aside in the flow of a page, such as a note about the cookies it sets.",
	),
	...Array.from({ length: 24 }, (_, index) =>
		entry(
			"guide",
			`/docs/recipes/recipe-${index + 1}`,
			`Recipe ${index + 1}`,
			`Recipe ${index + 1}: answer a webhook`,
			"Recipes",
			"Verify the signature, queue the work and answer before the sender gives up.",
		),
	),
];

/** Rows the dialog lists before it points at the full page. */
const SUGGESTION_ROWS = 7;

/** What the search dialog shows for a text, found in the sample corpus. */
export function storySuggestions(
	text: string,
	kind: SearchKind | null = null,
): SearchResults.Suggestions {
	let parsed = parseSearch(text);
	if (isFailure(parsed)) return SearchResults.invalid(text, parsed.error);
	if (parsed.data === null) return SearchResults.blank();
	return SearchResults.suggestions({
		query: text,
		parsed: parsed.data,
		matches: matchDocuments(STORY_SEARCH_DOCUMENTS, parsed.data),
		kind,
		limit: SUGGESTION_ROWS,
		unfiltered: matchDocuments(STORY_SEARCH_DOCUMENTS, { ...parsed.data, filters: [] }),
	});
}

namespace StoryBlock {
	/** Props accepted by {@link StoryBlock}. */
	export interface Props {
		/** The part, laid out by itself. */
		children: RemixNode;
		/** Whether the part sits in the docs shell's reading column, with the page's padding around it. */
		column?: boolean;
		/** What to press once the story loads, to show the part as pressing leaves it. */
		press?: string;
	}
}

/** A part of a page at the full width of the frame, in normal flow, as its section would hold it. */
export function StoryBlock(handle: Handle<StoryBlock.Props>) {
	return () => (
		<div
			data-story-press={handle.props.press}
			mix={handle.props.column ? [is("100%"), maxIs("50rem"), mi("auto"), p(8, 4)] : [is("100%")]}
		>
			{handle.props.children}
		</div>
	);
}

/** One page of the search page's results for a text, found in the sample corpus. */
export function storySearchPage(text: string, page = 1, perPage = 20): SearchResults.Model {
	let parsed = parseSearch(text);
	if (isFailure(parsed)) return SearchResults.invalid(text, parsed.error);
	if (parsed.data === null) return SearchResults.blank();
	return SearchResults.results({
		query: text,
		parsed: parsed.data,
		matches: matchDocuments(STORY_SEARCH_DOCUMENTS, parsed.data),
		page,
		perPage,
		url: new URL(`https://example.com/search?${new URLSearchParams({ q: text })}`),
	});
}

/** Answers the search dialog's frame from the sample corpus, as every page's header asks for it. */
export const STORY_SEARCH_FRAMES = {
	[routes.searchFrame.href()]: (url: URL) => (
		<SearchFrameView
			model={storySuggestions(
				url.searchParams.get("q") ?? "",
				kindNamed(url.searchParams.get("kind") ?? ""),
			)}
		/>
	),
} satisfies StoryFrames;

/** Invented people and teams who fund the work, whose pictures load from the page itself. */
export function storySponsors(count: number): Sponsor[] {
	let names = [
		"Ada Lovelace",
		"Northwind",
		"Grace Hopper",
		"The Very Long Company Name Cooperative",
	];
	return Array.from({ length: count }, (_, index) => ({
		login: `sponsor-${index}`,
		name: names[index % names.length] ?? "",
		avatarUrl: STORY_PICTURE,
		url: "https://example.com",
	}));
}
