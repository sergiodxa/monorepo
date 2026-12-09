/**
 * HTTP controller for `/uses`: the designed page listing what the author works with, and the
 * same list as Markdown at `/uses.md`. Each answers in the reader's language, English or
 * Spanish, from the same structured page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as ct from "@sdxc/http/content-type";
import { accepts } from "@sdxc/http/negotiate";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { UsesPage } from "~/app/services/uses";

import { STATIC_PAGE, TAGS } from "~/app/initializers/cache";
import { resolvePageLocale } from "~/app/services/page-locale";
import { usesFor, usesMarkdown } from "~/app/services/uses";
import { UsesView } from "~/resources/views/uses";
import routes from "~/routes/web";

/** The page in the request's language, from `?lang=` or `Accept-Language`. */
function pageFor(ctx: AppContext): UsesPage {
	return usesFor(resolvePageLocale(ctx.url, ctx.request.headers.get("Accept-Language")));
}

/** Builds a Markdown response with the site's Markdown content type. */
function markdown(body: string): Response {
	return new Response(body, {
		headers: { "Content-Type": ct.Markdown, Vary: "Accept, Accept-Language" },
	});
}

/**
 * Renders the page, or its Markdown when the request prefers it. HTML is the shared
 * edge copy for this path; Markdown is answered only for this request.
 *
 * @returns The `/uses` page or its Markdown.
 */
export default createAction(routes.uses, async (ctx) => {
	let page = pageFor(ctx);
	if (accepts(ctx.request).preferred(ct.HTML, ct.Markdown) === ct.Markdown) {
		return markdown(usesMarkdown(page));
	}
	ctx.cache(STATIC_PAGE, TAGS.page("/uses"));
	return ctx.render(UsesView, { page }, { headers: { Vary: "Accept, Accept-Language" } });
});

/**
 * Serves the page as Markdown whatever the request accepts; the extension is an explicit
 * request, so it overrides negotiation. `?lang=` picks the language as on the page.
 *
 * @returns The page's Markdown.
 */
export const markdownPage = createAction(routes.usesMarkdown, async (ctx) =>
	markdown(usesMarkdown(pageFor(ctx))),
);
