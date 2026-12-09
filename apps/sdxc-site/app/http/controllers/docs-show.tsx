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
import { MicroTime, mf } from "@sdxc/microformats/ui";
import { isFailure } from "@sdxc/result";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { Typeset } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { GuideSite } from "~/app/services/docs";
import type { NavTree } from "~/app/services/navigation";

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
import { AUTHOR_NAME, AUTHOR_URL, absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { EntrySummary, EntryTitle } from "~/resources/components/entry";
import GuideOutcomes from "~/resources/components/guide-outcomes";
import { DOCS_COMPONENTS } from "~/resources/components/markdown-components";
import PageActions from "~/resources/components/page-actions";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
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

/** One step of a guide page's trail; only a step with an `href` is somewhere to go. */
interface Crumb {
	label: string;
	href?: string;
}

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
			let updatedAt = new Date(frontmatter.lastUpdated);
			let dated = !Number.isNaN(updatedAt.getTime());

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
						<article mix={[mf("h-entry")]}>
							<header mix={[vstack({ gap: 3 })]}>
								<DocsPageHeader>
									<DocsPageHeader.Crumbs>
										{breadcrumbs.map((crumb, index) => (
											<DocsPageHeader.Crumb
												key={crumb.label}
												href={crumb.href}
												current={index === breadcrumbs.length - 1}
											>
												{crumb.label}
											</DocsPageHeader.Crumb>
										))}
									</DocsPageHeader.Crumbs>
									<DocsPageHeader.Title>
										<EntryTitle href={activePath}>{frontmatter.title}</EntryTitle>
									</DocsPageHeader.Title>
									<DocsPageHeader.Description>
										<EntrySummary>{frontmatter.description}</EntrySummary>
									</DocsPageHeader.Description>
									<DocsPageHeader.Meta>
										<p mix={[m(0)]}>
											Last updated{" "}
											{dated ? (
												<MicroTime property="dt-updated" value={updatedAt}>
													{formatUpdated(frontmatter.lastUpdated)}
												</MicroTime>
											) : (
												formatUpdated(frontmatter.lastUpdated)
											)}
											{" by "}
											<span mix={[mf("p-author", "h-card")]}>
												<a
													href={AUTHOR_URL}
													mix={[mf("p-name", "u-url"), fg("neutral"), when("&:hover", fg("brand"))]}
												>
													{AUTHOR_NAME}
												</a>
											</span>
										</p>
										<PageActions
											markdownHref={markdownHref}
											markdownUrl={absoluteUrl(markdownHref)}
											sourceUrl={guideSourceUrl(guide)}
										/>
									</DocsPageHeader.Meta>
								</DocsPageHeader>

								<GuideOutcomes outcomes={frontmatter.outcomes} />
							</header>

							<div mix={[mf("e-content")]}>
								<Typeset preset="docs" mix={[m("2.5rem", 0, 0, 0)]}>
									{toRemix(document, { components: DOCS_COMPONENTS })}
								</Typeset>
							</div>
						</article>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}

/**
 * A guide's `lastUpdated` as a reader says it ("Oct 12, 2026"), read in UTC so the day
 * printed is the day written in the frontmatter wherever the Worker runs. A value that is
 * not a date is shown as written.
 */
function formatUpdated(date: string): string {
	let parsed = new Date(date);
	if (Number.isNaN(parsed.getTime())) return date;
	return parsed.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" });
}
