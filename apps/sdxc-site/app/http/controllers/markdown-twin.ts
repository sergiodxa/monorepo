/**
 * The `.md` twin of every page: a cross-package guide under `/docs`, and every `/pkg` page — the
 * package index, a package's entry page, its API section, each kind's list and each item. A
 * written page is served as the file it already is; a generated one from the records its HTML
 * page draws, so the two agree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { markdownAnswer } from "~/app/http/representation";
import { guideMarkdownHref, readGuide } from "~/app/services/docs";
import { movedGuide } from "~/app/services/legacy-urls";
import {
	apiMarkdown,
	itemMarkdown,
	listMarkdown,
	packagesMarkdown,
	siteMarkdown,
} from "~/app/services/package-site-markdown";
import { findPackageSite, siteKind } from "~/app/services/package-sites";
import routes from "~/routes/web";

/** Serves one cross-package guide's own source; a moved guide's twin redirects to its new twin. */
export default createAction(routes.markdown.docs, async (ctx) => {
	let { slug } = s.parse(s.object({ slug: s.string() }), ctx.params);

	let moved = movedGuide(slug);
	if (moved !== null) {
		return redirect(`${guideMarkdownHref(moved)}${ctx.url.search}`, {
			status: redirect.Status.Permanent,
		});
	}

	return await markdownAnswer(ctx.request, await readGuide(null, slug));
});

/** Serves `/pkg` as Markdown: every package under its group. */
export const packagesMarkdownTwin = createAction(routes.markdown.packages, async (ctx) => {
	return await markdownAnswer(ctx.request, packagesMarkdown());
});

/** Serves a package's entry page as Markdown. */
export const packageMarkdownTwin = createAction(routes.markdown.package, async (ctx) => {
	let { name } = s.parse(s.object({ name: s.string() }), ctx.params);
	let site = findPackageSite(name);
	return await markdownAnswer(ctx.request, site === null ? null : await siteMarkdown(site));
});

/** Serves a package's API section as Markdown. */
export const apiMarkdownTwin = createAction(routes.markdown.api, async (ctx) => {
	let { name } = s.parse(s.object({ name: s.string() }), ctx.params);
	let site = findPackageSite(name);
	return await markdownAnswer(ctx.request, site === null ? null : await apiMarkdown(site));
});

/** Serves one kind's list as Markdown; the gallery honours `?q=` as its page does. */
export const listMarkdownTwin = createAction(routes.markdown.list, async (ctx) => {
	let params = s.parse(s.object({ name: s.string(), kind: s.string() }), ctx.params);
	let site = findPackageSite(params.name);
	let kind = site === null ? null : siteKind(site, params.kind);
	let source =
		site === null || kind === null ? null : await listMarkdown(site, kind, ctx.url.searchParams);
	return await markdownAnswer(ctx.request, source);
});

/** Serves one item as Markdown: a guide's own source, or a catalogue page written from its record. */
export const itemMarkdownTwin = createAction(routes.markdown.item, async (ctx) => {
	let params = s.parse(
		s.object({ name: s.string(), kind: s.string(), slug: s.string() }),
		ctx.params,
	);
	let site = findPackageSite(params.name);
	let kind = site === null ? null : siteKind(site, params.kind);
	let source = site === null || kind === null ? null : await itemMarkdown(site, kind, params.slug);
	return await markdownAnswer(ctx.request, source);
});
