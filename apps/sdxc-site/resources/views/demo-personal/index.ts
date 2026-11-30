/**
 * The personal-site demos `/showcase/:slug/demo` serves, discovered from
 * `resources/views/demo-personal/<site>/index.tsx`. Each site routes its own pages, since a
 * personal site's rooms each keep their own content model rather than one post type.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import type { PaletteScale } from "~/resources/components/demo-theme";

import routes from "~/routes/web";

/** What a site's router reads to draw one page: the path under the site and the request. */
export interface DemoPersonalContext {
	slug: string;
	/** The page path under the site, without slashes at either end; `""` is the home. */
	path: string;
	/** The path split on `/`, empty on the home. */
	segments: string[];
	/** The request's query, for search, filters and pages. */
	query: URLSearchParams;
	/** Builds an address under the site from a page path; none is the home. */
	href: (page?: string) => string;
	/**
	 * The request the page answers, so a site can render what a visitor chose earlier, such
	 * as reading preferences kept in a cookie the site lists in {@link DemoPersonalSite.cookies}.
	 */
	request: Request;
}

/** One page a site draws, with the title the document carries. */
export interface DemoPersonalPage {
	/** The page's own title; the site's name is appended unless it is the site's name. */
	title: string;
	body: RemixNode;
}

/** What a site's form post is read with: the context of the page it posted to and its fields. */
export interface DemoPersonalSubmission extends DemoPersonalContext {
	form: FormData;
}

/**
 * Where a form post lands: an address under the site, or an address with the cookies the
 * post sets, such as reading preferences the site's pages render from.
 */
export type DemoPersonalRedirect = string | { location: string; cookies: string[] };

/** One personal-site demo: an invented owner's home on the web, routed and drawn by itself. */
export interface DemoPersonalSite {
	/** The site's name, which every document title carries. */
	name: string;
	/** Which kind of personal site the demo shows ("Digital house"), for the cards linking to it. */
	kind: string;
	/** Who the site belongs to and what they keep there, in a few words. */
	tagline: string;
	/** A few words on the palette, type and shapes the site commits to. */
	artDirection: string;
	/** One sentence for the meta description. */
	description: string;
	/** The palettes and tokens a gallery miniature of the site is themed with. */
	theme: {
		brand: PaletteScale;
		neutral?: PaletteScale;
		tokens?: Record<`--${string}`, string>;
	};
	/**
	 * Draws the page a path names, from the site's own header to its own footer.
	 *
	 * @returns The page, or `null` for a path the site has no page at, which answers
	 * {@link DemoPersonalSite.notFound} with a `404`.
	 */
	render: (
		context: DemoPersonalContext,
	) => DemoPersonalPage | null | Promise<DemoPersonalPage | null>;
	/**
	 * The path of every page the site has, `""` for the home, so a test can open each one
	 * and follow every link it draws.
	 */
	pages: () => string[] | Promise<string[]>;
	/** Draws the site's own 404 page, inside its own frame. */
	notFound: (context: DemoPersonalContext) => RemixNode;
	/**
	 * Takes a form posted to one of the site's pages, such as a guestbook entry or reading
	 * preferences, and answers with a redirect.
	 *
	 * @returns Where to send the visitor, with any `Set-Cookie` values to send along, or
	 * `null` for a page that takes no posts.
	 */
	submit?: (
		submission: DemoPersonalSubmission,
	) => DemoPersonalRedirect | null | Promise<DemoPersonalRedirect | null>;
	/**
	 * The cookies the site's pages render from, such as reading preferences. A stored copy of
	 * a page is kept per value of each, so no visitor gets another's.
	 */
	cookies?: readonly string[];
}

/**
 * Every personal-site folder's entry, keyed by its path relative to this file. A new demo is
 * one folder holding an `index.tsx`; its folder name is its slug.
 */
const SITE_MODULES = import.meta.glob<DemoPersonalSite>("./*/index.tsx", { import: "default" });

/**
 * Loads the personal site a slug names.
 *
 * @param slug The `:slug` the request carried.
 * @returns The site, or `null` for a slug no folder answers to.
 */
export async function findDemoPersonalSite(slug: string): Promise<DemoPersonalSite | null> {
	let key = `./${slug}/index.tsx`;
	if (!Object.hasOwn(SITE_MODULES, key)) return null;
	return (await SITE_MODULES[key]?.()) ?? null;
}

/**
 * The slugs the personal sites answer under `/showcase/:slug/demo`, in folder-name order.
 *
 * @returns One slug per personal-site folder.
 */
export function listDemoPersonalSlugs(): string[] {
	return Object.keys(SITE_MODULES)
		.map((key) => key.slice(2, -"/index.tsx".length))
		.sort();
}

/**
 * Builds the addresses of one personal site, so its pages name each other by their path. An
 * empty path is the home, which carries no trailing slash.
 *
 * @param slug The demo's folder name.
 * @example demoPersonalHref("curio")("records/blue-hour") // "/showcase/curio/demo/records/blue-hour"
 */
export function demoPersonalHref(slug: string): (page?: string) => string {
	return (page) => routes.showcase.demo.href({ slug, page: page || undefined });
}
