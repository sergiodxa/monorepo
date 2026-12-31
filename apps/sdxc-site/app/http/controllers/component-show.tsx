/**
 * `GET /pkg/ui/components/:component` — one component's reference.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { Anchor } from "~/app/services/article";
import type { PackageSite } from "~/app/services/package-sites";

import { withBundleCache } from "~/app/http/caching";
import notFound from "~/app/http/controllers/docs-not-found";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { CATALOGUE_SOURCE_BASE } from "~/app/services/catalogue-pages";
import { importPath, readComponent } from "~/app/services/components";
import { guideHref } from "~/app/services/docs";
import { buildPackageSiteNav } from "~/app/services/navigation";
import { pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { findPreview, listExamples } from "~/resources/components/preview-registry.server";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import { demoAppLinks } from "~/resources/views/demo-apps";
import { demoDocsLinks } from "~/resources/views/demo-docs";
import { demoLandingLinks } from "~/resources/views/demos";
import ComponentView, { partAnchor } from "~/resources/views/reference/component";

/** The heading over a namespace's demo links, where it is not "Demo landings". */
const DEMOS_TITLES: Partial<Record<string, string>> = {
	docs: "Demo docs sites",
	app: "Demo apps",
};

/**
 * The guide to owning a copy of a component, which `sdxc ui add` starts. The command copies
 * the general components; a namespace's components install with the package.
 */
const COPY_GUIDE = { site: "kit", slug: "copy-ui-components" };

/**
 * Renders one component's page inside the `@sdxc/ui` site.
 *
 * @param site - The `@sdxc/ui` site, whose sidebar the page draws.
 * @param component - The component's slug, as the URL carries it.
 */
export default async function componentPage(ctx: AppContext, site: PackageSite, component: string) {
	let tree = await buildPackageSiteNav(site);

	let reference = await readComponent(component);
	if (reference === null) return notFound(ctx, tree);

	let markdownHref = pkgMarkdownHref.item("ui", "components", component);
	let preview = findPreview(component);
	let liveExamples = listExamples(component);
	let examples = liveExamples.length > 0 ? [] : reference.examples.slice(preview === null ? 0 : 1);
	let hasExamples = liveExamples.length > 0 || examples.length > 0;

	let demos: Array<{ href: string; title: string; description: string; eyebrow?: string }> = [];
	if (reference.module === "docs") demos = await demoDocsLinks();
	if (reference.module === "landing") demos = await demoLandingLinks();
	if (reference.module === "app") demos = await demoAppLinks();
	let demosTitle = DEMOS_TITLES[reference.module] ?? "Demo landings";

	let anchors: Anchor[] = [
		demos.length > 0 ? { id: "demos", text: demosTitle, level: 2 } : null,
		{ id: "installation", text: "Installation", level: 2 },
		{ id: "usage", text: "Usage", level: 2 },
		reference.parts.length > 0 ? { id: "composition", text: "Composition", level: 2 } : null,
		hasExamples ? { id: "examples", text: "Examples", level: 2 } : null,
		{ id: "props", text: "Props", level: 2 },
		...reference.parts.map((part) => ({ id: partAnchor(part.name), text: part.name, level: 3 })),
	].filter((anchor): anchor is Anchor => anchor !== null);
	let activePath = pkgHref.item("ui", "components", component);
	let canonical = seo.canonical(ctx.url);

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${reference.name} — @sdxc/ui`}
					description={reference.summary}
					canonical={ctx.url.href}
					schema={[
						pageSchema({
							name: reference.name,
							description: reference.summary,
							url: canonical,
							cardTitle: `${reference.name} — @sdxc/ui`,
						}),
						trailSchema(
							[
								{ name: "Packages", url: pkgHref.index() },
								{ name: "@sdxc/ui", url: pkgHref.site("ui") },
							],
							{ name: reference.name, url: canonical },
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
						<ComponentView
							component={component}
							reference={reference}
							importedFrom={importPath(reference.module)}
							href={activePath}
							markdownHref={markdownHref}
							markdownUrl={absoluteUrl(markdownHref)}
							sourceUrl={`${CATALOGUE_SOURCE_BASE}ui/src/${reference.module}/${component}.tsx`}
							copyGuideHref={guideHref(COPY_GUIDE)}
							hasPreview={preview !== null}
							demos={demos.length > 0 ? { title: demosTitle, links: demos } : undefined}
							liveExamples={liveExamples}
							examples={examples}
						/>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}
