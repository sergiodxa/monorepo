/**
 * `GET /pkg/:name/api` — a package's API: its README's `## API` section and only that section,
 * one level up so each entry point is a section of the page. The rest of the README is the
 * entry page's, so the reference a reader scans holds nothing but exports.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mf } from "@sdxc/microformats/ui";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { Typeset } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { PackageSite } from "~/app/services/package-sites";

import { withBundleCache } from "~/app/http/caching";
import notFound from "~/app/http/controllers/docs-not-found";
import { represent, representNotFound } from "~/app/http/representation";
import { packageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { buildPackagesNav, buildPackageSiteNav } from "~/app/services/navigation";
import { readRenderedReadme } from "~/app/services/package-readme";
import { apiMarkdown } from "~/app/services/package-site-markdown";
import { findPackageSite, pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** Where a package's README is read on GitHub, which the page's `Open` menu points at. */
const README_BASE = "https://github.com/sergiodxa/monorepo/blob/main/packages/";

/** Renders the API page, or its Markdown for a request that prefers it. */
export default createAction(routes.pkg.api, async (ctx) => {
	let { name, format } = s.parse(
		s.object({ name: s.string(), format: s.optional(s.string()) }),
		ctx.params,
	);
	let site = findPackageSite(name);
	if (site === null) {
		return await representNotFound(ctx.request, format, async () =>
			notFound(ctx, await buildPackagesNav()),
		);
	}

	return await represent(ctx.request, format, {
		html: () => renderApi(ctx, site),
		markdown: () => apiMarkdown(site),
	});
});

/** The API page; a README without an API section, or one that will not parse, is a 404. */
async function renderApi(ctx: AppContext, site: PackageSite) {
	let tree = await buildPackageSiteNav(site);
	let { entry, name } = site;

	let readme = await readRenderedReadme(entry);
	let api = readme?.api ?? null;
	if (api === null) return notFound(ctx, tree);

	let title = `${entry.name} API`;
	let description = `Every export of ${entry.name}, by the entry point it is imported from.`;
	let markdownHref = pkgMarkdownHref.api(name);
	let activePath = pkgHref.api(name);
	let canonical = seo.canonical(ctx.url);

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${title} — sdxc`}
					description={description}
					canonical={ctx.url.href}
					og={{ type: "article" }}
					schema={[
						packageSchema({
							name: entry.name,
							description: entry.description,
							url: absoluteUrl(pkgHref.site(name)),
							license: entry.license,
						}),
						trailSchema(
							[
								{ name: "Packages", url: pkgHref.index() },
								{ name: entry.name, url: pkgHref.site(name) },
							],
							{ name: "API", url: canonical },
						),
					]}
					siteFooter={false}
				>
					<DocsLayout
						tree={tree}
						filterQuery={ctx.url.searchParams.get("filter")}
						activePath={activePath}
						anchors={api.anchors}
						feedback={{ sent: isFeedbackSent(ctx.url) }}
					>
						<article mix={[mf("h-entry"), vstack({ gap: 4, align: "stretch" })]}>
							<DocsPageHeader>
								<DocsPageHeader.Crumbs>
									<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
									<DocsPageHeader.Crumb href={pkgHref.site(name)}>
										{entry.name}
									</DocsPageHeader.Crumb>
									<DocsPageHeader.Crumb current>API</DocsPageHeader.Crumb>
								</DocsPageHeader.Crumbs>
								<DocsPageHeader.Title mono>
									<EntryTitle href={activePath}>{title}</EntryTitle>
								</DocsPageHeader.Title>
								<DocsPageHeader.Description>
									<EntrySummary>{description}</EntrySummary>
								</DocsPageHeader.Description>
								<DocsPageHeader.Meta>
									<PageActions
										markdownHref={markdownHref}
										markdownUrl={absoluteUrl(markdownHref)}
										sourceUrl={`${README_BASE}${name}/README.md`}
									/>
								</DocsPageHeader.Meta>
							</DocsPageHeader>

							<div mix={[mf("e-content")]}>
								<Typeset preset="docs" mix={[m("2.5rem", 0, 0, 0)]}>
									{api.content}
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
