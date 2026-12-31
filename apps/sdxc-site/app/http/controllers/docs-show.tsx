/**
 * `GET /docs/*slug` — one cross-package guide, and the page every package site's own guides
 * render through too. The frontmatter supplies the heading, the summary
 * and the page's own meta description, so a guide carries its own chrome and the
 * sentence a search result shows is the sentence its author wrote.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { GuideSite } from "~/app/services/docs";
import type { NavTree } from "~/app/services/navigation";
import type { Crumb } from "~/resources/views/docs/guide";

import { withBundleCache } from "~/app/http/caching";
import notFound from "~/app/http/controllers/docs-not-found";
import { markdownAnswer, slugFormat } from "~/app/http/representation";
import { articleSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { prepareArticle, tableOfContents } from "~/app/services/article";
import {
	guideHref,
	guideMarkdownHref,
	guideSourceUrl,
	MARKDOWN_OPTIONS,
	readGuide,
} from "~/app/services/docs";
import { movedGuide } from "~/app/services/legacy-urls";
import { buildGuidesNav } from "~/app/services/navigation";
import { pkgHref } from "~/app/services/package-sites";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { DOCS_COMPONENTS } from "~/resources/components/markdown-components";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import GuideView from "~/resources/views/docs/guide";
import routes from "~/routes/web";

/** Serves a guide's page, or its own source at `.md`; a moved guide redirects to the same form. */
export default createAction(routes.docs.show, async (ctx) => {
	let { slug, format } = slugFormat(
		s.parse(s.object({ slug: s.string(), format: s.optional(s.string()) }), ctx.params),
	);
	let moved = movedGuide(slug);
	if (moved !== null) {
		let href = format === "md" ? guideMarkdownHref(moved) : guideHref(moved);
		return redirect(`${href}${ctx.url.search}`, { status: redirect.Status.Permanent });
	}
	if (format === "md") return await markdownAnswer(ctx.request, await readGuide(null, slug));
	return await guidePage(ctx, null, slug, await buildGuidesNav());
});

/**
 * Renders one guide inside its site: a cross-package guide under `/docs`, or a package's own
 * guide under `/pkg/<name>/guides`, framed by that site's sidebar and trail.
 *
 * @param site - `null` for a guide under `/docs`, or the package directory whose site holds it.
 * @param slug - The guide's path under its site.
 * @param tree - The sidebar of the site the guide is read in.
 * @returns The page, or the not-found page when no guide answers to the slug.
 */
export async function guidePage(ctx: AppContext, site: GuideSite, slug: string, tree: NavTree) {
	return await withBundleCache(
		ctx.request,
		async () => {
			let source = await readGuide(site, slug);
			if (source === null) return notFound(ctx, tree);

			let parsed = Markdown.parse(source, MARKDOWN_OPTIONS);
			if (isFailure(parsed)) {
				ctx.log.fail(parsed.error, { slug, line: parsed.error.position?.start.line ?? null });
				return notFound(ctx, tree);
			}

			let prepared = prepareArticle(parsed.data.document, MARKDOWN_OPTIONS);
			if (isFailure(prepared)) {
				ctx.log.fail(prepared.error, { slug, line: prepared.error.position?.start.line ?? null });
				return notFound(ctx, tree);
			}

			let { frontmatter } = parsed.data;
			let document = prepared.data;
			let anchors = tableOfContents(document);
			let guide = { site, slug };
			let markdownHref = guideMarkdownHref(guide);
			let activePath = guideHref(guide);
			let canonical = seo.canonical(ctx.url);

			/**
			 * `Documentation / <section> / <title>`, or `Packages / <package> / Guides / <section> /
			 * <title>` inside a package site.
			 */
			let trail: Crumb[] =
				site === null
					? [{ label: "Documentation", href: routes.docs.index.href() }]
					: [
							{ label: "Packages", href: pkgHref.index() },
							{ label: `@sdxc/${site}`, href: pkgHref.site(site) },
							{ label: "Guides", href: pkgHref.list(site, "guides") },
						];
			let breadcrumbs: Crumb[] = [
				...trail,
				{ label: frontmatter.section.title },
				{ label: frontmatter.title },
			];

			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${frontmatter.title} — sdxc`}
					description={frontmatter.description}
					canonical={ctx.url.href}
					og={{ type: "article" }}
					schema={[
						articleSchema({
							name: frontmatter.title,
							description: frontmatter.description,
							url: canonical,
							cardTitle: `${frontmatter.title} — sdxc`,
							updated: frontmatter.lastUpdated,
							section: frontmatter.section.title,
						}),
						trailSchema(
							trail.flatMap((crumb) =>
								crumb.href ? [{ name: crumb.label, url: crumb.href }] : [],
							),
							{ name: frontmatter.title, url: canonical },
						),
					]}
					siteFooter={false}
				>
					<DocsLayout
						tree={tree}
						filterQuery={ctx.url.searchParams.get("filter")}
						activePath={activePath}
						anchors={anchors}
						feedback={{ sent: isFeedbackSent(ctx.url) }}
					>
						<GuideView
							crumbs={breadcrumbs}
							title={frontmatter.title}
							description={frontmatter.description}
							lastUpdated={frontmatter.lastUpdated}
							outcomes={frontmatter.outcomes}
							href={activePath}
							markdownHref={markdownHref}
							markdownUrl={absoluteUrl(markdownHref)}
							sourceUrl={guideSourceUrl(guide)}
						>
							{toRemix(document, { components: DOCS_COMPONENTS })}
						</GuideView>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}
