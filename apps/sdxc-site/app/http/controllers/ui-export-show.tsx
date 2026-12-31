/**
 * `GET /pkg/ui/:subpath/:slug` — one mixin, behavior class, animation or style recipe
 * of `@sdxc/ui`. Every block is read from the module that declares it: the signature
 * from its types, the tables from its parameters and members, and below them the eve
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { Anchor } from "~/app/services/article";
import type { PackageSite } from "~/app/services/package-sites";
import type { UiSubpath } from "~/app/services/ui-subpaths";

import { withBundleCache } from "~/app/http/caching";
import notFound from "~/app/http/controllers/docs-not-found";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { CATALOGUE_SOURCE_BASE } from "~/app/services/catalogue-pages";
import { buildPackageSiteNav } from "~/app/services/navigation";
import { pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { readUiExport, uiExportImportPath } from "~/app/services/ui-exports";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import { findPreview } from "~/resources/components/preview-registry.server";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import UiExportView, { companionAnchor } from "~/resources/views/reference/ui-export";

/**
 * Renders one export's page inside the `@sdxc/ui` site.
 *
 * @param site - The `@sdxc/ui` site, whose sidebar the page draws.
 * @param subpath - The subpath the export is imported from, which is its kind segment.
 * @param slug - The export's name in kebab case, as the URL carries it.
 */
export default async function uiExportPage(
	ctx: AppContext,
	site: PackageSite,
	subpath: UiSubpath,
	slug: string,
) {
	let tree = await buildPackageSiteNav(site);

	let reference = await readUiExport(subpath, slug);
	if (reference === null) return notFound(ctx, tree);

	let { symbol, companions } = reference;
	let module = uiExportImportPath(reference);
	let markdownHref = pkgMarkdownHref.item("ui", subpath, slug);
	/** A description of one sentence is already the headline, so it is not printed twice. */
	let usage =
		symbol.description.replace(/\s+/g, " ") === reference.summary ? "" : symbol.description;

	let anchors: Anchor[] = [
		usage ? { id: "usage", text: "Usage", level: 2 } : null,
		symbol.signature ? { id: "signature", text: "Signature", level: 2 } : null,
		symbol.parameters.length > 0 ? { id: "parameters", text: "Parameters", level: 2 } : null,
		symbol.members.length > 0 ? { id: "properties", text: "Properties", level: 2 } : null,
		symbol.methods.length > 0 ? { id: "methods", text: "Methods", level: 2 } : null,
		symbol.examples.length > 0 ? { id: "examples", text: "Examples", level: 2 } : null,
		companions.length > 0 ? { id: "related", text: "Used with it", level: 2 } : null,
		...companions.map((companion) => ({
			id: companionAnchor(companion.name),
			text: companion.name,
			level: 3,
		})),
	].filter((anchor): anchor is Anchor => anchor !== null);

	let activePath = pkgHref.item("ui", subpath, slug);
	let previewSlug = uiExportPreviewSlug(reference.subpath, slug);
	let preview = findPreview(previewSlug);
	let canonical = seo.canonical(ctx.url);
	let title = `${reference.name} — ${module}`;

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={title}
					description={reference.summary}
					canonical={ctx.url.href}
					schema={[
						pageSchema({
							name: reference.name,
							description: reference.summary,
							url: canonical,
							cardTitle: title,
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
						<UiExportView
							reference={reference}
							importedFrom={module}
							usage={usage}
							href={activePath}
							markdownHref={markdownHref}
							markdownUrl={absoluteUrl(markdownHref)}
							sourceUrl={`${CATALOGUE_SOURCE_BASE}ui/src/${reference.subpath}/${reference.module}.ts`}
							previewSlug={preview === null ? undefined : previewSlug}
						/>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}

/**
 * The preview slug an export's live demo answers to: its subpath and page slug joined, so a
 * demo module named `previews/mixins-sortable.tsx` leads the `sortable()` page and never shares a
 * slug with a component.
 */
export function uiExportPreviewSlug(subpath: string, slug: string): string {
	return `${subpath}-${slug}`;
}
